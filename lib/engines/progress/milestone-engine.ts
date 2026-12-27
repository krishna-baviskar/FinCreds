import type { Metrics } from "./goal-tracker";
import { measure } from "./goal-tracker";
import type { Objective } from "../planning/model";
export function milestone(
  next: Metrics,
  goal: Objective & { baseline: number | null },
  prior: string,
) {
  const result = measure(next, goal, goal.baseline);
  return result.raw === null
    ? "requires-verification"
    : result.status === "achieved"
      ? "achieved"
      : prior === "achieved" || prior === "regressed"
        ? "regressed"
        : "upcoming";
}
