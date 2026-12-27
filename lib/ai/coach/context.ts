import { z } from "zod";
import { decisionRequest, type Decision } from "../../domain/decisions";
import { decisionExample } from "../../domain/decision-examples";
import type { CreditReport } from "../../domain/credit";
import { indianCalendarDate, loanSchema } from "../../domain/rates";
import { guardian, reduce, type State } from "../../guardian/state";
import { apply, type Book } from "../../engines/planning/state-machine";
import { draft } from "../../engines/adaptation/plan-recalculation";
import { amount } from "../../engines/planning/model";
import { event } from "../../engines/simulation/events";
export const language = z.enum(["English", "Hindi", "Marathi"]);
export const args = z.strictObject({
  amount: amount.optional(),
  account: z.uuid().optional(),
  goal: z.string().max(100).optional(),
  action: z.string().max(128).optional(),
  obligation: z.string().max(100).optional(),
  dispute: z.uuid().optional(),
  target: z.int().min(0).max(100).optional(),
  loan: loanSchema.optional(),
  scenario: event.optional(),
  months: z.int().min(1).max(12).default(6),
  days: z.int().min(1).max(90).default(7),
});
export type Args = z.output<typeof args>;
export type Context = {
  uid: string;
  d: Decision;
  now: string;
  version: string;
  demo: boolean;
  old?: CreditReport;
  ledger?: State;
  plan?: Book;
  previous?: Book;
  pending?: Book;
};
export function authorize(c: Context, a: Args) {
  const r = c.d.report;
  if (
    c.uid !== r.userId ||
    c.d.profile.userId !== c.uid ||
    (c.old && c.old.userId !== c.uid) ||
    r.accounts.some((x) => x.userId !== c.uid || x.reportId !== r.id) ||
    (c.ledger &&
      (c.ledger.userId !== c.uid ||
        c.ledger.report !== r.id ||
        [
          ...c.ledger.payments,
          ...c.ledger.disputes,
          ...c.ledger.obligations,
        ].some((x) => x.userId !== c.uid))) ||
    [c.plan, c.pending, c.previous].some(
      (x) =>
        x &&
        (x.plan.userId !== c.uid ||
          (x !== c.previous && x.plan.reportId !== r.id)),
    ) ||
    (a.scenario &&
      (("account" in a.scenario &&
        a.scenario.account &&
        !r.accounts.some(
          (x) => x.id === (a.scenario as { account: string }).account,
        )) ||
        ("accounts" in a.scenario &&
          a.scenario.accounts.some(
            (id) => !r.accounts.some((x) => x.id === id),
          )))) ||
    (a.account && !r.accounts.some((x) => x.id === a.account)) ||
    (a.dispute && !c.ledger?.disputes.some((x) => x.id === a.dispute)) ||
    (a.obligation &&
      !c.ledger?.obligations.some((x) => x.id === a.obligation)) ||
    (a.action && !c.plan?.plan.actions.some((x) => x.id === a.action)) ||
    (a.goal && !c.plan?.plan.goals.some((x) => x.id === a.goal))
  )
    throw Error("Access denied");
}
export function practice(): Context {
  const input = decisionExample(0),
    r = input.report;
  Object.assign(r.accounts[0], {
    outstandingBalancePaise: 8500000,
    minimumDuePaise: 450000,
    overdueAmountPaise: 450000,
    overdueIncludedPaise: 450000,
    daysPastDue: 5,
  });
  Object.assign(r.scoreRecord!, {
    reportedScore: 652,
    availability: "reported",
    rangeMin: 300,
    rangeMax: 900,
  });
  input.profile.monthlyNetIncomePaise = 4950000;
  const now = input.asOf + "T06:00:00.000Z",
    d = decisionRequest.parse({ ...input, proposed: undefined }),
    uid = r.userId;
  const initial = draft(d, {
    id: crypto.randomUUID(),
    now,
    days: 90,
    budget: 1000000,
    strategy: "hybrid",
    terms: d.terms,
    goals: [{ type: "utilization", target: 30 }],
  });
  const plan = apply(
    initial,
    { kind: "plan", to: "active", approved: true },
    crypto.randomUUID(),
    now,
  );
  const ledger = reduce(
    guardian(r, now, true),
    {
      kind: "open",
      category: "status",
      account: r.accounts[0].id,
      claim: "Please confirm closure",
      explanation: "My practice closure record differs from this status",
      confirmed: true,
    },
    crypto.randomUUID(),
    now,
    r,
  );
  return {
    uid,
    d,
    now,
    demo: true,
    version: crypto.randomUUID(),
    ledger,
    plan,
  };
}
export function clock(c: Context) {
  return indianCalendarDate(c.now);
}
export const unit = z.enum(["INR", "%", "points", "months", "count"]);
export const metric = z
  .strictObject({
    label: z.string().max(170),
    value: z.number().finite().nullable(),
    unit,
    source: z.string().max(150),
    date: z.string().nullable(),
    verification: z.string().max(80),
  })
  .refine(
    (m) =>
      m.unit !== "INR" || m.value === null || Number.isSafeInteger(m.value),
  );
export const panel = z.strictObject({
  tool: z.string(),
  kind: z.enum([
    "metrics",
    "utilization",
    "comparison",
    "cash",
    "debt",
    "progress",
    "payments",
    "findings",
    "actions",
    "scenario",
    "checklist",
    "draft",
  ]),
  title: z.string().max(160),
  notes: z.array(z.string().max(2500)).max(32),
  metrics: z.array(metric).max(64),
  source: z.string(),
  asOf: z.string(),
  engine: z.string(),
  missing: z.array(z.string().max(250)).max(20),
});
export type Panel = z.output<typeof panel>;
export function fresh(c: Context) {
  return [
    c.d.report.id,
    c.d.report.reportDate ?? "unknown",
    c.d.profile.updatedAt,
    c.plan?.plan.id ?? "",
    c.plan?.revision ?? 0,
    c.ledger?.revision ?? 0,
    c.version,
  ].join("|");
}
