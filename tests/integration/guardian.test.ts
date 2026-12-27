import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
import { buildPayload } from "../../lib/documents/confirmation";
import { consentVersion } from "../../lib/documents/model";
import { guardian, reduce } from "../../lib/guardian/state";
import { decisionExample } from "../../lib/domain/decision-examples";
it("commits once, rejects stale and excessive allocations, fences worker leases and isolates owners", async () => {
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
    const b = guardian(r, now, true),
      k = crypto.randomUUID(),
      cmd = {
        kind: "pay",
        amount: 100,
        day: "2024-02-01",
        allocations: [{ id: "sample0", amount: 100 }],
      };
    const a = reduce(b, cmd, k, now, r);
    const save = (x: typeof b, key: string) =>
      db.query("select fc_guardian_commit($1,$2,$3,$4,$5,$6,$7)", [
        uid,
        r.id,
        key,
        x.revision - 1,
        JSON.stringify(x),
        JSON.stringify(x.journal),
        JSON.stringify([
          { key: "job", scheduled: "2020-01-01", expires: "2099-01-01" },
        ]),
      ]);
    await expect(save(a, k)).rejects.toThrow();
    await expect(
      db.query("select * from fc_guardian_claim()"),
    ).rejects.toThrow();
    await db.exec("reset role");
    await save(a, k);
    await save(a, k);
    await expect(save(a, crypto.randomUUID())).rejects.toThrow();
    const second = reduce(a, cmd, crypto.randomUUID(), now, r);
    second.payments[1].amount = 1;
    await expect(save(second, crypto.randomUUID())).rejects.toThrow();
    expect((await db.query("select * from guardian_events")).rows).toHaveLength(
      1,
    );
    const claim = () =>
      db.query<{ lease: string }>("select * from fc_guardian_claim()");
    const jobs = (await Promise.all([claim(), claim()])).flatMap((x) => x.rows);
    expect(jobs).toHaveLength(1);
    await db.query("select fc_guardian_finish($1,false)", [jobs[0].lease]);
    expect((await claim()).rows).toHaveLength(0);
    await db.exec(
      "update guardian_jobs set available=now()-interval '1 minute'",
    );
    expect((await db.query("select fc_guardian_publish() as n")).rows).toEqual([
      { n: 1 },
    ]);
    expect((await db.query("select fc_guardian_publish() as n")).rows).toEqual([
      { n: 0 },
    ]);
    expect(
      (
        await db.query("select fc_guardian_finish($1,true) as ok", [
          jobs[0].lease,
        ])
      ).rows,
    ).toEqual([{ ok: false }]);
    await db.exec("set role authenticated;set app.uid='" + other + "'");
    for (const table of ["guardian_books", "guardian_events", "guardian_jobs"])
      expect((await db.query("select * from " + table)).rows).toHaveLength(0);
  } finally {
    await db.close();
  }
}, 60000);
