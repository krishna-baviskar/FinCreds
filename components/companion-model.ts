import { decisionExample } from "../lib/domain/decision-examples";
import { decisionRequest } from "../lib/domain/decisions";
import { fixtureNames, asOf } from "../lib/domain/synthetic";
import { percent, subtractMoney } from "../lib/domain/money";
import { summarize, type Overview } from "./overview";
import { guardian, reduce } from "../lib/guardian/state";
import type { Context } from "../lib/ai/coach/context";
import { draft } from "../lib/engines/adaptation/plan-recalculation";
import { apply } from "../lib/engines/planning/state-machine";
export const profiles = [...fixtureNames, "Guided repayment"];
export type View = Exclude<Overview, null | string>;
export type Account = View["accounts"][number];
export function preview(a: Account, value: number, view: View) {
  const balance = a.balance;
  if (
    balance === null ||
    balance < 0 ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > balance
  )
    return null;
  const left = subtractMoney(balance, value);
  const capacity =
    view.budget && view.attention !== "check" && view.coverage === "complete"
      ? Math.max(0, view.budget.net)
      : null;
  return {
    left,
    capacity,
    fits:
      capacity !== null &&
      value > 0 &&
      value <= capacity &&
      a.status === "active",
    before: a.limit ? percent(balance, a.limit) : null,
    after: a.limit ? percent(left, a.limit) : null,
  };
}
export function priority(view: View) {
  const list = view.accounts.filter((a) => a.status === "active");
  return (
    list.find((a) => a.overdue !== null && a.overdue > 0) ??
    list
      .filter((a) => a.due && a.required)
      .sort((a, b) => a.due!.localeCompare(b.due!))[0] ??
    list[0]
  );
}
export type BudgetEdit = Partial<
  Record<
    | "monthlyNetIncomePaise"
    | "essentialExpensesPaise"
    | "discretionaryExpensesPaise"
    | "emergencyReserveContributionPaise",
    number | null
  >
>;
export function sample(index: number, edit?: BudgetEdit) {
  const d = decisionExample(index === 6 ? 0 : index);
  if (index === 6) {
    Object.assign(d.report.accounts[0], {
      creditLimitPaise: 500000,
      outstandingBalancePaise: 200000,
      minimumDuePaise: 10000,
    });
    d.profile.monthlyNetIncomePaise = 3710000;
    Object.assign(d.report.scoreRecord!, {
      availability: "reported",
      reportedScore: 652,
      rangeMin: 300,
      rangeMax: 900,
    });
  }
  if (edit) Object.assign(d.profile, edit);
  const view = summarize(d.report, d.profile, asOf);
  d.budgetPaise =
    view.attention === "check" ? 0 : Math.max(0, view.budget?.net ?? 0);
  return { view, d };
}
export function syntheticContext(index: number, edit?: BudgetEdit): Context {
  const { d } = sample(index, edit),
    now = asOf + "T06:00:00.000Z";
  let ledger = guardian(d.report, now);
  for (const a of d.report.accounts.filter(
    (a) =>
      a.accountStatus === "active" &&
      a.nextDueDate &&
      (a.minimumDuePaise ?? a.emiAmountPaise) != null,
  )) {
    ledger = reduce(
      ledger,
      {
        kind: "add",
        item: {
          account: a.id,
          title: a.lenderName || "Payment",
          type: a.minimumDuePaise != null ? "card" : "emi",
          due: a.nextDueDate,
          mandatory: a.minimumDuePaise ?? a.emiAmountPaise,
          total:
            a.minimumDuePaise != null
              ? a.outstandingBalancePaise
              : a.emiAmountPaise,
          overdue: a.overdueIncludedPaise,
        },
      },
      crypto.randomUUID(),
      now,
      d.report,
    );
  }
  return {
    d: decisionRequest.parse(d),
    ledger,
    uid: d.report.userId,
    now,
    demo: true,
    version: crypto.randomUUID(),
  };
}
export function proposedPlan(c: Context, budget: number) {
  if (!c.demo || budget < 0 || budget > c.d.budgetPaise)
    throw Error("Check budget");
  return draft(c.d, {
    id: crypto.randomUUID(),
    now: c.now,
    days: 90,
    budget,
    strategy: "hybrid",
    terms: c.d.terms,
    goals: [{ type: "utilization", target: 30 }],
  });
}
export function activate(c: Context, budget: number) {
  return apply(
    proposedPlan(c, budget),
    { kind: "plan", to: "active", approved: true },
    crypto.randomUUID(),
    c.now,
  );
}
