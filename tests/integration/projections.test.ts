import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";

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
  decisionRoute("simulate")(
    new Request("https://example.org/api/finance/simulate", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
it("rejects unauthorized, malformed, excessive, unowned and throttled inputs", async () => {
  const { report, profile, ...settings } = decisionExample();
  const req = {
    reportId: report.id,
    settings,
    plans: [{ horizon: 6, actions: [] }],
  };
  expect((await post(req)).status).toBe(401);
  state.user = profile.userId;
  expect((await post(req, "https://other.test")).status).toBe(403);
  expect((await post("{")).status).toBe(400);
  expect((await post("x".repeat(33000))).status).toBe(413);
  for (const bad of [
    { ...req, plans: [{ horizon: 121, actions: [] }] },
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
      "202612270004_projections",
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
    const save = async (args: {
      expected: unknown;
      parent: string | null;
      params: unknown;
      result_data: unknown;
    }) =>
      (
        await db.query<{ id: string }>(
          "select fc_save_projection($1,$2,$3,$4,$5) as id",
          [
            report.id,
            JSON.stringify(args.expected),
            args.parent,
            JSON.stringify(args.params),
            JSON.stringify(args.result_data),
          ],
        )
      ).rows[0].id;
    state.user = a;
    state.rpc.mockImplementation(async (name, args) => ({
      data: name === "fc_decision_input" ? await load() : await save(args),
    }));
    const request = {
      reportId: report.id,
      settings,
      plans: [{ actions: [], horizon: 6 }],
      persist: true,
    };
    const first = await post(request);
    expect(first.status).toBe(200);
    const { data } = await first.json();
    expect(data.id).toBeTruthy();
    expect((await post({ ...request, parent: data.id })).status).toBe(200);
    const versions = async () =>
      (await db.query("select * from financial_scenarios order by revision"))
        .rows;
    expect(await versions()).toMatchObject([
      {
        revision: 1,
        engine_version: "4.0.0",
        source_snapshot: snapshot,
        outcome: data.projection,
      },
      { revision: 2, parent_id: data.id },
    ]);
    expect(await load()).toEqual(snapshot);
    const args = {
      expected: snapshot,
      parent: data.id,
      params: request,
      result_data: data.projection,
    };
    await expect(save({ ...args, expected: {} })).rejects.toThrow();
    await expect(
      save({ ...args, parent: crypto.randomUUID() }),
    ).rejects.toThrow();
    expect(await versions()).toHaveLength(2);
    await db.exec("set app.uid='" + b + "'");
    state.user = b;
    expect((await post(request)).status).toBe(403);
    expect(await versions()).toEqual([]);
    await expect(save(args)).rejects.toThrow();
  } finally {
    await db.close();
  }
}, 60000);
