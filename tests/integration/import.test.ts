import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
import samples from "../fixtures/reports/samples.json";
import { buildPayload } from "../../lib/documents/confirmation";
import { parseBlocks } from "../../lib/parsers/registry";
import { extraction } from "../../lib/parsers/pdf-extractor";
import { consentVersion } from "../../lib/documents/model";
it("confirms once under concurrent retry, retains history, rolls back and isolates users", async () => {
  const a = crypto.randomUUID(),
    b = crypto.randomUUID(),
    db = new PGlite();
  try {
    await db.exec(`create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key);
insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;grant usage on schema auth to authenticated;`);
    for (const f of readdirSync("supabase/migrations")
      .filter((x) => x.endsWith(".sql"))
      .sort())
      await db.exec(
        readFileSync("supabase/migrations/" + f, "utf8").replace(/^\uFEFF/, ""),
      );
    const login = (id: string) =>
      db.exec("set role authenticated;set app.uid='" + id + "'");
    await login(a);
    const sample = samples[0],
      original = parseBlocks(extraction.parse(sample.output).blocks);
    const job = {
      rows: original.rows,
      id: crypto.randomUUID(),
      confirmed: true,
      consentAt: new Date().toISOString(),
      consentVersion,
      document: sample.sha,
      complete: true,
    };
    const make = (uid: string) =>
      buildPayload(
        uid,
        { ...job, id: crypto.randomUUID() },
        original,
        Buffer.from(sample.bytes, "base64").length,
      );
    const save = async (p: unknown) =>
      (
        await db.query<{ id: string }>("select fc_confirm_report($1) as id", [
          JSON.stringify(p),
        ])
      ).rows[0].id;
    expect(() =>
      buildPayload(a, { ...job, confirmed: false }, original),
    ).toThrow();
    const [one, two] = await Promise.all([save(make(a)), save(make(a))]);
    expect(one).toBe(two);
    const count = async (t: string) =>
      (await db.query("select * from " + t)).rows.length;
    expect(await count("credit_accounts")).toBe(2);
    expect(await count("credit_payment_history")).toBe(3);
    expect(await count("credit_report_imports")).toBe(1);
    const bad = make(a);
    bad.fingerprint = "1".repeat(64);
    bad.score.reported_score = 12000;
    await expect(save(bad)).rejects.toThrow();
    expect(await count("credit_reports")).toBe(1);
    expect(await count("credit_accounts")).toBe(2);
    const foreign = make(a);
    foreign.fingerprint = "2".repeat(64);
    foreign.accounts[0].user_id = b;
    await expect(save(foreign)).rejects.toThrow();
    await expect(save({ ...make(a), confirmed: false })).rejects.toThrow();
    const manual = buildPayload(a, {
      ...job,
      document: undefined,
      rows: [
        {
          section: "report",
          id: "R",
          values: { bureau: "Equifax India", reportDate: "2025-02-01" },
        },
      ],
    });
    expect(await save(manual)).not.toBe(one);
    expect(await count("credit_reports")).toBe(2);
    await login(b);
    expect(await count("credit_report_imports")).toBe(0);
    expect(await count("credit_reports")).toBe(0);
    await expect(save(make(a))).rejects.toThrow();
    expect(await save(make(b))).not.toBe(one);
    await db.query("delete from credit_reports where id=$1", [one]);
    await login(a);
    expect(await count("credit_reports")).toBe(2);
    await db.query("delete from credit_reports where id=$1", [one]);
    expect(await count("credit_report_imports")).toBe(1);
    expect(await count("credit_accounts")).toBe(0);
  } finally {
    await db.close();
  }
}, 60000);
