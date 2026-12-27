import type { RequestInput } from "../../domain/decisions";
import type { Book, Journal } from "../planning/state-machine";
import { current, open } from "../planning/state-machine";
import { generate } from "../planning/improvement-plan-engine";
import { generation, periodKey } from "../planning/model";
import { detectChanges } from "./change-detector";
import { metrics } from "../progress/goal-tracker";
import { decisionRequest } from "../../domain/decisions";
export function refreshed(source: RequestInput, prior?: Book) {
  const input = structuredClone(source);
  if (prior) {
    if (
      prior.plan.userId !== input.report.userId ||
      prior.plan.baseline.bureau !== input.report.bureau
    )
      throw Error("Incompatible owner or bureau");
    const latest = current(prior);
    if (
      latest.reportDate &&
      (!input.report.reportDate || latest.reportDate > input.report.reportDate)
    )
      throw Error("Use the latest available report");
    if (
      prior.observations.length &&
      latest.reportId === input.report.id &&
      prior.plan.reportId === input.report.id
    ) {
      for (const a of input.report.accounts) {
        const old = prior.plan.baseline.accounts.find((x) => x.id === a.id);
        const updated = latest.accounts.find((x) => x.id === a.id);
        if (
          updated &&
          old?.balance === a.outstandingBalancePaise &&
          updated.balance !== old.balance
        )
          a.outstandingBalancePaise = updated.balance;
      }
    }
  }
  return input;
}
export function draft(source: RequestInput, raw: unknown, prior?: Book) {
  const g = generation.parse(raw);
  if (
    g.parent !== (prior?.plan.id ?? null) ||
    g.version !== (prior?.plan.version ?? 0) + 1
  )
    throw Error("Version conflict");
  const book = open(generate(refreshed(source, prior), g)),
    p = book.plan;
  const base: Journal = {
    id: p.id,
    userId: p.userId,
    planId: p.id,
    date: p.start,
    created: p.created,
    source: "system",
    type: prior ? "plan-revised" : "plan-created",
    verification: "not-required",
  };
  book.journal.push(
    base,
    ...p.goals.map((x) => ({
      ...base,
      id: x.id,
      goal: x.id,
      type: "goal-created",
    })),
  );
  if (prior) {
    const paid = prior.plan.actions.filter(
      (a) => a.paid > 0 && periodKey(a.scheduled) === periodKey(p.start),
    );
    if (paid.length) {
      const period = p.periods[0];
      if (period) {
        const done = new Set<string>();
        for (const a of p.actions.filter((x) => x.period === 0 && x.amount)) {
          const previous = paid.find(
            (x) => x.bucket === a.bucket && x.account === a.account,
          );
          if (
            previous &&
            p.reportId === prior.plan.reportId &&
            p.baseline.debt === prior.plan.baseline.debt &&
            previous.paid <= a.amount
          ) {
            a.paid = previous.paid;
            a.verification = previous.verification;
            a.completed = previous.completed;
            a.status = a.amount === a.paid ? "completed" : "in-progress";
            done.add(previous.id);
          } else {
            a.status = "blocked";
            a.description +=
              " Earlier payments were recorded this month. Do not duplicate them.";
          }
        }
        if (done.size !== paid.length) {
          book.holds.push(
            "Reconcile this month’s recorded funds before a new monetary plan. Start next month or use a non-monetary review.",
          );
        }
      }
    }
  }
  return book;
}
export function recheck(b: Book, source: RequestInput) {
  const d = decisionRequest.parse(refreshed(source, b));
  const m = metrics(d),
    p = b.plan;
  const changes = detectChanges(p, m);
  if (
    p.feasibility === "valid" &&
    (changes.some((x) => x.level !== "informational") ||
      p.baseline.profileDate !== m.profileDate ||
      p.baseline.accounts.length !== m.accounts.length)
  )
    throw Error("Financial position changed. Generate a revision.");
  return changes;
}
