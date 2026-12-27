import { z } from "zod";
import { authorize, clock, type Args, type Context } from "./context";
import { draft, recheck } from "../../engines/adaptation/plan-recalculation";
import { apply, type Book } from "../../engines/planning/state-machine";
import { reduce, type State } from "../../guardian/state";
import { schedule, type Notification } from "../../guardian/notifications";
import { forecast, calendar } from "../../guardian/payments";
import { formatINR } from "../../domain/money";
export const mutations = [
  "save_plan_draft",
  "activate_plan",
  "record_payment",
] as const;
export type Operation = (typeof mutations)[number];
export const proposal = z.strictObject({
  id: z.uuid(),
  conversation: z.uuid(),
  operation: z.enum(mutations),
  changes: z.array(z.string().max(400)).max(200),
  consequence: z.string(),
  expires: z.iso.datetime(),
  version: z.string(),
  status: z.enum(["pending", "approved", "rejected"]),
});
export type Proposal = z.output<typeof proposal>;
export type Prepared = {
  view: Proposal;
  uid: string;
  report: string;
  book?: Book;
  ledger?: State;
  jobs?: Notification[];
  expected: number;
  parentRevision: number | null;
};
export function makeDraft(c: Context, a: Args, id: string) {
  const prior = c.plan;
  return draft(
    c.d,
    {
      now: c.now,
      id,
      days: prior?.plan.config.days ?? 90,
      terms: c.d.terms,
      strategy: c.d.strategy,
      budget: a.amount ?? prior?.plan.budget ?? c.d.budgetPaise,
      goals: prior?.plan.config.goals ?? [
        { type: "utilization", target: a.target ?? c.d.targetPercent },
      ],
      parent: prior?.plan.id ?? null,
      version: (prior?.plan.version ?? 0) + 1,
      reason: prior ? "budget change" : "initial",
    },
    prior,
  );
}
export function prepare(
  c: Context,
  a: Args,
  conversation: string,
  operation: Operation,
): Prepared {
  authorize(c, a);
  const id = crypto.randomUUID(),
    day = clock(c),
    view: Proposal = {
      id,
      conversation,
      version: c.version,
      operation,
      changes: [],
      consequence: "",
      status: "pending",
      expires: new Date(Date.parse(c.now) + 300000).toISOString(),
    };
  const base = {
    uid: c.uid,
    report: c.d.report.id,
    view,
    expected: -1,
    parentRevision: c.plan?.revision ?? null,
  };
  if (operation === "record_payment") {
    const l = c.ledger;
    if (!l || !a.amount || !a.obligation)
      throw Error("Select an obligation and enter a recorded amount.");
    const o = calendar(l, day).find((x) => x.id === a.obligation);
    if (!o) throw Error("Missing obligation");
    const ledger = reduce(
      l,
      {
        kind: "pay",
        day,
        amount: a.amount,
        allocations: [{ id: o.id, amount: a.amount }],
      },
      id,
      c.now,
      c.d.report,
      undefined,
      c.plan,
    );
    view.changes = [
      o.title + " · " + o.id,
      "Record " + formatINR(a.amount) + " on " + day,
      "Allocation · " + formatINR(a.amount) + " · " + (o.action ?? "unlinked"),
    ];
    view.consequence =
      "Self-reported record only. Reconfirm cash. No money moves or reported balance changes.";
    return {
      ...base,
      expected: l.revision,
      ledger,
      jobs: schedule(ledger, c.now),
    };
  }
  let book: Book;
  if (operation === "activate_plan") {
    if (
      !c.pending ||
      c.pending.plan.status !== "draft" ||
      c.pending.plan.parent !== (c.plan?.plan.id ?? null) ||
      c.pending.plan.feasibility !== "valid"
    )
      throw Error("Review an eligible draft first.");
    recheck(c.pending, c.d);
    if (c.ledger && forecast(c.ledger, day, 90).shortfalls.length)
      throw Error("Resolve projected shortfalls before activation.");
    book = apply(
      c.pending,
      { kind: "plan", to: "active", approved: true },
      id,
      c.now,
    );
    base.expected = c.pending.revision;
    view.consequence =
      "Activate this version and supersede its current parent. No payment is made.";
  } else {
    book = makeDraft(c, a, id);
    view.consequence =
      "Save a draft only. No active commitment or account balance changes.";
  }
  const p = book.plan;
  view.changes = [
    "Version " + p.version + " · " + p.id + " · " + p.feasibility,
    p.start + " to " + p.end + " · " + p.config.strategy,
    "Monthly extra ceiling " + formatINR(p.budget),
    ...p.goals.map(
      (g) =>
        g.type +
        " · " +
        (g.unit === "paise" ? formatINR(g.target) : g.target + " " + g.unit) +
        " by " +
        g.deadline,
    ),
    ...p.actions.map(
      (x) =>
        x.scheduled +
        " · " +
        x.title +
        " · " +
        formatINR(x.amount) +
        (x.account
          ? " · " +
            (c.d.report.accounts.find((a) => a.id === x.account)
              ?.maskedAccountReference ?? x.account)
          : ""),
    ),
  ];
  proposal.parse(view);
  return { ...base, book };
}
export function decide(
  c: Context,
  stored: Prepared,
  conversation: string,
  id: string,
  approve: boolean,
) {
  const p = stored.view;
  if (
    c.uid !== stored.uid ||
    stored.report !== c.d.report.id ||
    p.id !== id ||
    p.conversation !== conversation ||
    p.version !== c.version ||
    p.status !== "pending" ||
    Date.parse(p.expires) <= Date.parse(c.now)
  )
    throw Error("Approval unavailable");
  stored.view = { ...p, status: approve ? "approved" : "rejected" };
  return !approve
    ? c
    : {
        ...c,
        version: crypto.randomUUID(),
        ledger: stored.ledger ?? c.ledger,
        pending:
          p.operation === "save_plan_draft"
            ? stored.book
            : p.operation === "activate_plan"
              ? undefined
              : c.pending,
        plan: p.operation === "activate_plan" ? stored.book : c.plan,
      };
}
