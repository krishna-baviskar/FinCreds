import { it, expect } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import {
  twin,
  simulate,
  comparePlans,
} from "../../lib/engines/simulation/financial-simulator";
import { scenario, schedule } from "../../lib/engines/simulation/events";
const source = decisionExample(),
  t = twin(source, "DEMO"),
  day = t.asOf;
const action = { id: "x", type: "pay", date: day, amount: 2000000 };
const plan = (...actions: unknown[]) => scenario.parse({ actions, horizon: 6 });
it("executes once and isolates branches", () => {
  const copy = structuredClone(source),
    p = plan(action),
    branch = structuredClone(p);
  branch.actions[0].enabled = false;
  const a = simulate(t, p);
  expect(a.months.map((m) => m.extra)).toEqual([2000000, 0, 0, 0, 0, 0]);
  expect(simulate(t, branch)).toEqual(simulate(t, plan()));
  expect(source).toEqual(copy);
  expect(t.data.report).toEqual(source.report);
  expect(comparePlans(t, [p, p]).proposals[0].delta?.debt).toBeLessThan(0);
});
it("bounds monthly events and rejects duplicate ids and invalid dates", () => {
  const repeat = {
    ...action,
    type: "monthly",
    frequency: "monthly",
    amount: 500000,
  };
  expect(simulate(t, plan(repeat)).months.map((m) => m.extra)).toEqual(
    Array(6).fill(500000),
  );
  expect(
    schedule(
      "2024-01-31",
      plan({ ...repeat, date: "2024-01-31", end: "2024-03-31" }),
    ).events.map((e) => e.date),
  ).toEqual(["2024-01-31", "2024-02-29", "2024-03-31"]);
  expect(() => plan(action, action)).toThrow();
  expect(() => plan({ ...action, date: "2026-02-29" })).toThrow();
});
it("caps debt and exposes shortfalls and missing rates", () => {
  expect(
    simulate(
      t,
      plan({
        ...action,
        account: t.data.report.accounts[0].id,
        amount: 99999999,
      }),
    ).months[0].extra,
  ).toBe(4200000);
  expect(
    simulate(t, plan({ id: "s", type: "incomeDown", date: day, percent: 100 }))
      .months[0].cash,
  ).toBeLessThan(0);
  expect(simulate(twin(decisionExample(7), "DEMO"), plan()).status).toBe(
    "incomplete",
  );
});
import {
  templates,
  demoTwin,
  duplicate,
  names,
} from "../../lib/engines/simulation/templates";
import { analyze } from "../../lib/engines/simulation/analysis";
import { solve } from "../../lib/engines/goals/goal-planner";
const demo = demoTwin();
it.each(names.map((n, i) => [n, i] as const))(
  "reconciles template %s",
  (_, i) => {
    const plans = templates(demo, i);
    const { results, baseline } = analyze(demo, plans);
    for (const { run } of results) {
      expect(run.status).toBe("valid");
      for (const m of run.months) {
        expect(m.debt).toBe(
          m.opening +
            m.interest +
            m.financedFees +
            m.spending +
            m.borrowed -
            m.paid -
            m.extra,
        );
        expect(m.cash).toBe(
          m.income +
            m.withdrawal -
            m.essential -
            m.discretionary -
            m.contribution -
            m.mandatory -
            m.extra -
            m.fees +
            m.financedFees,
        );
      }
    }
    expect(baseline.months[0].paid).toBe(900000);
    if (i === 4) {
      expect(results[1].run.months[1].mandatory).toBeLessThan(
        results[0].run.months[1].mandatory,
      );
      expect(results[0].run.months[0].fees).toBe(20000);
    }
    if (i === 5) {
      const a = results[0];
      expect(a.analysis?.contracts[0].promoBalance).toBe(600000);
      expect(a.run.months[7].accounts[3].interest).toBe(16000);
      expect(a.analysis?.breakEven).toBeTruthy();
    }
    if (i === 6) {
      expect(results[0].run.months[0].debt).toBe(14600000);
      expect(results[0].run.months[0].fees).toBe(120000);
    }
  },
);
it("rejects unavailable or restricted changes, preserves equal starts", () => {
  const tc = demoTwin(8),
    p = templates(tc, 4)[0];
  expect(simulate(tc, p).rejected).toHaveLength(1);
  const copy = duplicate(p);
  copy.horizon++;
  expect(() => comparePlans(tc, [p, copy])).toThrow();
  const change = simulate(
    t,
    plan({
      id: "l",
      date: day,
      type: "limitUp",
      account: source.report.accounts[0].id,
      amount: 5000000,
    }),
  );
  expect(change.months[0].debt).toBe(simulate(t, plan()).months[0].debt);
  expect(change.months[0].combined).toBeLessThan(70);
});
it("handles risk delays, withdrawals, end dates and recovery", () => {
  const account = source.report.accounts[0].id;
  const p = plan(
    { id: "d", type: "delay", date: day, account },
    { id: "w", date: day, type: "withdraw", amount: 100000 },
    {
      type: "incomeDown",
      date: day,
      id: "i",
      percent: 20,
      until: "2027-02-01",
    },
  );
  expect(simulate(t, p).rejected).toHaveLength(1);
  const r = simulate(t, { ...p, risk: true });
  expect(r.months[0].overdue).toBe(300000);
  expect(r.months[1].overdue).toBe(0);
  expect(r.months[0].income).toBe(9600000);
  expect(r.months[2].income).toBe(12000000);
  expect(r.months[0].withdrawal).toBe(100000);
});
it("bounds goal search, validates fixed budget and longer alternative", () => {
  const goal = { type: "utilization", target: 30, horizon: 1, budget: 0 };
  expect(solve(t, goal)).toMatchObject({
    status: "infeasible",
    required: 3500000,
    shortfall: 3500000,
  });
  const result = solve(t, { ...goal, horizon: 6, budget: 1000000 });
  expect(result.status).toBe("feasible");
  expect(result.iterations!).toBeLessThanOrEqual(38);
});
it("flags reduced instalments with increased financing costs", () => {
  const x = decisionExample();
  for (const a of x.report.accounts) a.interestRate = 0;
  const tc = twin(x, "DEMO"),
    p = templates(tc, 6, 60);
  const a = analyze(tc, p).results[0].analysis;
  expect(a?.lowerPaymentHigherCost).toBe(true);
  expect(a?.contracts[0].months).toBe(48);
});
it("rejects unknown transfer terms, excessive fees expose deficits", () => {
  const p = templates(t, 5)[0],
    a = p.actions[0];
  if (a.type !== "transfer") throw Error();
  a.after = null;
  expect(simulate(t, p).rejected.length).toBe(1);
  a.after = 40;
  a.fee = 9000000;
  expect(simulate(t, p).status).toBe("shortfall");
});
it.each([
  [1, 6, 1],
  [20, 24, 2],
  [100, 12, 4],
  [3, 120, 4],
])(
  "benchmark %i accounts %i months %i plans",
  (size, horizon, count) => {
    const r = decisionExample(0),
      a = r.report.accounts[0];
    r.profile.monthlyNetIncomePaise = 100000000;
    r.report.paymentHistory = [];
    r.report.accounts = Array.from({ length: size }, (_, i) => ({
      ...a,
      id: "11111111-1111-4111-8111-" + String(i).padStart(12, "0"),
      maskedAccountReference: "****" + String(i).padStart(4, "0"),
      outstandingBalancePaise: 4000000,
      minimumDuePaise: 150000,
    }));
    r.terms = Object.fromEntries(
      r.report.accounts.map((row) => [
        row.id,
        { prepayment: "allowed", monthlyFeePaise: 0, minimumPercent: 5 },
      ]),
    );
    const tc = twin(r, "DEMO"),
      plans = Array.from({ length: count }, () =>
        scenario.parse({
          horizon,
          actions: [
            {
              type: "monthly",
              id: "a",
              date: day,
              frequency: "monthly",
              amount: 500000,
            },
            {
              type: "monthly",
              id: "b",
              date: day,
              frequency: "monthly",
              amount: 100000,
            },
          ],
        }),
      );
    const start = performance.now(),
      res = analyze(tc, plans);
    console.info(
      "benchmark",
      size,
      horizon,
      count,
      (performance.now() - start).toFixed(2),
    );
    expect(res.results.every((x) => x.run.months.length === horizon)).toBe(
      true,
    );
  },
  60000,
);

it("settles same-day spending before repayment and closure, rejects late spending", () => {
  const account = source.report.accounts[0].id;
  const events = [
    { id: "a", type: "close", date: day, account },
    { ...action, amount: 4300000, account },
    { id: "c", type: "spend", account, date: day, amount: 100000 },
    { id: "d", type: "spend", account, date: "2027-01-01", amount: 100000 },
    { id: "e", type: "spend", account, date: "2028-01-01", amount: 100000 },
  ];
  const a = simulate(t, plan(...events));
  expect(a.executed.map((e) => e.type)).toEqual(["spend", "pay", "close"]);
  expect(a.rejected).toHaveLength(2);
  expect(a.months[0].accounts[0]).toMatchObject({ balance: 0, closed: true });
  expect(simulate(t, plan(...events.reverse()))).toEqual(a);
});
it("recalculates a zero-rate prepayment and rejects unaffordable consolidation as a plan", () => {
  const x = structuredClone(demo.data);
  x.report.accounts[2].interestRate = 0;
  const tc = twin(x, "DEMO"),
    r = simulate(tc, templates(tc, 4, 25)[1]);
  expect(r.months[0].accounts[2].emi).toBe(243478);
  expect(r.months[23].accounts[2].balance).toBe(0);
  const p = templates(tc, 6)[0],
    a = p.actions[0];
  if (a.type !== "consolidate") throw Error();
  a.fee = 99999999;
  expect(simulate(tc, p).status).toBe("shortfall");
});
it("reports six months to a 30 percent goal under zero costs and minimums", () => {
  const x = decisionExample(0),
    a = x.report.accounts[0];
  Object.assign(a, {
    outstandingBalancePaise: 8500000,
    creditLimitPaise: 10000000,
    interestRate: 0,
    minimumDuePaise: 0,
  });
  x.terms[a.id].minimumPercent = 0;
  const tc = twin(x, "DEMO");
  expect(
    solve(tc, { type: "utilization", budget: 1000000, horizon: 6, target: 30 }),
  ).toMatchObject({ status: "feasible", fixed: "2027-05-31" });
});
it("tracks explicit new obligations, interest, reserve and dated rate shocks", () => {
  const p = templates(demo, 9)[0];
  const result = simulate(demo, p);
  expect(result.months[1].accounts[3].due).toBeGreaterThan(0);
  expect(result.months[1].interest).toBeGreaterThan(result.months[0].interest);
  expect(result.loans).toHaveLength(1);
  const rate = simulate(
    t,
    plan({
      type: "rate",
      date: day,
      id: "r",
      account: source.report.accounts[0].id,
      rate: 0,
      until: "2027-02-01",
    }),
  );
  expect(rate.months[1].accounts[0].interest).toBe(0);
  expect(rate.months[2].accounts[0].interest).toBeGreaterThan(0);
  expect(
    solve(t, { type: "reserve", budget: 500000, target: 6000000, horizon: 1 }),
  ).toMatchObject({ required: 500000, status: "feasible" });
});
