import { z } from "zod";
import { strategies, terms } from "../../domain/decisions";
import { date } from "../../domain/rates";
export const amount = z.int().min(0).max(1e12);
export const objective = z
  .strictObject({
    type: z.enum([
      "utilization",
      "overdue",
      "payoff",
      "debt",
      "interest",
      "cash",
      "reserve",
      "punctuality",
    ]),
    target: amount,
    account: z.uuid().optional(),
    deadline: date.optional(),
  })
  .refine((x) =>
    x.type === "utilization"
      ? x.target <= 100
      : x.type === "payoff"
        ? !!x.account && x.target === 0
        : x.type === "overdue"
          ? x.target === 0
          : x.type === "punctuality"
            ? x.target > 0 && x.target <= 12
            : true,
  );
export type Objective = z.output<typeof objective>;
export const options = z.strictObject({
  days: z.int().min(1).max(365),
  budget: amount,
  strategy: z.enum(strategies),
  goals: z.array(objective).min(1).max(4),
  terms: z.record(z.uuid(), terms),
  incomeDate: date.optional(),
  threshold: amount.default(100000),
  reason: z
    .enum([
      "initial",
      "new information",
      "budget change",
      "goal change",
      "strategy change",
      "reuse",
    ])
    .default("initial"),
});
export const generation = options.extend({
  id: z.uuid(),
  now: z.iso.datetime(),
  parent: z.uuid().nullable().default(null),
  version: z.int().min(1).max(9999).default(1),
});
export const planStates = [
  "draft",
  "active",
  "paused",
  "completed",
  "superseded",
  "archived",
  "cancelled",
] as const;
export type PlanStatus = (typeof planStates)[number];
export const actionStates = [
  "pending",
  "scheduled",
  "in-progress",
  "blocked",
  "completed",
  "skipped",
  "cancelled",
  "superseded",
] as const;
export type ActionStatus = (typeof actionStates)[number];
export type Verification =
  | "not-required"
  | "unverified"
  | "user-confirmed"
  | "evidence-submitted"
  | "evidence-matched"
  | "requires-review";
export type Category =
  | "resolve-overdue-payment"
  | "make-required-payment"
  | "reduce-revolving-balance"
  | "make-additional-repayment"
  | "verify-credit-report-information"
  | "review-unfamiliar-enquiry"
  | "confirm-account-status"
  | "update-financial-profile"
  | "review-interest-rate"
  | "review-loan-terms"
  | "contact-lender"
  | "build-emergency-reserve"
  | "review-financial-goal"
  | "obtain-updated-credit-report"
  | "financial-education";
export type ImprovementAction = {
  id: string;
  planId: string;
  userId: string;
  category: Category;
  account: string | null;
  period: number;
  stage: string;
  priority: number;
  severity: string;
  title: string;
  description: string;
  scheduled: string;
  due: string | null;
  amount: number;
  bucket: "mandatory" | "extra" | "reserve" | "review";
  effect: string;
  dependencies: string[];
  findings: string[];
  recommendations: string[];
  evidence: string[];
  criteria: string;
  method: string;
  verification: Verification;
  status: ActionStatus;
  notes: string;
  created: string;
  updated: string;
  completed: string | null;
  paid: number;
};
export const shortText = z
  .string()
  .trim()
  .max(180)
  .regex(/^[\p{L}\p{N} .,'()_-]*$/u)
  .refine((x) => !/(?:\d[ -]*){6}|[a-z]{5}\d{4}[a-z]/i.test(x));
const ref = z.string().min(1).max(128);
export const command = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("plan"),
    to: z.enum(["active", "paused", "completed", "cancelled", "archived"]),
    approved: z.literal(true),
  }),
  z.strictObject({
    kind: z.literal("action"),
    action: ref,
    to: z.enum([
      "pending",
      "scheduled",
      "in-progress",
      "blocked",
      "completed",
      "skipped",
      "cancelled",
    ]),
    day: date,
    amount: amount.default(0),
    method: z.enum(["manual", "statement review", "other"]).default("manual"),
    note: shortText.default(""),
    evidence: shortText.optional(),
  }),
  z.strictObject({ kind: z.literal("goal"), goal: ref, paused: z.boolean() }),
  z.strictObject({ kind: z.literal("observe"), reportId: z.uuid() }),
  z.strictObject({
    kind: z.literal("balance"),
    account: z.uuid(),
    balance: amount,
    day: date,
  }),
]);
export type Command = z.input<typeof command>;
export const dayPlus = (start: string, n: number) =>
  new Date(Date.parse(start) + n * 86400000).toISOString().slice(0, 10);
export const periodKey = (s: string) => s.slice(0, 7);
