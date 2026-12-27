import type { CreditImprovementPlan } from "../planning/improvement-plan-engine";
import type { Metrics } from "../progress/goal-tracker";
export function detectChanges(p: CreditImprovementPlan, m: Metrics) {
  const base = p.baseline,
    threshold = p.config.threshold;
  const items: {
    reason: string;
    level:
      | "informational"
      | "requires-review"
      | "requires-recalculation"
      | "plan-infeasible";
  }[] = [];
  if (m.capacity === null || m.capacity < p.budget || (m.cash ?? 0) < 0)
    items.push({
      reason: "Current capacity cannot support the previous budget.",
      level: "plan-infeasible",
    });
  for (const k of [
    "income",
    "expenses",
    "discretionary",
    "contribution",
    "mandatory",
    "capacity",
    "debt",
    "overdue",
  ] as const) {
    const x = base[k],
      y = m[k];
    if (x !== y)
      items.push({
        reason: k + " changed",
        level:
          x === null || y === null
            ? "requires-review"
            : Math.abs(x - y) >= threshold ||
                k === "overdue" ||
                k === "mandatory"
              ? "requires-recalculation"
              : "informational",
      });
  }
  if (base.reportId !== m.reportId)
    items.push({
      reason: "New report. Recheck account matches and obligations.",
      level: "requires-recalculation",
    });
  for (const a of base.accounts) {
    const n = m.accounts.find((x) => x.id === a.id);
    if (
      n &&
      (n.rate !== a.rate ||
        n.limit !== a.limit ||
        n.status !== a.status ||
        n.overdue !== a.overdue ||
        n.balance !== a.balance)
    )
      items.push({
        reason: "Account terms or balance changed · " + (a.reference ?? a.type),
        level: "requires-recalculation",
      });
  }
  return items;
}
export function actionChanges(p: CreditImprovementPlan, day: string) {
  return p.actions.flatMap((a) => {
    if (a.status === "completed")
      return [{ reason: a.title + " completed", level: "informational" }];
    if (
      !["cancelled", "skipped", "superseded"].includes(a.status) &&
      (a.due ?? a.scheduled) < day
    )
      return [
        {
          reason: a.title + " needs follow-up",
          level: a.amount ? "requires-recalculation" : "requires-review",
        },
      ];
    return [];
  });
}
export { diff } from "./plan-diff";
