import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
import { buildPayload } from "../../lib/documents/confirmation";
import { consentVersion } from "../../lib/documents/model";
import { guardian, reduce } from "../../lib/guardian/state";
import { decisionExample } from "../../lib/domain/decision-examples";
it("binds conversation ownership and commits a payment exactly once", async () => {
  const db = new PGlite(),
    uid = crypto.randomUUID(),
    other = crypto.randomUUID();
  try {
    await db.exec(
      `create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('${uid}'),('${other}');create function auth.uid() returns uuid language sql as $$select current_setting('app.uid')::uuid$$;grant usage on schema auth to authenticated;`,
    );
    for (const f of readdirSync("supabase/migrations")
      .filter((x) => x.endsWith(".sql"))
      .sort())
      await db.exec(
        readFileSync("supabase/migrations/" + f, "utf8").replace(/^\uFEFF/, ""),
      );
    await db.exec("set role authenticated;set app.uid='" + uid + "'");
    const now = new Date().toISOString(),
      payload = buildPayload(uid, {
        id: crypto.randomUUID(),
        consentVersion,
        confirmed: true,
        consentAt: now,
        complete: false,
        rows: [
          {
            id: "R",
            section: "report",
            values: { bureau: "Experian India", reportDate: "2024-02-01" },
          },
        ],
      });
    const r = decisionExample().report;
    r.userId = uid;
    r.accounts = [];
    r.id = (
      await db.query<{ id: string }>("select fc_confirm_report($1) id", [
        JSON.stringify(payload),
      ])
    ).rows[0].id;
    const t = crypto.randomUUID(),
      k = crypto.randomUUID();
    const stamp = async () =>
      (await db.query<{ v: string }>("select fc_ai_version($1) v", [r.id]))
        .rows[0].v;
    const version = await stamp();
    expect(version).toHaveLength(64);
    const initial = guardian(r, now, true);
    const ledger = reduce(
      initial,
      {
        kind: "pay",
        day: "2024-02-01",
        amount: 100,
        allocations: [{ id: "sample0", amount: 100 }],
      },
      k,
      now,
      r,
    );
    const view = {
      conversation: t,
      id: k,
      operation: "record_payment",
      status: "pending",
      expires: new Date(Date.now() + 240000).toISOString(),
      version,
    };
    const data = { view, uid, report: r.id, ledger, jobs: [], expected: 0 };
    const write = (id: string, rev: number, remove = false) =>
      db.query(
        "select fc_ai_write($1,$2,$3,$4,'Practice','English',$5,$6,$7)",
        [
          uid,
          r.id,
          id,
          rev,
          JSON.stringify([{ result: { proposal: view } }]),
          remove ? null : JSON.stringify(data),
          remove,
        ],
      );
    const decide = (key: string) =>
      db.query("select fc_ai_decide($1,$2,true,1)", [t, key]);
    await expect(write(t, 0)).rejects.toThrow();
    await db.exec("reset role");
    await write(t, 0);
    await db.exec("set role authenticated;set app.uid='" + other + "'");
    expect(
      (await db.query("select * from ai_conversations")).rows,
    ).toHaveLength(0);
    await expect(decide(k)).rejects.toThrow();
    await db.exec("set app.uid='" + uid + "'");
    expect(
      (await db.query("select * from ai_conversations")).rows,
    ).toHaveLength(1);
    await expect(decide(crypto.randomUUID())).rejects.toThrow();
    await expect(
      db.exec("update ai_conversations set title='Changed'"),
    ).rejects.toThrow();
    await decide(k);
    await expect(decide(k)).rejects.toThrow();
    expect(await stamp()).not.toBe(version);
    expect((await db.query("select * from guardian_events")).rows).toHaveLength(
      1,
    );
    await db.exec("reset role");
    await write(t, 2, true);
    const staleId = crypto.randomUUID();
    view.id = staleId;
    await write(t, 0);
    await db.exec("set role authenticated;set app.uid='" + uid + "'");
    await expect(decide(staleId)).rejects.toThrow();
    expect((await db.query("select * from guardian_events")).rows).toHaveLength(
      1,
    );
    await db.exec("reset role");
    await write(t, 1, true);
    expect(
      (await db.query("select * from ai_action_proposals")).rows,
    ).toHaveLength(0);
    expect((await db.query("select * from guardian_events")).rows).toHaveLength(
      1,
    );
  } finally {
    await db.close();
  }
}, 60000);
