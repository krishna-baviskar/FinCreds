import { z } from "zod";
import { reviewAccounts, type CreditReport } from "../domain/credit";
import { compareReports } from "../engines/report-comparison";
import { date } from "../domain/rates";
import { title } from "./payments";
export const fields = {
  status: "accountStatus",
  balance: "outstandingBalancePaise",
  overdue: "overdueAmountPaise",
  ownership: "ownershipType",
  limit: "creditLimitPaise",
  opened: "openedAt",
  closed: "closedAt",
  unrecognized: "maskedAccountReference",
  duplicate: "maskedAccountReference",
  recurring: "accountStatus",
  history: "payment history",
  enquiry: "enquiry",
  other: "other",
} as const;
export type Category = keyof typeof fields;
export const categories = Object.keys(fields) as [Category, ...Category[]];
export const transitions = {
  draft: ["requires-information", "evidence-ready", "withdrawn"],
  "requires-information": ["evidence-ready", "withdrawn"],
  "evidence-ready": ["ready-to-submit", "requires-information", "withdrawn"],
  "ready-to-submit": ["submitted-by-user", "requires-information", "withdrawn"],
  "submitted-by-user": [
    "acknowledged",
    "under-review",
    "response-received",
    "withdrawn",
  ],
  acknowledged: ["under-review", "response-received", "withdrawn"],
  "under-review": ["response-received", "withdrawn"],
  "response-received": [
    "correction-reported",
    "rejected",
    "escalated",
    "under-review",
    "resolved",
  ],
  "correction-reported": ["resolved", "escalated", "under-review"],
  resolved: ["archived"],
  rejected: ["escalated", "archived"],
  escalated: ["response-received", "under-review", "withdrawn"],
  withdrawn: ["archived"],
  archived: [],
};
export type Status = keyof typeof transitions;
export const statuses = Object.keys(transitions) as [Status, ...Status[]];
export const templates = [
  "correction",
  "account status",
  "balance",
  "unrecognized account",
  "unrecognized enquiry",
  "payment history",
  "follow-up",
  "clarification",
  "escalation review",
] as const;
export const evidence = z.strictObject({
  description: title,
  type: title,
  day: date,
  reference: title,
  confirmed: z.literal(true),
});
export type CreditDispute = {
  id: string;
  userId: string;
  report: string;
  reportDate: string | null;
  bureau: string;
  lender: string | null;
  account: string;
  category: Category;
  field: string;
  reported: string;
  claim: string;
  explanation: string;
  confirmed: boolean;
  status: Status;
  verification: string;
  created: string;
  updated: string;
  evidence: z.output<typeof evidence>[];
  drafts: string[];
  observations: string[];
  timeline: { status: Status; day: string; note?: string }[];
  follow?: string;
  submitted?: string;
  reference?: string;
  channel?: string;
};
export function checklist(c: Category) {
  return [
    "Original report and reporting date",
    c === "status" || c === "closed"
      ? "Status or closure confirmation and date"
      : c === "enquiry"
        ? "Enquiry date and application history"
        : c === "balance" || c === "overdue" || c === "history"
          ? "Dated statement and relevant payment details"
          : c === "duplicate"
            ? "Both masked account entries"
            : "Relevant account correspondence or statement",
    "Check claimed value against original before use",
  ];
}
export function eligibility(x: CreditDispute) {
  if (!Object.hasOwn(fields, x.category)) return "unsupported";
  if (!x.reportDate || !x.explanation || !x.field) return "missing-information";
  if (!x.confirmed) return "requires-source-confirmation";
  return x.evidence.length ? "ready-for-review" : "evidence-recommended";
}
export function candidates(r: CreditReport, older?: CreditReport) {
  const notes = reviewAccounts(r.accounts).map((x) => "Check source · " + x);
  for (const a of r.accounts) {
    const name = a.maskedAccountReference ?? a.accountType;
    if (
      a.accountStatus === "closed" ||
      (a.closedAt && a.accountStatus === "active")
    )
      notes.push(name + " · confirm closure and possible reporting lag");
    if (a.overdueAmountPaise)
      notes.push(name + " · compare reported arrears with dated statement");
    if (!a.lastReportedAt) notes.push(name + " · missing reporting date");
    if (
      a.maskedAccountReference &&
      r.accounts.some(
        (x) =>
          x !== a &&
          x.lenderName === a.lenderName &&
          x.maskedAccountReference === a.maskedAccountReference,
      )
    )
      notes.push(name + " · possible duplicate, verify full source privately");
  }
  if (
    older &&
    older.bureau === r.bureau &&
    older.reportDate &&
    r.reportDate &&
    older.reportDate < r.reportDate
  )
    for (const pair of compareReports(older, r).pairs)
      if (pair.status[0] !== pair.status[1] || pair.overdue || pair.limit)
        notes.push(pair.reference + " · changed report values need review");
  return [...new Set(notes)];
}
export function reported(r: CreditReport, id: string, c: Category) {
  if (c === "enquiry") {
    const q = r.enquiries.find((x) => x.id === id);
    if (!q) throw Error("Unknown enquiry");
    return { value: String(q.enquiryDate), lender: q.lenderName };
  }
  const a = r.accounts.find((x) => x.id === id);
  if (!a) throw Error("Unknown account");
  const field = fields[c];
  const value =
    field === "other"
      ? a.maskedAccountReference
      : field === "payment history"
        ? r.paymentHistory
            .filter((x) => x.accountId === id)
            .slice(0, 12)
            .map((x) => x.reportingMonth + " " + x.paymentStatus)
            .join(", ")
        : a[field];
  return {
    value:
      String(value ?? "unknown") +
      (field.endsWith("Paise") && value != null ? " paise" : ""),
    lender: a.lenderName,
  };
}
export function letter(x: CreditDispute, kind: (typeof templates)[number]) {
  return [
    "Subject: Request for " + kind + " review",
    "Dear review team,",
    "Please review " +
      x.field +
      " in my " +
      x.bureau +
      " report dated " +
      (x.reportDate ?? "date unknown") +
      ".",
    "Reported value: " + x.reported,
    "My understanding: " + x.claim,
    "My explanation: " + x.explanation,
    ...x.evidence.map(
      (e) =>
        "Supporting reference: " +
        e.type +
        " " +
        e.reference +
        " dated " +
        e.day,
    ),
    ...(x.submitted
      ? [
          "Submission recorded by me on " +
            x.submitted +
            " (" +
            x.reference +
            ")",
        ]
      : []),
    "Please clarify the reported information and correct any confirmed inaccuracy. Thank you.",
  ].join("\n");
}
export function verifyChange(
  x: CreditDispute,
  old: CreditReport,
  next: CreditReport,
) {
  if (x.report !== old.id || x.userId !== next.userId)
    throw Error("Incompatible source");
  const pair = compareReports(old, next).pairs.find(
    (p) => p.from === x.account,
  );
  if (
    !pair ||
    ["other", "history", "unrecognized", "duplicate", "enquiry"].includes(
      x.category,
    )
  )
    return "Uncertain match or unsupported field. Check the source manually. Absence does not establish removal.";
  const value = reported(next, pair.to, x.category).value;
  if (value === "unknown" || x.reported === "unknown")
    return "Missing value. Review original sources.";
  return (
    (value === x.reported ? "Unchanged" : "Changed") +
    " · " +
    x.reported +
    " → " +
    value +
    " on " +
    next.reportDate +
    ". Confirm manually. Cause unknown."
  );
}
export const directory = [
  ["TransUnion CIBIL", "https://www.cibil.com/consumer-dispute-resolution"],
  [
    "Experian India",
    "https://consumer.experian.in/ECSINDIA-DCE/view/angular/index.html",
  ],
  [
    "Equifax India",
    "https://www.equifax.co.in/support/consumer-grievance-redressal",
  ],
  [
    "CRIF High Mark",
    "https://cir.crifhighmark.com/Inquiry/B2C/disputeMain.action",
  ],
  ["RBI complaint management · check applicability", "https://cms.rbi.org.in/"],
];
