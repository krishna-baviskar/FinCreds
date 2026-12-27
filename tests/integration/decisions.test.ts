import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import { evaluate } from "../../lib/engines/recommendations";
import { decisionRequest } from "../../lib/domain/decisions";
import { decisionRoute } from "../../lib/security/decision-route";
import { vi } from "vitest";
const state = vi.hoisted(() => ({ user: "", allowed: true, rpc: vi.fn() }));
vi.mock("../../lib/security/auth", () => ({
  verified: async () =>
    state.user ? { uid: state.user, db: { rpc: state.rpc } } : null,
}));
vi.mock("../../lib/security/rate-limit", () => ({
  allowed: async () => state.allowed,
}));
vi.mock("../../lib/env", () => ({
  appUrl: { success: true, data: "https://example.org" },
}));
const post = (body: unknown, origin = "https://example.org") =>
  decisionRoute("compare")(
    new Request("https://example.org/api/finance/repayment/compare", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
it("rejects unauthorized, malformed, excessive, unowned and throttled inputs", async () => {
  const { report, profile, ...settings } = decisionExample();
  const req = { reportId: report.id, settings };
  expect((await post(req)).status).toBe(401);
  state.user = profile.userId;
  expect((await post(req, "https://other.test")).status).toBe(403);
  expect((await post("{")).status).toBe(400);
  expect((await post("x".repeat(33000))).status).toBe(413);
  for (const bad of [
    { ...req, userId: profile.userId },
    { ...req, settings: { ...settings, horizon: 37 } },
    { ...req, settings: { ...settings, budgetPaise: -1 } },
    { ...req, settings: { ...settings, terms: { bad: {} } } },
  ])
    expect((await post(bad)).status).toBe(400);
  state.allowed = false;
  expect((await post(req)).status).toBe(429);
  state.allowed = true;
  state.rpc.mockResolvedValueOnce({ data: null });
  expect((await post(req)).status).toBe(403);
});
it("loads an owned snapshot through the route, reconciles saved comparisons, checks isolation and rollback", async () => {
  const db = new PGlite();
  const { report, profile, ...settings } =
    decisionRequest.parse(decisionExample());
  const a = profile.userId,
    b = crypto.randomUUID();
  async function insert(t: string, row: Record<string, unknown>) {
    const names = Object.keys(row).map((k) =>
      k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase()),
    );
    await db.query(
      "insert into " +
        t +
        "(" +
        names.join(",") +
        ") values(" +
        names.map((_, i) => "$" + (i + 1)).join(",") +
        ")",
      Object.values(row),
    );
  }
  try {
    await db.exec(`create role authenticated;create role anon;create schema auth;create table auth.users(id uuid primary key);
 insert into auth.users values('${a}'),('${b}');create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;grant usage on schema auth to authenticated;`);
    for (const file of [
      "202612270001_foundation",
      "202612270002_finance",
      "202612270003_decisions",
    ])
      await db.exec(
        readFileSync("supabase/migrations/" + file + ".sql", "utf8").replace(
          /^\uFEFF/,
          "",
        ),
      );
    await db.exec(`set role authenticated;set app.uid='${a}'`);
    const { accounts, paymentHistory, enquiries, scoreRecord, ...parent } =
      report;
    expect(enquiries).toHaveLength(0);
    await insert("credit_reports", parent);
    await insert("financial_profiles", profile);
    for (const row of accounts) await insert("credit_accounts", row);
    for (const row of paymentHistory)
      await insert("credit_payment_history", row);
    if (scoreRecord) await insert("credit_score_history", scoreRecord);
    const load = async () =>
      (
        await db.query<{ input: unknown }>(
          "select fc_decision_input($1) as input",
          [report.id],
        )
      ).rows[0].input;
    const snapshot = await load();
    const save = (result: unknown) =>
      db.query<{ id: string }>(
        "select fc_save_decision($1,$2,'compare',$3,$4) as id",
        [
          report.id,
          JSON.stringify(snapshot),
          JSON.stringify(settings),
          JSON.stringify(result),
        ],
      );
    state.user = a;
    state.allowed = true;
    state.rpc.mockImplementation(
      async (name: string, args: { outcome: unknown }) => ({
        data:
          name === "fc_decision_input"
            ? await load()
            : (await save(args.outcome)).rows[0].id,
      }),
    );
    const request = { reportId: report.id, settings, persist: true };
    const bad = await post({
      ...request,
      settings: {
        ...settings,
        terms: { [crypto.randomUUID()]: { prepayment: "allowed" } },
      },
    });
    expect(bad.status).toBe(403);
    const response = await post(request);
    expect(response.status).toBe(200);
    const result = evaluate({
      report: {
        ...report,
        accounts: [...accounts].sort((a, b) => a.id.localeCompare(b.id)),
      },
      profile,
      ...settings,
    });
    const rows = await db.query<{
      engine_version: string;
      result: typeof result;
    }>("select engine_version,result from decision_runs");
    expect(rows.rows[0].engine_version).toBe(result.version);
    expect(rows.rows[0].result.plans).toEqual(result.plans);
    const responseData = await response.json();
    expect(responseData.data).toEqual({
      ...rows.rows[0].result,
      runId: responseData.data.runId,
    });
    expect(
      (await db.query("select * from repayment_allocations")).rows,
    ).toHaveLength(12);
    result.plans[0].allocations[0].additionalPaise = -1;
    await expect(save(result)).rejects.toMatchObject({ code: "23514" });
    expect((await db.query("select id from decision_runs")).rows).toHaveLength(
      1,
    );
    await db.exec(`set app.uid='${b}'`);
    state.user = b;
    expect(await load()).toBeNull();
    expect((await post(request)).status).toBe(403);
    await expect(save(result)).rejects.toThrow();
    for (const t of [
      "decision_runs",
      "credit_findings",
      "repayment_allocations",
      "financial_recommendations",
    ]) {
      expect((await db.query("select * from " + t)).rows).toEqual([]);
      await expect(db.exec("delete from " + t)).rejects.toMatchObject({
        code: "42501",
      });
    }
  } finally {
    await db.close();
  }
}, 60000);
