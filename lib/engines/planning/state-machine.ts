import { addMoney } from "../../domain/money";
import { date, indianCalendarDate } from "../../domain/rates";
import {
  command,
  periodKey,
  type ActionStatus,
  type PlanStatus,
  type Command,
  type Verification,
} from "./model";
import {
  validate,
  type CreditImprovementPlan,
} from "./improvement-plan-engine";
import { milestone } from "../progress/milestone-engine";
import type { Metrics } from "../progress/goal-tracker";
import { detectChanges } from "../adaptation/change-detector";
export const transitions: Record<ActionStatus, ActionStatus[]> = {
  pending: [
    "in-progress",
    "completed",
    "blocked",
    "scheduled",
    "skipped",
    "cancelled",
  ],
  scheduled: [
    "in-progress",
    "completed",
    "blocked",
    "pending",
    "scheduled",
    "skipped",
    "cancelled",
  ],
  "in-progress": [
    "completed",
    "blocked",
    "pending",
    "scheduled",
    "skipped",
    "cancelled",
  ],
  blocked: ["pending", "cancelled"],
  completed: ["pending"],
  skipped: ["pending"],
  cancelled: [],
  superseded: [],
};
const plans: Record<PlanStatus, PlanStatus[]> = {
  draft: ["active", "cancelled", "archived"],
  active: ["paused", "completed", "cancelled"],
  paused: ["active", "cancelled", "archived"],
  completed: ["archived"],
  cancelled: ["archived"],
  archived: [],
  superseded: [],
};
export type Journal = {
  id: string;
  userId: string;
  planId: string;
  date: string;
  created: string;
  source: "user-reported" | "user-supplied" | "report-observed" | "system";
  type: string;
  verification: Verification;
  action?: string;
  goal?: string;
  account?: string | null;
  amount?: number;
  method?: string;
  note?: string;
  evidence?: string;
  variance?: number;
  reportId?: string;
  intent?: string;
  classification?: string;
};
export type Observation = {
  day: string;
  source: Journal["source"];
  metrics: Metrics;
  matched: string[];
  warnings: string[];
};
export type Book = {
  plan: CreditImprovementPlan;
  revision: number;
  journal: Journal[];
  observations: Observation[];
  paused: string[];
  holds: string[];
  milestones: Record<string, string>;
  manualBlocks: string[];
};
export function open(plan: CreditImprovementPlan): Book {
  if (validate(plan) === "invalid") throw Error("Invalid plan");
  return {
    plan: structuredClone(plan),
    revision: 0,
    journal: [],
    observations: [],
    paused: [],
    holds: [],
    milestones: Object.fromEntries(
      plan.milestones.map((x) => [x.goal, x.state]),
    ),
    manualBlocks: [],
  };
}
export function current(b: Book) {
  return b.observations.at(-1)?.metrics ?? b.plan.baseline;
}
export function blocked(b: Book, id: string) {
  const a = b.plan.actions.find((x) => x.id === id);
  return (
    !a ||
    b.manualBlocks.includes(id) ||
    a.dependencies.some(
      (k) =>
        !b.plan.actions.some((x) => x.id === k && x.status === "completed"),
    ) ||
    (!!a.amount && !!b.holds.length)
  );
}
export function apply(
  input: Book,
  raw: Command,
  id: string,
  now: string,
  observed?: Observation,
): Book {
  const c = command.parse(raw),
    today = indianCalendarDate(now);
  const duplicate = input.journal.find((e) => e.id === id);
  if (duplicate) {
    if (duplicate.intent !== JSON.stringify(c)) throw Error("Request conflict");
    return input;
  }
  const b = structuredClone(input),
    p = b.plan;
  if (b.revision >= 500) throw Error("Version event limit");
  const event: Journal = {
    id,
    intent: JSON.stringify(c),
    userId: p.userId,
    planId: p.id,
    created: now,
    date: today,
    source: "user-reported",
    type: c.kind,
    verification: "user-confirmed",
  };
  const extras: Journal[] = [];
  const also = (type: string, details: Partial<Journal> = {}) =>
    extras.push({ ...event, ...details, type, id: id + "." + extras.length });
  if (c.kind === "plan") {
    if (!plans[p.status].includes(c.to)) throw Error("Invalid plan transition");
    if (c.to === "active") {
      if (validate(p) === "invalid" || p.end < today || b.holds.length)
        throw Error("Recalculate before activating");
      p.activated ??= now;
    }
    if (c.to === "completed" && p.actions.some((a) => a.status !== "completed"))
      throw Error("Open actions remain");
    p.status = c.to;
    event.type = "plan-" + c.to;
  } else {
    if (
      p.status !== "active" &&
      !(p.status === "paused" && c.kind === "observe")
    )
      throw Error("Activate first");
    if (c.kind === "action") {
      const a = p.actions.find((a) => a.id === c.action);
      if (!a || !transitions[a.status].includes(c.to))
        throw Error("Invalid action transition");
      const reopen = a.status === "completed" && c.to === "pending";
      if (c.to !== "scheduled" && (c.day > today || c.day < p.start))
        throw Error("Check entry date");
      if (c.to !== "completed" && c.amount) throw Error("Unexpected payment");
      event.action = a.id;
      event.account = a.account;
      event.note = c.note;
      event.method = c.method;
      event.date = c.to === "scheduled" ? today : c.day;
      if (c.to === "scheduled") {
        if (
          c.day < today ||
          c.day > p.end ||
          (a.amount &&
            periodKey(c.day) !== periodKey(p.periods[a.period].date)) ||
          (a.due && c.day > a.due) ||
          p.actions.some(
            (x) =>
              (a.dependencies.includes(x.id) && x.scheduled > c.day) ||
              (x.dependencies.includes(a.id) && x.scheduled < c.day),
          )
        )
          throw Error("Outside dependency or budget dates");
        a.scheduled = c.day;
      }
      if (c.to === "completed" || c.to === "in-progress") {
        if (blocked(b, a.id) || c.day < a.scheduled)
          throw Error("Resolve dependencies or scheduled date");
      }
      a.status = c.to;
      a.updated = now;
      a.notes = c.note;
      event.type = "action-" + c.to;
      if (c.to === "completed") {
        if (Boolean(a.amount) !== Boolean(c.amount))
          throw Error("Enter the amount actually paid");
        a.paid = addMoney(a.paid, c.amount);
        a.verification = c.evidence ? "evidence-submitted" : "user-confirmed";
        event.evidence = c.evidence;
        event.verification = a.verification;
        event.amount = c.amount;
        event.variance = a.paid - a.amount;
        event.classification =
          a.paid < a.amount
            ? "partial"
            : a.paid > a.amount
              ? "variance"
              : "full";
        if (a.amount)
          event.type =
            a.bucket === "reserve" ? "reserve-recorded" : "payment-recorded";
        if (a.paid < a.amount) a.status = "in-progress";
        else {
          a.completed = c.day;
          if (a.amount) also("action-completed", { amount: undefined });
        }
        if (a.paid > a.amount) {
          a.verification = "requires-review";
          b.holds.push(
            "Payment exceeded allocation. Review cash before further commitments.",
          );
        }
      }
      if (reopen || (c.to === "pending" && a.paid)) {
        event.type = "action-reopened";
        event.amount = a.paid;
        a.paid = 0;
        a.completed = null;
        a.verification = a.amount ? "unverified" : "not-required";
        if (
          p.actions.some(
            (x) => x.dependencies.includes(a.id) && x.status === "completed",
          )
        )
          b.holds.push("A completed prerequisite was reopened.");
      }
      if (c.to === "blocked") b.manualBlocks.push(a.id);
      if (c.to === "pending")
        b.manualBlocks = b.manualBlocks.filter((x) => x !== a.id);
      if (a.amount && ["cancelled", "skipped"].includes(c.to))
        b.holds.push("A financial commitment changed. Review the plan.");
    } else if (c.kind === "goal") {
      if (
        !p.goals.some((x) => x.id === c.goal) ||
        b.paused.includes(c.goal) === c.paused
      )
        throw Error("Unknown or unchanged goal");
      event.type = c.paused ? "goal-paused" : "goal-resumed";
      event.goal = c.goal;
      b.paused = c.paused
        ? [...b.paused, c.goal]
        : b.paused.filter((k) => k !== c.goal);
    } else {
      if (
        !observed ||
        observed.day > today ||
        observed.day < (b.observations.at(-1)?.day ?? p.start) ||
        b.observations.length >= 36
      )
        throw Error("Observation unavailable");
      const before = current(b),
        next = observed.metrics;
      if (
        next.bureau !== p.baseline.bureau ||
        (c.kind === "observe" && next.reportId !== c.reportId)
      )
        throw Error("Incompatible report");
      event.date = date.parse(observed.day);
      event.source = observed.source;
      event.reportId = next.reportId;
      event.verification = observed.warnings.length
        ? "requires-review"
        : observed.matched.length
          ? "evidence-matched"
          : "user-confirmed";
      event.type =
        c.kind === "balance"
          ? "credit-account-updated"
          : before.reportId !== next.reportId
            ? "credit-report-imported"
            : "financial-profile-updated";
      if (before.income !== next.income) also("income-changed");
      if (before.expenses !== next.expenses) also("expense-changed");
      if (observed.warnings.length) also("report-inconsistency");
      const changes = detectChanges(p, next);
      b.holds = [
        ...new Set([
          ...b.holds,
          ...changes
            .filter(
              (x) =>
                x.level === "plan-infeasible" ||
                x.level === "requires-recalculation",
            )
            .map((x) => x.reason),
        ]),
      ];
      b.observations.push(observed);
      for (const goal of p.goals) {
        const prior = b.milestones[goal.id],
          state = milestone(next, goal, prior);
        if (state === "achieved" && prior !== "achieved")
          also("goal-achieved", { goal: goal.id });
        b.milestones[goal.id] = state;
      }
    }
  }
  const completed = new Set(
    p.actions.filter((a) => a.status === "completed").map((a) => a.id),
  );
  for (const a of p.actions) {
    if (!["pending", "scheduled", "blocked"].includes(a.status)) continue;
    if (
      b.manualBlocks.includes(a.id) ||
      a.dependencies.some((d) => !completed.has(d)) ||
      (a.amount && b.holds.length)
    )
      a.status = "blocked";
    else a.status = a.scheduled > today ? "scheduled" : "pending";
  }
  p.updated = now;
  b.revision++;
  b.journal.push(event, ...extras);
  return b;
}
