import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { example } from "../../lib/domain/synthetic";
import type { FinancialTables } from "../../lib/supabase/financial.types";
it("applies both migrations, persists a complete synthetic graph and enforces RLS and composite keys", async () => {
  const db = new PGlite();
  const { report, profile } = example(3);
  const a = report.userId,
    b = example(1).report.userId;
  async function insert(
    table: keyof FinancialTables,
    row: Record<string, unknown>,
  ) {
    const names = Object.keys(row).map((k) =>
      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
    );
    const placeholders = names.map((_, i) => "$" + (i + 1));
    await db.query(
      "insert into " +
        table +
        "(" +
        names.join(",") +
        ") values(" +
        placeholders.join(",") +
        ")",
      Object.values(row),
    );
  }
  try {
    await db.exec(`create role authenticated; create role anon; create schema auth; create table auth.users(id uuid primary key);
 insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
 grant usage on schema auth to authenticated;`);
    for (const file of ["202612270001_foundation", "202612270002_finance"])
      await db.exec(
        readFileSync("supabase/migrations/" + file + ".sql", "utf8").replace(
          /^\uFEFF/,
          "",
        ),
      );
    await db.exec(
      `set role authenticated;set app.uid='${a}'; insert into fc_simulations(snapshot) values('{"start":"2026-12","baseScore":680,"scenarios":[]}')`,
    );
    const { accounts, scoreRecord, enquiries, paymentHistory, ...parent } =
      report;
    expect(enquiries).toHaveLength(0);
    expect(paymentHistory).toHaveLength(0);
    await insert("credit_reports", parent);
    await insert("financial_profiles", profile);
    await insert("credit_accounts", accounts[0]);
    if (!scoreRecord) throw Error("Missing fixture");
    await insert("credit_score_history", scoreRecord);
    const pay = {
      ...example(0).report.paymentHistory[0],
      reportId: report.id,
      userId: a,
      accountId: accounts[0].id,
    };
    await insert("credit_payment_history", pay);
    await insert("credit_enquiries", {
      id: crypto.randomUUID(),
      userId: a,
      reportId: report.id,
      source: "synthetic-demo",
      verificationStatus: "unverified",
      enquiryType: "unknown",
      classificationEvidence: "none",
    });
    expect(
      (await db.query("select credit_limit_paise from credit_accounts")).rows,
    ).toEqual([{ credit_limit_paise: null }]);
    for (const value of ["-1", "1.25", "9007199254740992"])
      await expect(
        db.exec("update credit_accounts set credit_limit_paise=" + value),
      ).rejects.toMatchObject({ code: "23514" });
    await expect(
      db.exec(
        "update credit_accounts set masked_account_reference='1234567890123456'",
      ),
    ).rejects.toMatchObject({ code: "23514" });
    await expect(
      db.exec(
        "update credit_reports set verification_status='source-verified'",
      ),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      insert("credit_payment_history", {
        ...pay,
        id: crypto.randomUUID(),
        accountId: crypto.randomUUID(),
      }),
    ).rejects.toMatchObject({ code: "23503" });
    await db.exec(`set app.uid='${b}'`);
    for (const t of [
      "credit_reports",
      "financial_profiles",
      "credit_accounts",
      "credit_score_history",
      "credit_payment_history",
      "credit_enquiries",
    ]) {
      expect((await db.query("select id from " + t)).rows).toEqual([]);
      expect(
        (await db.query("update " + t + " set updated_at=now() returning id"))
          .rows,
      ).toEqual([]);
      expect(
        (await db.query("delete from " + t + " returning id")).rows,
      ).toEqual([]);
    }
    const other = { ...parent, id: crypto.randomUUID(), userId: b };
    await insert("credit_reports", other);
    await expect(
      insert("credit_accounts", {
        ...accounts[0],
        id: crypto.randomUUID(),
        userId: b,
      }),
    ).rejects.toMatchObject({ code: "23503" });
    await expect(
      insert("credit_accounts", { ...accounts[0], id: crypto.randomUUID() }),
    ).rejects.toMatchObject({ code: "42501" });
    await expect(
      insert("credit_payment_history", {
        ...pay,
        id: crypto.randomUUID(),
        userId: b,
        reportId: other.id,
        reportingMonth: "2026-11",
      }),
    ).rejects.toMatchObject({ code: "23503" });
    await db.exec(`set app.uid='${a}'`);
    expect((await db.query("select id from fc_simulations")).rows).toHaveLength(
      1,
    );
    expect(
      (await db.query("select id from credit_accounts")).rows,
    ).toHaveLength(1);
    await db.exec("set role anon");
    await expect(
      db.exec("select * from financial_profiles"),
    ).rejects.toMatchObject({ code: "42501" });
  } finally {
    await db.close();
  }
});
