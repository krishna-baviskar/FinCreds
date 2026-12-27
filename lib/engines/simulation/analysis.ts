import { apiRequest } from "../../domain/decisions";
import { z } from "zod";
import { schedule, scenario, type Scenario } from "./events";
import {
  comparePlans,
  assumptions,
  type FinancialDigitalTwin,
} from "./financial-simulator";
import { costs } from "../loan-analysis/balance-transfer";
import { completion, goal, solve, type Goal } from "../goals/goal-planner";
export const workspaceRequest = apiRequest.extend({
  plans: z.array(scenario).min(1).max(4),
  goal: goal.optional(),
  parent: z.uuid().nullable().default(null),
  load: z.uuid().optional(),
});
export function analyze(
  t: FinancialDigitalTwin,
  plans: Scenario[],
  target?: Goal,
) {
  const count = t.data.report.accounts.length;
  if (!plans.length || plans.length > 4) throw Error("Check comparison size");
  let allocationWork = 0,
    loanWork = 0;
  for (const p of plans) {
    for (const e of schedule(t.asOf, p).events) {
      if ((e.type === "monthly" || e.type === "pay") && !e.account)
        allocationWork += Math.max(1, count) ** 2;
      if (e.type === "borrow" || e.type === "consolidate") loanWork += e.months;
      if (e.type === "prepay" && e.option === "emi")
        loanWork +=
          t.data.report.accounts.find((a) => a.id === e.account)
            ?.remainingTenureMonths ?? 0;
    }
  }
  if (allocationWork > 1200000 || loanWork > 12000)
    throw Error("Reduce recurring calculations");
  if (
    plans.reduce(
      (s, p) =>
        s +
        p.horizon *
          (count +
            p.actions.filter((e) =>
              ["borrow", "consolidate", "transfer"].includes(e.type),
            ).length),
      0,
    ) +
      plans[0].horizon * count >
    6000
  )
    throw Error("Reduce horizon or comparison size");
  const { baseline, proposals } = comparePlans(t, plans);
  const results = proposals.map(({ run, delta, closureChanges }, i) => ({
    run,
    delta,
    closureChanges,
    analysis: costs(baseline, run, plans[i]),
    completion: target ? completion(t, target, run) : null,
  }));
  const valid = results.flatMap((x) =>
    x.run.status === "valid" && x.run.summary ? [x.run.summary] : [],
  );
  const range = (v: number[]) =>
    v.length ? [Math.min(...v), Math.max(...v)] : null;
  return {
    assumptions,
    baseline,
    results,
    goal: target ? solve(t, target) : null,
    ranges: {
      debt: range(valid.map((x) => x.debt)),
      cost: range(
        valid.flatMap((x) => (x.fees === null ? [] : [x.interest + x.fees])),
      ),
      duration: range(
        valid.flatMap((x) => (x.duration === null ? [] : [x.duration])),
      ),
    },
  };
}
