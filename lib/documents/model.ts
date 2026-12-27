import { z } from "zod";
import { accountTypes, bureaus, statuses } from "../domain/credit";
export const keys = {
  report: [
    "bureau",
    "reportDate",
    "reportedScore",
    "rangeMin",
    "rangeMax",
    "accounts",
    "enquiries",
    "totalPaise",
  ],
  account: [
    "lenderName",
    "maskedAccountReference",
    "accountType",
    "creditFacilityType",
    "ownershipType",
    "accountStatus",
    "openedAt",
    "closedAt",
    "sanctionedAmountPaise",
    "creditLimitPaise",
    "outstandingBalancePaise",
    "overdueAmountPaise",
    "overdueIncludedPaise",
    "minimumDuePaise",
    "emiAmountPaise",
    "interestRate",
    "interestRateType",
    "remainingTenureMonths",
    "nextDueDate",
    "daysPastDue",
    "lastReportedAt",
  ],
  payment: [
    "account",
    "reportingMonth",
    "rawStatusCode",
    "paymentStatus",
    "daysPastDue",
    "dueAmountPaise",
    "paidAmountPaise",
    "paymentDate",
  ],
  enquiry: [
    "lenderName",
    "enquiryDate",
    "enquiryPurpose",
    "requestedAmountPaise",
    "enquiryType",
  ],
  profile: [
    "monthlyNetIncomePaise",
    "essentialExpensesPaise",
    "discretionaryExpensesPaise",
    "emergencyReserveContributionPaise",
    "availableLiquidSavingsPaise",
  ],
};
export type Section = keyof typeof keys;
export const options: Record<string, readonly string[]> = {
  bureau: bureaus,
  accountType: accountTypes,
  creditFacilityType: ["revolving", "installment", "unknown"],
  ownershipType: [
    "individual",
    "joint",
    "guarantor",
    "authorized-user",
    "unknown",
  ],
  accountStatus: statuses,
  interestRateType: ["fixed", "floating", "promotional", "unknown"],
  paymentStatus: [
    "paid-on-time",
    "paid-late",
    "partially-paid",
    "missed",
    "unknown",
    "not-reported",
  ],
  enquiryType: ["hard", "soft", "unknown"],
};
export const row = z
  .strictObject({
    section: z.enum(["report", "account", "payment", "enquiry", "profile"]),
    id: z.string().regex(/^[A-Z0-9-]{1,40}$/),
    values: z.record(z.string().max(40), z.string().max(100)),
  })
  .refine((r) =>
    Object.keys(r.values).every((k) => keys[r.section].includes(k)),
  );
export type Row = z.output<typeof row>;
export const rows = z
  .array(row)
  .min(1)
  .max(160)
  .refine(
    (rs) =>
      new Set(rs.map((r) => r.id)).size === rs.length &&
      rs.filter((r) => r.section === "report").length === 1 &&
      rs.filter((r) => r.section === "profile").length <= 1 &&
      rs.filter((r) => r.section === "account").length <= 100,
  );
export function blank(section: Section, id: string): Row {
  return { section, id, values: {} };
}
export type ExtractedField = {
  id: string;
  raw: string | null;
  normalized: string | number | null;
  page: number | null;
  section: Section;
  method: "pdf-text" | "manual";
  version: string;
  confidence: "high" | "medium" | "low" | "unknown";
  validation: "missing" | "invalid" | "valid" | "review";
  corrected: boolean;
  source: string;
};
export const consentVersion = "FC-IMPORT-1";
export const purpose = "Review and analyze personal credit records";
export const limits = {
  bytes: 2097152,
  pages: 32,
  text: 64000,
  timeout: 8000,
  workers: 2,
  attempts: 3,
  ttl: 15 * 60000,
};
const transitions = {
  pending: ["validating", "cancelled"],
  validating: ["processing", "failed", "cancelled"],
  processing: ["password-required", "extracted", "failed", "cancelled"],
  "password-required": ["validating", "failed", "cancelled"],
  extracted: ["requires-review", "cancelled"],
  "requires-review": ["confirmed", "cancelled"],
  confirmed: ["imported", "failed"],
  imported: [],
  failed: ["validating", "cancelled"],
  expired: [],
  cancelled: [],
};
export type Status = keyof typeof transitions;
export function advance(from: Status, to: Status) {
  if (to === "expired" && !["cancelled", "imported", "expired"].includes(from))
    return to;
  if (!(transitions[from] as string[]).includes(to))
    throw Error("Invalid transition");
  return to;
}
export type CreditReportImport = {
  id: string;
  userId: string;
  source: "manual-entry" | "uploaded-report" | "synthetic-demo";
  displayName: string | null;
  storage: null;
  fingerprint: string | null;
  mime: string | null;
  size: number;
  status: Status;
  bureau: string | null;
  format: string | null;
  parser: string;
  method: "pdf-text" | "manual";
  result: string | null;
  review: "pending" | "confirmed";
  consent: {
    version: string;
    time: string;
    purpose: string;
    userId: string;
    retention: "discard";
  };
  created: string;
  updated: string;
  expires: string;
  error: string | null;
};
