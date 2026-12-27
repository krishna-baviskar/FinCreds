import type { Metrics } from "./goal-tracker";
import type { CreditImprovementPlan } from "../planning/improvement-plan-engine";
export function impact(
  start: Metrics,
  latest: Metrics,
  forecast: CreditImprovementPlan["periods"][number] | undefined,
  observed: boolean,
) {
  const reduction = (a: number | null, b: number | null | undefined) =>
    a == null || b == null ? null : a - b;
  return {
    expectedReduction: reduction(start.debt, forecast?.debt),
    observedReduction: observed ? reduction(start.debt, latest.debt) : null,
    observedUse: observed
      ? reduction(latest.utilization, start.utilization)
      : null,
  };
}
