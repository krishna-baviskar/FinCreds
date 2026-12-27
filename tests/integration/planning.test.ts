import { vi } from "vitest";
vi.mock("server-only", () => ({}));
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { it, expect } from "vitest";
import { buildPayload } from "../../lib/documents/confirmation";
import { consentVersion } from "../../lib/documents/model";
import { draft } from "../../lib/engines/adaptation/plan-recalculation";
import { apply, type Book } from "../../lib/engines/planning/state-machine";
import { defaults } from "../../lib/domain/decision-examples";
import { fields, stored } from "../../lib/security/decision-route";
import { decisionRequest } from "../../lib/domain/decisions";
it("serializes activations, journals once, rolls back a failed revision and isolates users", async () => {
  const db = new PGlite(),
    uid = crypto.randomUUID(),
    other = crypto.randomUUID();
  try {
    await db.exec(`create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key);
insert into auth.users values('${uid}'),('${other}');create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;grant usage on schema auth to authenticated;`);
    for (const f of readdirSync("supabase/migrations")
      .filter((x) => x.endsWith(".sql"))
      .sort())
      await db.exec(
        readFileSync("supabase/migrations/" + f, "utf8").replace(/^\uFEFF/, ""),
      );
    const login = (id: string) =>
      db.exec("set role authenticated;set app.uid='" + id + "'");
    await login(uid);
    const now = new Date().toISOString();
    const job = {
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
    };
    const payload = buildPayload(uid, job);
    const reportId = (
      await db.query<{ id: string }>("select fc_confirm_report($1) id", [
        JSON.stringify(payload),
      ])
    ).rows[0].id;
    const raw = (
      await db.query<{ x: unknown }>("select fc_decision_input($1) x", [
        reportId,
      ])
    ).rows[0].x;
    const source = stored.parse(raw);
    const input = decisionRequest.parse({
      ...defaults(),
      asOf: "2099-01-01",
      profile: fields(source.profile, "profile"),
      report: {
        ...fields(source.report, "report"),
        scoreRecord: fields(source.score!),
        accounts: [],
        paymentHistory: [],
        enquiries: [],
      },
    });
    const plan = (parent?: Book) =>
      draft(
        input,
        {
          id: crypto.randomUUID(),
          now,
          terms: {},
          strategy: "hybrid",
          goals: [{ type: "debt", target: 0 }],
          days: 30,
          budget: 0,
          parent: parent?.plan.id,
          version: parent ? 2 : 1,
        },
        parent,
      );
    const save = (
      book: Book,
      id = book.plan.id,
      parent: number | null = null,
      entries = book.journal.slice(-1),
    ) =>
      db.query("select fc_commit_plan($1,$2,$3,$4,$5,$6)", [
        id,
        book.revision - 1,
        parent,
        JSON.stringify(raw),
        JSON.stringify(book),
        JSON.stringify(entries),
      ]);
    const a = plan(),
      b = plan();
    await save(a);
    await save(b);
    const activate = (x: Book) =>
      apply(
        x,
        { kind: "plan", to: "active", approved: true },
        crypto.randomUUID(),
        now,
      );
    const one = activate(a),
      two = activate(b);
    const races = await Promise.allSettled(
      [one, two].map((x) => save(x, x.journal.at(-1)!.id)),
    );
    expect(races.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    const winner = races[0].status === "fulfilled" ? one : two;
    const count = async (sql: string) => (await db.query(sql)).rows.length;
    const active =
      "select * from improvement_plan_versions where status='active'";
    expect(await count(active)).toBe(1);
    const key = crypto.randomUUID();
    const done = apply(
      winner,
      {
        kind: "action",
        action: winner.plan.actions[0].id,
        to: "completed",
        day: winner.plan.start,
      },
      key,
      now,
    );
    await save(done, key);
    await save(done, key);
    expect(await count("select * from plan_events where revision=2")).toBe(1);
    const replacement = plan(done);
    await save(replacement, replacement.plan.id, 2);
    const bad = activate(replacement);
    bad.plan.engine = "wrong";
    bad.revision = 7;
    await expect(save(bad, crypto.randomUUID())).rejects.toThrow();
    expect(await count(active)).toBe(1);
    const revised = activate(replacement);
    await save(revised, revised.journal.at(-1)!.id);
    expect(
      await count(
        "select * from improvement_plan_versions where status='superseded' and state#>>'{plan,actions,0,status}'='completed'",
      ),
    ).toBe(1);
    expect(await count(active)).toBe(1);
    await login(other);
    expect(await count("select * from plan_events")).toBe(0);
    expect(await count("select * from improvement_plan_versions")).toBe(0);
    await expect(save(plan())).rejects.toThrow();
    await expect(
      db.exec("delete from improvement_plan_versions"),
    ).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 60000);
