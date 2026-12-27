import { z } from "zod";
import { date, rate } from "./rates";
import { money } from "./money";
export const bureaus = [
  "TransUnion CIBIL",
  "Experian India",
  "Equifax India",
  "CRIF High Mark",
] as const;
export const sources = [
  "synthetic-demo",
  "manual-entry",
  "uploaded-report",
  "authorized-bureau-api",
] as const;
export const statuses = [
  "active",
  "closed",
  "settled",
  "written-off",
  "suit-filed",
  "restructured",
  "unknown",
] as const;
export const accountTypes = [
  "credit-card",
  "personal-loan",
  "home-loan",
  "vehicle-loan",
  "education-loan",
  "business-loan",
  "consumer-durable-loan",
  "gold-loan",
  "overdraft",
  "other",
] as const;
const id = z.uuid();
const timestamp = z.iso
  .datetime({ offset: true })
  .refine((v) => Number.isFinite(Date.parse(v)));
const amount = money.nullable();
const label = z
  .string()
  .min(1)
  .max(100)
  .refine(
    (s) => s.trim().length > 0 && !/(?:\d[ -]*){8}|[A-Z]{5}\d{4}[A-Z]/i.test(s),
  );
const provenance = {
  source: z.enum(sources),
  verificationStatus: z.enum([
    "unverified",
    "user-confirmed",
    "source-verified",
    "requires-review",
  ]),
};
const child = { id, reportId: id, userId: id, ...provenance };
const scoreValue = z.int().min(1).max(10000);
export const scoreRecord = z
  .strictObject({
    ...child,
    bureau: z.enum(bureaus),
    reportDate: date,
    reportedScore: scoreValue.nullable(),
    rangeMin: z.int().min(0).nullable(),
    rangeMax: scoreValue.nullable(),
    availability: z.enum(["reported", "unavailable", "thin-file", "missing"]),
  })
  .refine((s) => {
    if ((s.reportedScore !== null) !== (s.availability === "reported"))
      return false;
    if (s.rangeMin === null || s.rangeMax === null)
      return s.reportedScore === null && s.rangeMin === s.rangeMax;
    return (
      s.rangeMin < s.rangeMax &&
      (s.reportedScore === null ||
        (s.reportedScore >= s.rangeMin && s.reportedScore <= s.rangeMax))
    );
  }, "Invalid reported score or range");
export const creditAccount = z.strictObject({
  ...child,
  lenderName: label.nullable(),
  maskedAccountReference: z
    .string()
    .regex(/^\*{4}\d{1,4}$/)
    .nullable(),
  accountType: z.enum(accountTypes),
  creditFacilityType: z.enum(["revolving", "installment", "unknown"]),
  ownershipType: z.enum([
    "individual",
    "joint",
    "guarantor",
    "authorized-user",
    "unknown",
  ]),
  accountStatus: z.enum(statuses),
  openedAt: date.nullable(),
  closedAt: date.nullable(),
  sanctionedAmountPaise: amount,
  creditLimitPaise: amount,
  outstandingBalancePaise: amount,
  overdueAmountPaise: amount,
  minimumDuePaise: amount,
  emiAmountPaise: amount,
  overdueIncludedPaise: amount,
  interestRate: rate.nullable(),
  interestRateType: z.enum(["fixed", "floating", "promotional", "unknown"]),
  remainingTenureMonths: z.int().min(0).max(1200).nullable(),
  nextDueDate: date.nullable(),
  daysPastDue: z.int().min(0).max(2147483647).nullable(),
  lastReportedAt: date.nullable(),
});
export const paymentHistoryRecord = z.strictObject({
  ...child,
  accountId: id,
  reportingMonth: z.string().regex(/^(19|[2-9]\d)\d{2}-(0[1-9]|1[012])$/),
  dueAmountPaise: amount,
  paidAmountPaise: amount,
  paymentDate: date.nullable(),
  daysPastDue: z.int().min(0).max(2147483647).nullable(),
  paymentStatus: z.enum([
    "paid-on-time",
    "paid-late",
    "partially-paid",
    "missed",
    "unknown",
    "not-reported",
  ]),
  rawStatusCode: z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,8}$/)
    .nullable(),
});
export const creditEnquiry = z
  .strictObject({
    ...child,
    lenderName: label.nullable(),
    enquiryDate: date.nullable(),
    enquiryPurpose: label.nullable(),
    enquiryType: z.enum(["hard", "soft", "unknown"]),
    classificationEvidence: z.enum(["source-provided", "none"]),
    requestedAmountPaise: amount,
  })
  .refine(
    (e) =>
      e.enquiryType === "unknown" ||
      e.classificationEvidence === "source-provided",
    "Unsubstantiated enquiry type",
  );
export type CreditAccount = z.infer<typeof creditAccount>;
export type ScoreRecord = z.infer<typeof scoreRecord>;
export type PaymentHistoryRecord = z.infer<typeof paymentHistoryRecord>;
export type CreditEnquiry = z.infer<typeof creditEnquiry>;
export const accountsSchema = z
  .array(creditAccount)
  .max(1000)
  .refine(
    (rows) =>
      new Set(rows.map((r) => r.id)).size === rows.length &&
      rows.every(
        (r) => r.userId === rows[0].userId && r.reportId === rows[0].reportId,
      ),
    "Duplicate account or mixed ownership",
  );
export const creditReport = z
  .strictObject({
    id,
    userId: id,
    bureau: z.enum(bureaus),
    ...provenance,
    reportDate: date.nullable(),
    importedAt: timestamp.nullable(),
    scoreRecord: scoreRecord.nullable(),
    accounts: accountsSchema,
    enquiries: z.array(creditEnquiry).max(5000),
    paymentHistory: z.array(paymentHistoryRecord).max(100000),
    schemaVersion: z.literal(1),
    createdAt: timestamp,
    updatedAt: timestamp,
    coverage: z.enum(["complete", "partial", "unknown"]),
  })
  .superRefine((r, c) => {
    const error = (message: string) => c.addIssue({ code: "custom", message });
    const accounts = new Set(r.accounts.map((a) => a.id)),
      ids = new Set([r.id]),
      months = new Set<string>();
    for (const row of [
      ...r.accounts,
      ...r.enquiries,
      ...r.paymentHistory,
      ...(r.scoreRecord ? [r.scoreRecord] : []),
    ]) {
      if (ids.has(row.id) || row.userId !== r.userId || row.reportId !== r.id)
        error("Invalid ownership or duplicate identifier");
      ids.add(row.id);
    }
    for (const p of r.paymentHistory) {
      const key = p.accountId + p.reportingMonth;
      if (!accounts.has(p.accountId) || months.has(key))
        error("Unknown account or duplicate payment period");
      months.add(key);
    }
    const s = r.scoreRecord;
    if (
      s &&
      (s.bureau !== r.bureau ||
        s.reportDate !== r.reportDate ||
        s.source !== r.source)
    )
      error("Score provenance mismatch");
    if (Date.parse(r.createdAt) > Date.parse(r.updatedAt))
      error("Invalid timestamp order");
  });
export type CreditReport = z.infer<typeof creditReport>;
export const expenseKeys = [
  "housingExpensesPaise",
  "transportationExpensesPaise",
  "insuranceExpensesPaise",
  "dependentExpensesPaise",
  "otherEssentialExpensesPaise",
] as const;
export const financialProfile = z.strictObject({
  id,
  userId: id,
  ...provenance,
  monthlyNetIncomePaise: amount,
  essentialExpensesPaise: amount,
  housingExpensesPaise: amount,
  transportationExpensesPaise: amount,
  insuranceExpensesPaise: amount,
  dependentExpensesPaise: amount,
  otherEssentialExpensesPaise: amount,
  discretionaryExpensesPaise: amount,
  emergencyReserveContributionPaise: amount,
  availableLiquidSavingsPaise: amount,
  incomeFrequency: z.enum([
    "weekly",
    "fortnightly",
    "monthly",
    "irregular",
    "unknown",
  ]),
  incomeStability: z.enum(["stable", "variable", "unknown"]),
  financialGoals: z.array(label).max(20),
  updatedAt: timestamp,
});
export type FinancialProfile = z.infer<typeof financialProfile>;
export function reviewAccounts(rows: CreditAccount[]) {
  const warnings: string[] = [],
    seen = new Set<string>();
  for (const a of rows) {
    const key = a.lenderName + "|" + a.maskedAccountReference;
    if (a.lenderName && a.maskedAccountReference && seen.has(key))
      warnings.push(a.id + ": possible duplicate");
    seen.add(key);
    if (
      (a.closedAt &&
        (a.accountStatus === "active" ||
          (a.openedAt && a.closedAt < a.openedAt))) ||
      (a.accountStatus === "closed" && a.outstandingBalancePaise) ||
      (a.accountType === "credit-card" &&
        a.creditFacilityType === "installment")
    )
      warnings.push(a.id + ": conflicting account data");
    if (
      a.overdueAmountPaise !== null &&
      a.outstandingBalancePaise !== null &&
      a.overdueAmountPaise > a.outstandingBalancePaise
    )
      warnings.push(a.id + ": overdue exceeds balance");
  }
  return warnings;
}
export function ownedFinancialData(
  userId: string,
  report: unknown,
  profile: unknown,
) {
  const owner = id.parse(userId),
    r = creditReport.parse(report),
    p = financialProfile.parse(profile);
  if (owner !== r.userId || owner !== p.userId)
    throw Error("Ownership mismatch");
  return { report: r, profile: p };
}
