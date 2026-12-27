import type { Book } from "../engines/planning/state-machine";
import type { State } from "./state";
import { calendar, forecast } from "./payments";
// Derive a single presentation ledger. Never persist this view as a plan command.
export function reconcile(plan: Book, b: State | undefined, day: string) {
  if (!b || b.report !== plan.plan.reportId || b.userId !== plan.plan.userId)
    return plan;
  const result = structuredClone(plan),
    rows = calendar(b, day),
    links = new Map(rows.filter((o) => o.action).map((o) => [o.id, o.action]));
  const ids = new Set(plan.plan.actions.map((x) => x.id));
  for (const p of b.payments) {
    if (p.reversal || p.day > day) continue;
    for (const a of p.allocations) {
      const action = links.get(a.id);
      if (!action || !ids.has(action)) continue;
      const item = result.plan.actions.find((x) => x.id === action)!;
      if (plan.plan.actions.find((x) => x.id === action)?.paid)
        throw Error("Duplicate payment source");
      item.paid += a.amount;
      item.verification = "user-confirmed";
      item.status = item.paid >= item.amount ? "completed" : "in-progress";
      if (item.status === "completed") item.completed = p.day;
      result.journal.push({
        planId: plan.plan.id,
        userId: b.userId,
        action,
        id: p.id + "/" + a.id,
        date: p.day,
        created: p.created,
        source: "user-reported",
        type: "payment-recorded",
        amount: a.amount,
        account: p.account,
        verification: "user-confirmed",
      });
    }
  }
  for (const e of b.journal)
    if (e.type !== "payment-recorded" && e.created >= plan.plan.created)
      result.journal.push({ ...e, planId: plan.plan.id });
  if (
    forecast(b, day, 90).shortfalls.length ||
    rows.some((x) => x.status === "overdue")
  )
    result.holds.push(
      "Guardian reports a shortfall or overdue item. Review the budget before extra repayments.",
    );
  return result;
}
