import { expect, it } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import { guardian, reduce } from "../../lib/guardian/state";
import {
  dates,
  calendar,
  forecast,
  risks,
  suggest,
} from "../../lib/guardian/payments";
import { schedule, retry, providers } from "../../lib/guardian/notifications";
import {
  candidates,
  letter,
  checklist,
  eligibility,
} from "../../lib/guardian/disputes";
const r = decisionExample().report,
  now = "2027-12-01T06:00:00Z",
  day = now.slice(0, 10);
const seed = () => guardian(r, now, true);
type State = ReturnType<typeof seed>;
const run = (b: State, c: unknown, id = crypto.randomUUID()) =>
  reduce(b, c, id, now, r);
const pay = (b: State, n: number) => ({
  kind: "pay",
  day,
  amount: n,
  allocations: [{ id: b.obligations[0].id, amount: n }],
});
it("keeps a statement separate, reconciles partial payments and reversals", () => {
  const b = seed(),
    key = crypto.randomUUID(),
    cmd = pay(b, 100000),
    a = run(b, cmd, key);
  expect(run(a, cmd, key)).toBe(a);
  expect(() => run(a, pay(b, 2), key)).toThrow();
  expect(calendar(a, day)[0].status).toBe("partially-paid");
  const full = run(a, pay(a, 300000));
  expect(calendar(full, day)[0]).toMatchObject({
    status: "minimum-satisfied",
    remaining: 0,
    statementLeft: 1600000,
  });
  expect(
    schedule(full, now).some((x) => x.entity === b.obligations[0].id),
  ).toBe(false);
  const rev = run(full, { kind: "reverse", payment: key });
  expect(calendar(rev, day)[0].remaining).toBe(100000);
  expect(() => run(rev, { kind: "reverse", payment: key })).toThrow();
  expect(() => run(a, { ...cmd, amount: 1 })).toThrow();
  expect(() =>
    run(a, { ...cmd, allocations: [{ id: crypto.randomUUID(), amount: 1 }] }),
  ).toThrow();
  expect(suggest(b, b.obligations[0].account, 500000)[0].amount).toBe(400000);
});
it("anchors dates, bounds recurrence and respects pauses", () => {
  expect(dates("2024-01-31", "monthly", 3, "clamp")).toEqual([
    "2024-01-31",
    "2024-02-29",
    "2024-03-31",
  ]);
  expect(dates("2024-01-31", "monthly", 3, "skip")).toEqual([
    "2024-01-31",
    "2024-03-31",
  ]);
  expect(dates("2024-02-29", "annual", 2, "clamp")[1]).toBe("2025-02-28");
  expect(() => dates(day, "weekly", 1000, "skip")).toThrow();
  const b = seed();
  b.obligations[0].state = "cancelled";
  b.obligations[1].due = null;
  expect(calendar(b, day).map((x) => x.status)).toEqual([
    "cancelled",
    "requires-confirmation",
  ]);
  expect(forecast(b, day, 7).missing.length).toBeGreaterThan(0);
});
it("detects before-income deficits without inventing opening cash", () => {
  const b = seed();
  expect(forecast(b, day, 7).shortfalls[0].gap).toBe(200000);
  expect(risks(b, day).some((x) => x.level === "critical")).toBe(true);
  b.cash = 1000000;
  expect(forecast(b, day, 7).low).toBe(0);
  b.cash = null;
  expect(forecast(b, day, 7).low).toBeNull();
});
it("deduplicates, respects opt out, limits retries and disables external delivery", () => {
  const b = seed(),
    jobs = schedule(b, now);
  expect(jobs.length).toBeGreaterThan(0);
  expect(schedule(b, now)).toEqual(jobs);
  expect(new Set(jobs.map((x) => x.key)).size).toBe(jobs.length);
  expect(retry(4, now)).toBeNull();
  expect(providers.email.validateConfiguration()).toBe(false);
  b.preferences.enabled = false;
  expect(schedule(b, now)).toEqual([]);
});
it("reviews a concern before submission, keeps responses distinct and checks evidence", () => {
  const b = seed(),
    a = r.accounts[0];
  expect(candidates(r).length).toBeGreaterThan(0);
  const d = run(b, {
    kind: "open",
    account: a.id,
    category: "status",
    claim: "closed",
    explanation: "My statement shows closure",
    confirmed: true,
  });
  const x = d.disputes[0];
  expect(eligibility(x)).toBe("evidence-recommended");
  expect(() =>
    run(d, { kind: "transition", id: x.id, to: "resolved" }),
  ).toThrow();
  expect(letter(x, "clarification")).toContain("closed");
  expect(checklist(x.category).length).toBeGreaterThan(1);
  expect(() =>
    run(d, { kind: "transition", id: crypto.randomUUID(), to: "withdrawn" }),
  ).toThrow();
});
it("measures local workloads", () => {
  const b = seed();
  const start = performance.now();
  calendar(b, day);
  const c = performance.now();
  forecast(b, day, 90);
  const f = performance.now();
  risks(b, day);
  const k = performance.now();
  schedule(b, now);
  const n = performance.now();
  candidates(r);
  console.info("Guardian ms", [
    c - start,
    f - c,
    k - f,
    n - k,
    performance.now() - n,
  ]);
});
import { reconcile } from "../../lib/guardian/reconcile";
import { draft } from "../../lib/engines/adaptation/plan-recalculation";
import { review } from "../../lib/engines/reviews/financial-review";
import { apply } from "../../lib/engines/planning/state-machine";
it("counts linked allocations once in plan reviews and removes reversed effects", () => {
  const input = decisionExample();
  input.report = r;
  const p = apply(
    draft(input, {
      id: crypto.randomUUID(),
      now,
      days: 30,
      budget: 500000,
      strategy: "avalanche",
      terms: input.terms,
      goals: [{ type: "utilization", target: 30 }],
    }),
    { kind: "plan", to: "active", approved: true },
    crypto.randomUUID(),
    now,
  );
  const a = p.plan.actions.find((x) => x.bucket === "mandatory")!;
  const b = reduce(
    guardian(r, now),
    {
      kind: "add",
      item: {
        action: a.id,
        account: a.account,
        mandatory: a.amount,
        total: a.amount,
        due: day,
        type: "emi",
        title: "Practice loan",
      },
    },
    crypto.randomUUID(),
    now,
    r,
    undefined,
    p,
  );
  const paid = run(b, pay(b, a.amount));
  const view = reconcile(p, paid, day);
  expect(review(view, day, day).reported).toBe(a.amount);
  expect(view.plan.actions.find((x) => x.id === a.id)?.paid).toBe(a.amount);
  expect(a.paid).toBe(0);
  const reversed = run(paid, { kind: "reverse", payment: paid.payments[0].id });
  expect(review(reconcile(p, reversed, day), day, day).reported).toBe(0);
});
it("protects a minimum without claiming full settlement, supports correction and rejects overlap", () => {
  const b = seed();
  b.obligations[0].mandatory = 100000;
  const a = run(b, pay(b, 100000));
  expect(calendar(a, day)[0]).toMatchObject({
    status: "minimum-satisfied",
    statementLeft: 1900000,
  });
  const d = run(a, {
    kind: "correct",
    payment: a.payments[0].id,
    allocations: [{ id: "sample0", amount: 50000 }],
  });
  expect(calendar(d, day)[0].remaining).toBe(50000);
  expect(() =>
    run(b, {
      kind: "add",
      item: {
        title: "Repeated card",
        account: b.obligations[0].account,
        type: "overdue",
        due: b.obligations[0].due,
        mandatory: 20000,
        total: 20000,
      },
    }),
  ).toThrow();
  expect(() =>
    run(b, {
      kind: "add",
      item: {
        title: "Foreign loan",
        account: crypto.randomUUID(),
        type: "emi",
        due: day,
        mandatory: null,
        total: null,
      },
    }),
  ).toThrow();
});
it("keeps optional payments separate, does not use income before it arrives", () => {
  const b = seed();
  b.flows.push({
    day: "2027-12-07",
    amount: 500000,
    id: "salary",
    type: "income",
  });
  expect(forecast(b, day, 7).daily.at(-1)?.cash).toBe(300000);
  expect(forecast(b, day, 7).low).toBe(-200000);
  b.obligations[0].type = "additional";
  b.obligations[0].state = "cancelled";
  expect(forecast(b, day, 7).low).toBe(200000);
  b.obligations[1].mandatory = null;
  expect(calendar(b, day)[1].status).toBe("requires-confirmation");
  expect(schedule(b, now).some((x) => x.entity === "sample0")).toBe(false);
});
it("guards mixed ownership, foreign reminders and case fields", () => {
  const b = seed();
  expect(() =>
    reduce(b, { kind: "cash", amount: 5 }, crypto.randomUUID(), now, {
      ...r,
      userId: crypto.randomUUID(),
    }),
  ).toThrow();
  expect(() => run(b, { kind: "read", id: "another" })).toThrow();
  expect(() =>
    run(b, { kind: "letter", id: "case", text: "a".repeat(2401) }),
  ).toThrow();
  expect(() =>
    run(b, {
      kind: "open",
      account: r.accounts[0].id,
      category: "remove accurate history",
      claim: "x",
      explanation: "x",
      confirmed: true,
    }),
  ).toThrow();
  expect(() =>
    run(b, {
      kind: "pay",
      ...{ amount: 100, day, allocations: [{ id: "sample0", amount: -100 }] },
    }),
  ).toThrow();
});
it("delays quiet reminders, handles read receipts and fails closed with no provider", async () => {
  const b = seed();
  b.preferences.at = 22;
  const first = schedule(b, now)[0];
  expect(first.scheduled.endsWith("02:30:00.000Z")).toBe(true);
  await expect(providers.email.send(first)).rejects.toThrow();
  expect(retry(2, now)).toBe("2027-12-01T06:02:00.000Z");
  const a = run(b, { kind: "read", id: "all" });
  expect(
    schedule(a, now)
      .filter((x) => x.scheduled <= now)
      .every((x) => x.read),
  ).toBe(true);
});
it("measures bounded scheduling at 200 open items", () => {
  const b = seed();
  b.obligations = Array.from({ length: 200 }, (_, i) => ({
    ...b.obligations[0],
    id: "item" + i,
    account: null,
    title: "Expense " + i,
    type: "custom",
  }));
  const a = performance.now();
  calendar(b, day);
  const c = performance.now();
  forecast(b, day, 90);
  const d = performance.now();
  risks(b, day);
  const e = performance.now();
  const jobs = schedule(b, now);
  const f = performance.now();
  expect(jobs.length).toBeGreaterThan(500);
  console.info("Guardian 200 ms", [c - a, d - c, e - d, f - e]);
});
it("invalidates old opening cash on day changes or after a recorded payment", () => {
  const b = seed();
  expect(forecast(b, "2027-12-02", 7).low).toBeNull();
  expect(forecast(run(b, pay(b, 100)), day, 7).low).toBeNull();
  b.obligations[0].userId = crypto.randomUUID();
  expect(() => run(b, pay(b, 100))).toThrow();
});
it("requires source confirmation and preserves submission and response history", () => {
  const c = {
    kind: "open",
    category: "status",
    account: r.accounts[0].id,
    confirmed: true,
    claim: "closed",
    explanation: "Reviewed statement",
  };
  let b = run(seed(), c);
  const id = b.disputes[0].id;
  expect(() =>
    run(b, { kind: "transition", id, to: "evidence-ready" }),
  ).toThrow();
  b = run(b, {
    kind: "evidence",
    id,
    item: {
      type: "statement",
      description: "Closure notice",
      confirmed: true,
      day,
      reference: "masked",
    },
  });
  for (const to of [
    "evidence-ready",
    "ready-to-submit",
    "submitted-by-user",
    "response-received",
  ])
    b = run(b, {
      kind: "transition",
      id,
      to,
      day,
      channel: "practice",
      reference: "example",
      note: "Reviewed",
    });
  expect(b.disputes[0].timeline).toHaveLength(5);
  expect(b.disputes[0].status).toBe("response-received");
  expect(b.disputes[0].submitted).toBe(day);
  expect(b.disputes[0].verification).not.toBe("authorized-source-verified");
});
