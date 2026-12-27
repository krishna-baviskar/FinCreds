import { addMoney } from "../../domain/money";
import { date } from "../../domain/rates";
import { dayPlus } from "../planning/model";
import type { Book } from "../planning/state-machine";
import { measure, value, type Metrics } from "../progress/goal-tracker";
import { actionChanges, detectChanges } from "../adaptation/change-detector";
export function history(values: Metrics[]) {
  const unique = new Map(
    values.filter((x) => x.score).map((x) => [x.reportId, x.score!]),
  );
  return [...unique.values()]
    .sort((a, b) => a.reportDate.localeCompare(b.reportDate))
    .map((s, i, all) => {
      const prior = all
        .slice(0, i)
        .reverse()
        .find(
          (a) =>
            a.bureau === s.bureau &&
            a.reportDate < s.reportDate &&
            a.rangeMin === s.rangeMin &&
            a.rangeMax === s.rangeMax &&
            a.reportedScore !== null,
        );
      return {
        ...s,
        previous: prior?.reportedScore ?? null,
        difference:
          prior?.reportedScore != null && s.reportedScore !== null
            ? s.reportedScore - prior.reportedScore
            : null,
      };
    });
}
export function review(b: Book, from: string, to: string) {
  date.parse(from);
  date.parse(to);
  if (from > to || dayPlus(from, 365) < to) throw Error("Use up to 366 days");
  const p = b.plan,
    inRange = (day: string) => day >= from && day <= to;
  const points = [
    { day: p.start, source: "baseline", metrics: p.baseline },
    ...b.observations,
  ].filter((x) => x.day <= to);
  const start = points.filter((x) => x.day < from).at(-1) ?? points[0],
    last = points.at(-1);
  if (!start || !last) throw Error("Review starts before plan");
  const m = last.metrics;
  const recent = b.observations.filter((x) => inRange(x.day)),
    journal = b.journal
      .filter((e) => inRange(e.date))
      .sort(
        (a, b) =>
          a.date.localeCompare(b.date) || a.created.localeCompare(b.created),
      );
  const live = p.actions.filter(
    (a) =>
      !["cancelled", "skipped", "superseded", "completed"].includes(a.status),
  );
  const overdue = live.filter((a) => (a.due ?? a.scheduled) < to);
  const scheduled = p.actions.filter((a) => inRange(a.scheduled));
  const payments = journal.filter((x) => x.type === "payment-recorded");
  const correction = journal.filter(
    (x) =>
      x.type === "action-reopened" &&
      p.actions.some((a) => a.id === x.action && a.bucket !== "reserve"),
  );
  const forecast = p.periods.filter((x) => x.date <= to).at(-1);
  const delta = (a: number | null, b: number | null) =>
    a === null || b === null ? null : b - a;
  const goals = p.goals.map((g) => {
    const progress = measure(m, g, g.baseline),
      paused = b.paused.includes(g.id);
    return {
      ...g,
      current: value(m, g),
      progress,
      status: paused
        ? "paused"
        : progress.status === "achieved"
          ? "achieved"
          : g.deadline < to || g.status === "at-risk" || b.holds.length
            ? "at-risk"
            : progress.status,
      trail: points.map((x) => ({
        day: x.day,
        source: x.source,
        ...measure(x.metrics, g, g.baseline),
      })),
    };
  });
  return {
    from,
    to,
    points,
    scores: history(points.map((x) => x.metrics)),
    journal,
    goals,
    overdue,
    upcoming: live.filter(
      (a) => a.scheduled > to && a.scheduled <= dayPlus(to, 7),
    ),
    remaining: live.length,
    completed: p.actions.filter((a) => a.completed && inRange(a.completed)),
    mandatory: scheduled
      .filter((a) => a.bucket === "mandatory")
      .map((a) => a.status),
    planned: addMoney(
      ...scheduled
        .filter((a) => a.bucket === "extra" || a.bucket === "mandatory")
        .map((a) => a.amount),
    ),
    reported: addMoney(
      ...payments.map((e) => e.amount ?? 0),
      ...correction.map((e) => -(e.amount ?? 0)),
    ),
    opening: start.metrics,
    latest: m,
    forecast,
    observedDebt: recent.length ? delta(start.metrics.debt, m.debt) : null,
    observedUse: recent.length
      ? delta(start.metrics.utilization, m.utilization)
      : null,
    changes: [...detectChanges(p, m), ...actionChanges(p, to).slice(0, 10)],
    next: b.holds.length
      ? "Suspend monetary actions and review a revision."
      : overdue.length
        ? "Check past due plan items against current statements."
        : !recent.length
          ? "No new observation. Progress cannot yet be independently assessed."
          : (live[0]?.title ?? "Review evidence and close the plan."),
  };
}
