import { z } from "zod";
import { creditReport, financialProfile } from "./credit";
import { money } from "./money";
import { date, rate, loanSchema, indianCalendarDate } from "./rates";
export const version = "3.0.0";
export const strategies = [
  "avalanche",
  "snowball",
  "utilization-first",
  "hybrid",
] as const;
export const modes = [
  "TOTAL_PAYMENT_BUDGET",
  "ADDITIONAL_PAYMENT_BUDGET",
] as const;
export const goals = [
  "balanced",
  "interest",
  "utilization",
  "smallest",
] as const;
const amount = money.max(1_000_000_000_000);
const pct = z.number().min(0).max(100);
export const terms = z.strictObject({
  prepayment: z.enum(["allowed", "restricted", "unknown"]),
  scheduledPaise: amount.default(0),
  monthlyFeePaise: amount.nullable().default(null),
  minimumPercent: pct.nullable().default(null),
  promoMonths: z.int().min(0).max(1200).optional(),
  postPromoRate: rate.optional(),
});
export const settings = z.strictObject({
  asOf: date,
  budgetPaise: amount,
  budgetMode: z.enum(modes),
  strategy: z.enum(strategies),
  horizon: z.int().min(1).max(36),
  targetPercent: pct,
  preference: z.enum(goals),
  interestBasis: z.literal("nominal-monthly"),
  reserveFloorPaise: amount.default(0),
  terms: z.record(z.uuid(), terms),
  thresholds: z
    .tuple([pct, pct, pct])
    .refine(([a, b, c]) => a < b && b < c)
    .default([30, 50, 75]),
  dueDays: z.int().min(1).max(60).default(14),
  burdenPercent: pct.default(50),
  borrowingForPayments: z.boolean().nullable().default(null),
  incomeShock: pct.default(10),
  expenseShock: pct.default(10),
  unexpectedPaise: amount.default(0),
  rateShock: z.number().min(0).max(20).default(2),
  proposed: loanSchema
    .extend({
      principalPaise: amount.positive(),
      nominalAnnualPercent: rate.max(100),
      months: z.int().min(1).max(600),
    })
    .optional(),
});
export const decisionRequest = settings
  .extend({ report: creditReport, profile: financialProfile })
  .superRefine((v, c) => {
    const bad = (message: string) => c.addIssue({ code: "custom", message });
    const { report: r, profile: p } = v;
    if (p.userId !== r.userId) bad("Ownership mismatch");
    if (
      r.accounts.length > 100 ||
      r.paymentHistory.length > 5000 ||
      r.enquiries.length > 1000
    )
      bad("Portfolio too large");
    if (
      (r.reportDate && r.reportDate > v.asOf) ||
      indianCalendarDate(p.updatedAt) > v.asOf
    )
      bad("Snapshot after evaluation date");
    if (Object.keys(v.terms).some((id) => !r.accounts.some((a) => a.id === id)))
      bad("Account outside report");
    for (const row of [p, ...r.accounts])
      for (const [key, n] of Object.entries(row))
        if (key.endsWith("Paise") && typeof n === "number" && n > 1e12)
          bad("Amount exceeds planning limit");
  });
export type RequestInput = z.input<typeof decisionRequest>;
export type Decision = z.output<typeof decisionRequest>;
export type Strategy = (typeof strategies)[number];
export type Settings = z.input<typeof settings>;
export type Terms = z.output<typeof terms>;
export const operations = [
  "diagnosis",
  "optimize",
  "compare",
  "stress",
  "readiness",
] as const;
export type Operation = (typeof operations)[number];
export const apiRequest = z.strictObject({
  reportId: z.uuid(),
  settings,
  persist: z.boolean().default(false),
});
