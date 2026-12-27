import { D } from "../../domain/money";
import { utilization } from "../credit-utilization";
import { required } from "../optimization/allocation";
import { z } from "zod";
import {
  simulate,
  type FinancialDigitalTwin,
  type Result,
} from "../simulation/financial-simulator";
import { anchoredMonth } from "../../domain/rates";
import { value } from "../simulation/events";
export const goal = z
  .strictObject({
    type: z.enum([
      "utilization",
      "payoff",
      "reduction",
      "free",
      "cash",
      "reserve",
    ]),
    account: z.uuid().optional(),
    target: value,
    budget: value,
    horizon: z.int().min(1).max(120),
  })
  .refine((g) =>
    g.type === "payoff"
      ? !!g.account
      : g.type !== "utilization" || g.target <= 100,
  );
export type Goal = z.output<typeof goal>;
export function completion(t: FinancialDigitalTwin, g: Goal, r: Result) {
  if (r.status === "incomplete" || r.status === "shortfall") return null;
  return (
    r.months.slice(0, g.horizon).find((m) => {
      switch (g.type) {
        case "utilization":
          return (
            m.combined !== null &&
            m.accounts
              .reduce(
                (difference, a) =>
                  a.limit
                    ? difference.plus(
                        new D(a.balance)
                          .mul(100)
                          .minus(new D(a.limit).mul(g.target)),
                      )
                    : difference,
                new D(0),
              )
              .lte(0)
          );
        case "free":
          return m.debt === 0;
        case "payoff":
          return m.accounts.some((a) => a.id === g.account && a.balance === 0);
        case "cash":
          return m.cash >= t.cash.cashFlowPaise! + g.target;
        case "reserve":
          return m.reserve !== null && m.reserve >= g.target;
        case "reduction":
          return t.initialDebt! - m.debt >= g.target;
      }
    })?.date ?? null
  );
}
export function solve(t: FinancialDigitalTwin, input: unknown) {
  const g = goal.parse(input);
  if (
    t.data.report.accounts.length * g.horizon > 600 ||
    t.missing.length ||
    (g.type === "reserve" &&
      t.data.profile.availableLiquidSavingsPaise === null) ||
    (g.type === "payoff" &&
      !t.data.report.accounts.some((a) => a.id === g.account)) ||
    (g.type === "utilization" && t.usage.combined === null)
  )
    return {
      status: "unsupported",
      reason:
        "Check source coverage, account or solver limit of 600 account-months.",
    } as const;
  const cap = Math.min(
    1e12,
    Math.max(g.budget, t.cash.capacityPaise ?? 0, t.initialDebt ?? 0),
  );
  const values = new Set([
    0,
    g.budget,
    Math.min(g.budget, t.cash.capacityPaise ?? 0),
    t.cash.capacityPaise ?? 0,
  ]);
  if (g.type === "utilization") {
    const accounts = t.data.report.accounts.map((a) => ({
      ...a,
      outstandingBalancePaise: a.outstandingBalancePaise! - required(a)!,
    }));
    const gap = utilization({ accounts, targetPercent: g.target }).combined
      ?.requiredPaise;
    if (gap !== undefined) values.add(Math.ceil(gap / g.horizon));
  }
  if (g.type === "reserve")
    values.add(
      Math.max(
        0,
        Math.ceil(
          (g.target - t.data.profile.availableLiquidSavingsPaise!) / g.horizon,
        ) - t.cash.reservePaise!,
      ),
    );
  for (let i = 1; i <= 16; i++) {
    values.add(Math.ceil((i * g.budget) / 16));
    values.add(Math.ceil((i * cap) / 16));
  }
  const run = (n: number, horizon: number) =>
    simulate(t, {
      horizon,
      strategy: g.type === "utilization" ? "utilization-first" : "avalanche",
      actions: n
        ? [
            g.type === "reserve"
              ? {
                  type: "reserve",
                  amount: t.cash.reservePaise! + n,
                  date: t.asOf,
                  id: "goal",
                }
              : {
                  type: "monthly",
                  amount: n,
                  frequency: "monthly",
                  date: t.asOf,
                  id: "goal",
                  account: g.type === "payoff" ? g.account : undefined,
                  end:
                    g.type === "cash" && horizon > 1
                      ? anchoredMonth(t.asOf, horizon - 2)
                      : undefined,
                },
          ]
        : [],
    });
  let best: number | null = null,
    date: string | null = null,
    maximum: number | null = null,
    fixed: string | null = null,
    iterations = 0;
  for (const n of [...values].sort((a, b) => a - b)) {
    if (n + (g.type === "reserve" ? t.cash.reservePaise! : 0) > 1e12) continue;
    const r = run(n, g.horizon);
    iterations++;
    if (r.status === "incomplete" || r.status === "shortfall") continue;
    const finish = completion(t, g, r);
    if (n === g.budget) fixed = finish;
    if (n <= g.budget)
      maximum = Math.max(
        maximum ?? -Infinity,
        ...r.months.map((m) => t.initialDebt! - m.debt),
      );
    if (finish && best === null) {
      best = n;
      date = finish;
    }
  }
  const extended = Math.min(
    120,
    Math.floor(600 / Math.max(1, t.data.report.accounts.length)),
    g.horizon + 24,
  );
  let alternative = null;
  if (
    !fixed &&
    extended > g.horizon &&
    g.budget + (g.type === "reserve" ? t.cash.reservePaise! : 0) <= 1e12
  ) {
    alternative = completion(
      t,
      { ...g, horizon: extended },
      run(g.budget, extended),
    );
    iterations++;
  }
  return {
    status:
      best !== null && best <= g.budget
        ? "feasible"
        : best !== null || g.budget === 0 || maximum === null
          ? "infeasible"
          : "no tested solution",
    required: best,
    date,
    fixed,
    alternative,
    maximum,
    shortfall: best === null ? null : Math.max(0, best - g.budget),
    iterations,
    tolerance: Math.ceil(g.budget / 16),
    assumption:
      "Smallest tested monthly ceiling and largest observed debt reduction. Bounded grid, not a global optimum. Capped payments stop at eligibility.",
  } as const;
}
