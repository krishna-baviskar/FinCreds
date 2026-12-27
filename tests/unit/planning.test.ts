import { it, expect } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import {
  generate,
  validate,
} from "../../lib/engines/planning/improvement-plan-engine";
import { progress } from "../../lib/engines/progress/goal-tracker";
import { order } from "../../lib/engines/planning/dependency-resolver";
const d = decisionExample(),
  id = crypto.randomUUID(),
  now = d.asOf + "T00:00:00Z";
const make = (source = d, budget = 1000000) =>
  generate(source, {
    id,
    now,
    days: 90,
    budget,
    strategy: "avalanche",
    terms: source.terms,
    goals: [{ type: "utilization", target: 30 }],
  });
it("produces a repeatable affordable draft with one arrears allocation", () => {
  const p = make();
  expect(p).toEqual(make());
  expect(p.status).toBe("draft");
  expect(validate(p)).toBe("valid");
  expect(p.periods[0]).toMatchObject({ mandatory: 900000, extra: 1000000 });
  expect(make(d, 0).periods[0].extra).toBe(0);
  p.actions[0].amount = -1;
  expect(validate(p)).toBe("invalid");
});
it("withholds monetary actions in a deficit or incomplete report", () => {
  for (const income of [null, 100000]) {
    const source = structuredClone(d);
    source.profile.monthlyNetIncomePaise = income;
    const p = make(source);
    expect(p.actions.every((a) => a.amount === 0)).toBe(true);
    expect(p.feasibility).toBe(income === null ? "incomplete" : "infeasible");
  }
});
it("rejects cycles and missing dependencies", () => {
  const a = { id: "a", dependencies: ["b"] },
    b = { id: "b", dependencies: ["a"] };
  expect(() => order([a, b])).toThrow();
  expect(() => order([a])).toThrow();
  expect(order([a, { ...b, dependencies: [] }])[0].id).toBe("b");
});
it("preserves deterioration and caps only the displayed progress", () => {
  expect(progress(85, 60, 30, false).display).toBeCloseTo(45.45);
  expect(progress(0, 120, 100, true)).toMatchObject({ display: 100, raw: 120 });
  expect(progress(50, 70, 30, false)).toMatchObject({ display: 0, raw: -100 });
  expect(progress(5, 5, 5, true).display).toBe(100);
  expect(progress(5, null, 5, true).display).toBeNull();
});

import { draft } from "../../lib/engines/adaptation/plan-recalculation";
import {
  apply,
  open,
  blocked,
  type Book,
} from "../../lib/engines/planning/state-machine";
import {
  observe,
  verify,
} from "../../lib/engines/progress/verification-engine";
import { review, history } from "../../lib/engines/reviews/financial-review";
import {
  diff,
  detectChanges,
} from "../../lib/engines/adaptation/change-detector";
import { decisionRequest } from "../../lib/domain/decisions";
const settings = {
  id,
  now,
  days: 30,
  budget: 550000,
  strategy: "avalanche",
  terms: d.terms,
  goals: [{ type: "utilization", target: 30 }],
};
const active = () =>
  apply(
    draft(d, settings),
    { kind: "plan", to: "active", approved: true },
    crypto.randomUUID(),
    now,
  );
function record(
  b: Book,
  key: string,
  n: number,
  request = crypto.randomUUID(),
) {
  return apply(
    b,
    {
      kind: "action",
      action: key,
      day: b.plan.start,
      amount: n,
      to: "completed",
    },
    request,
    now,
  );
}
it("protects blocked payments, retains variance, idempotency and completion history", () => {
  let b = active();
  const a = b.plan.actions.find((x) => x.bucket === "extra")!;
  expect(blocked(b, a.id)).toBe(true);
  expect(() => record(b, a.id, 1)).toThrow();
  for (const x of b.plan.actions) {
    if (x.id === a.id) break;
    if (x.scheduled === b.plan.start) b = record(b, x.id, x.amount);
  }
  expect(blocked(b, a.id)).toBe(false);
  const token = crypto.randomUUID();
  b = record(b, a.id, 400000, token);
  expect(record(b, a.id, 400000, token)).toBe(b);
  expect(b.journal.at(-1)).toMatchObject({
    amount: 400000,
    variance: -150000,
    classification: "partial",
  });
  expect(b.plan.actions.find((x) => x.id === a.id)).toMatchObject({
    amount: 550000,
    paid: 400000,
    status: "in-progress",
  });
  b = record(b, a.id, 150000);
  expect(b.plan.actions.find((x) => x.id === a.id)).toMatchObject({
    verification: "user-confirmed",
    status: "completed",
  });
  const corrected = apply(
    b,
    { kind: "action", action: a.id, day: b.plan.start, to: "pending" },
    crypto.randomUUID(),
    now,
  );
  expect(corrected.journal.length).toBeGreaterThan(b.journal.length);
  expect(corrected.plan.actions.find((x) => x.id === a.id)?.paid).toBe(0);
  expect(b.plan.actions.find((x) => x.id === a.id)?.paid).toBe(550000);
  expect(() =>
    apply(
      b,
      {
        kind: "action",
        action: a.id,
        day: b.plan.start,
        to: "pending",
        note: "x".repeat(181),
      },
      id,
      now,
    ),
  ).toThrow();
  expect(() =>
    apply(b, { kind: "goal", goal: "not-owned", paused: true }, id, now),
  ).toThrow();
});
it("suspends unaffordable funds and leaves the old version unchanged", () => {
  const b = active(),
    lower = structuredClone(d);
  lower.profile.monthlyNetIncomePaise = 4700000;
  const obs = observe(b, d.report, lower, d.asOf);
  const changed = apply(
    b,
    { kind: "observe", reportId: d.report.id },
    crypto.randomUUID(),
    now,
    obs,
  );
  expect(changed.holds.length).toBeGreaterThan(0);
  expect(
    detectChanges(b.plan, obs.metrics).some(
      (x) => x.level === "plan-infeasible",
    ),
  ).toBe(true);
  const revised = draft(
    lower,
    { ...settings, id: crypto.randomUUID(), parent: id, version: 2 },
    changed,
  );
  expect(diff(b.plan, revised.plan).budget).toBe(-250000);
  expect(revised.plan.status).toBe("draft");
  expect(b.plan.status).toBe("active");
  expect(b.holds).toEqual([]);
  expect(() =>
    apply(b, { kind: "plan", to: "active", approved: true }, id, now),
  ).toThrow();
});
it("keeps projections and reported changes distinct", () => {
  const demo = structuredClone(d);
  demo.report.accounts[0].openedAt = "2021-02-01";
  demo.report.accounts[0].lenderName = "Example";
  const b = apply(
    open(generate(demo, settings)),
    { kind: "plan", to: "active", approved: true },
    id,
    now,
  );
  expect(review(b, d.asOf, d.asOf).observedDebt).toBeNull();
  expect(history([b.plan.baseline])[0].difference).toBeNull();
  const newer = structuredClone(demo);
  newer.report.id = crypto.randomUUID();
  newer.report.reportDate = "2027-01-31";
  for (const x of [
    ...newer.report.accounts,
    ...newer.report.paymentHistory,
    ...newer.report.enquiries,
    newer.report.scoreRecord!,
  ])
    x.reportId = newer.report.id;
  newer.report.scoreRecord!.reportDate = newer.report.reportDate;
  newer.report.accounts[0].outstandingBalancePaise = 4000000;
  const obs = observe(b, demo.report, newer, "2027-01-31");
  const latest = apply(
    b,
    { kind: "observe", reportId: newer.report.id },
    crypto.randomUUID(),
    "2027-01-31T00:00:00Z",
    obs,
  );
  const result = review(latest, d.asOf, "2027-01-31");
  expect(result.observedDebt).toBe(-500000);
  expect(result.reported).toBe(0);
  expect(verify(latest, demo.report.accounts[0].id).limitation).toMatch(
    /no independent/,
  );
  expect(demo.report.accounts[0].outstandingBalancePaise).toBe(4500000);
});
it("limits dates, cycles, unsupported activations and unavailable data", () => {
  expect(make(decisionExample(7)).feasibility).toBe("incomplete");
  const x = structuredClone(d);
  x.report.accounts[0].outstandingBalancePaise = null;
  expect(make(x).actions.every((x) => !x.amount)).toBe(true);
  expect(() => generate(d, { ...settings, days: 366 })).toThrow();
  expect(() =>
    generate(d, {
      ...settings,
      goals: [{ type: "payoff", account: crypto.randomUUID(), target: 0 }],
    }),
  ).toThrow();
  const p = make();
  p.actions[0].dependencies = [p.actions[0].id];
  expect(() => open(p)).toThrow();
  expect(() =>
    apply(
      active(),
      { kind: "action", action: "foreign", day: d.asOf, to: "completed" },
      id,
      now,
    ),
  ).toThrow();
});
it.each([1, 10, 50])(
  "measures generation for %i accounts",
  (size) => {
    const x = decisionExample(0),
      a = x.report.accounts[0];
    x.profile.monthlyNetIncomePaise = 100000000;
    x.report.paymentHistory = [];
    x.report.accounts = Array.from({ length: size }, (_, i) => ({
      ...a,
      id: "11111111-1111-4111-8111-" + String(i).padStart(12, "0"),
      maskedAccountReference: "****" + String(i).padStart(4, "0"),
      interestRate: 10 + i,
      outstandingBalancePaise: 4000000,
      minimumDuePaise: 150000,
    }));
    x.terms = Object.fromEntries(
      x.report.accounts.map((a) => [
        a.id,
        { prepayment: "allowed", monthlyFeePaise: 0, minimumPercent: 5 },
      ]),
    );
    const start = performance.now(),
      p = make(x),
      single = performance.now();
    const many = draft(decisionRequest.parse(x), {
        ...settings,
        days: 90,
        terms: x.terms,
        goals: [
          ...settings.goals,
          { type: "debt", target: 1000000 },
          { type: "reserve", target: 8000000 },
        ],
      }),
      multi = performance.now();
    const revised = draft(
      x,
      {
        ...settings,
        days: 90,
        terms: x.terms,
        id: crypto.randomUUID(),
        parent: id,
        version: 2,
      },
      many,
    );
    const changed = performance.now();
    diff(many.plan, revised.plan);
    console.info(
      "planning ms",
      size,
      [
        single - start,
        multi - single,
        changed - multi,
        performance.now() - changed,
      ]
        .map((x) => x.toFixed(2))
        .join(" "),
    );
    expect(validate(p)).toBe("valid");
    expect(many.plan.goals).toHaveLength(3);
    expect(validate(revised.plan)).toBe("valid");
  },
  60000,
);

import { actionChanges } from "../../lib/engines/adaptation/change-detector";
import { weekly } from "../../lib/engines/reviews/weekly-review";
import { monthly } from "../../lib/engines/reviews/monthly-review";
import { dayPlus } from "../../lib/engines/planning/model";
it("checks retry intent, missed commitments, review windows and revised goals", () => {
  const b = active(),
    key = crypto.randomUUID(),
    a = b.plan.actions[0],
    done = record(b, a.id, 0, key);
  expect(() =>
    apply(
      done,
      { kind: "action", action: a.id, to: "pending", day: b.plan.start },
      key,
      now,
    ),
  ).toThrow(/conflict/);
  const until = dayPlus(b.plan.start, 45);
  expect(
    actionChanges(done.plan, until).some(
      (x) => x.level === "requires-recalculation",
    ),
  ).toBe(true);
  expect(weekly(done, until).from).toBe(dayPlus(until, -6));
  expect(monthly(done, until).from).toBe(dayPlus(until, -29));
  const next = draft(
    d,
    {
      ...settings,
      goals: [{ type: "debt", target: 1000000 }],
      parent: id,
      id: crypto.randomUUID(),
      version: 2,
    },
    done,
  );
  expect(diff(done.plan, next.plan).reasons).toContain(
    "Financial goals changed",
  );
  expect(done.plan.goals[0].type).toBe("utilization");
});
it("detects expense and obligation changes even when balances are stable", () => {
  const p = make(),
    m = p.baseline;
  expect(
    detectChanges(p, {
      ...m,
      expenses: (m.expenses ?? 0) + 150000,
      mandatory: (m.mandatory ?? 0) + 10,
    }).map((x) => x.reason),
  ).toEqual(expect.arrayContaining(["expenses changed", "mandatory changed"]));
});
