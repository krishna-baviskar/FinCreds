import type { CreditImprovementPlan } from "../planning/improvement-plan-engine";
import { detectChanges } from "./change-detector";
export function diff(a: CreditImprovementPlan, b: CreditImprovementPlan) {
  if (a.userId !== b.userId) throw Error("Owner mismatch");
  const key = (x: (typeof a.actions)[number]) =>
    [x.category, x.account, x.period, x.id.split("/").at(-1)].join("/");
  const before = new Map(
      a.actions.filter((x) => x.status !== "completed").map((x) => [key(x), x]),
    ),
    after = new Map(b.actions.map((x) => [key(x), x]));
  const added = b.actions.filter((x) => !before.has(key(x))),
    removed = [...before.values()].filter((x) => !after.has(key(x))),
    rescheduled = b.actions.filter(
      (x) =>
        before.has(key(x)) && before.get(key(x))?.scheduled !== x.scheduled,
    );
  return {
    added: added.map((x) => x.title),
    removed: removed.map((x) => x.title),
    rescheduled: rescheduled.map((x) => x.title),
    budget: b.budget - a.budget,
    strategy: [a.config.strategy, b.config.strategy],
    target: [a.end, b.end],
    goals: [a.config.goals, b.config.goals],
    debt:
      a.expected?.debt != null && b.expected?.debt != null
        ? b.expected.debt - a.expected.debt
        : null,
    risks: b.risks.filter((x) => !a.risks.includes(x)),
    reasons: [
      b.config.reason,
      ...(JSON.stringify(a.config.goals) !== JSON.stringify(b.config.goals)
        ? ["Financial goals changed"]
        : []),
      ...detectChanges(a, b.baseline).map((x) => x.reason),
    ],
    note: "Different snapshots or horizons can change projections. Check revised goal dates before approval.",
  };
}
