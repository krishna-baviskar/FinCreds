import { decisionRequest, version } from "../../domain/decisions";
import type {
  CreditAccount,
  CreditReport,
  FinancialProfile,
  PaymentHistoryRecord,
} from "../../domain/credit";
import { creditHistory } from "../credit-history";
import { utilization } from "../credit-utilization";
import { protectedCash, stressTest } from "../financial-stress/stress-detector";
import { required } from "../optimization/allocation";
type Category =
  | "overdue-payment"
  | "missed-payment"
  | "late-payment"
  | "high-utilization"
  | "over-limit-credit"
  | "recent-enquiries"
  | "credit-history"
  | "account-status"
  | "affordability"
  | "financial-stress"
  | "potential-report-error"
  | "missing-information";
type Source =
  CreditAccount | CreditReport | FinancialProfile | PaymentHistoryRecord;
type Severity = "critical" | "high" | "medium" | "low" | "informational";
type Evidence = {
  reportId: string;
  accountId: string | null;
  field: string;
  value: string | number | boolean | null;
  unit: string;
  observedAt: string | null;
  sourceType: Source["source"];
  verificationStatus: Source["verificationStatus"];
  method: string;
  assumptions: string[];
  sourceId: string;
};
export interface CreditFinding {
  id: string;
  userId: string;
  reportId: string;
  accountId: string | null;
  category: Category;
  severity: Severity;
  priority: number;
  priorityReason: string;
  title: string;
  description: string;
  evidence: Evidence[];
  recommendedActions: string[];
  sourceReferences: string[];
  dataCompleteness: "complete" | "partial";
  ruleId: string;
  ruleVersion: string;
  evaluatedAt: string;
  status: "open" | "acknowledged" | "resolved" | "requires-review";
}
export function diagnose(input: unknown) {
  const d = decisionRequest.parse(input),
    r = d.report,
    p = d.profile;
  const history = creditHistory(r, d.asOf),
    cash = protectedCash(d),
    stress = stressTest(d);
  const usage = utilization({
    accounts: r.accounts,
    targetPercent: d.targetPercent,
  });
  const findings: CreditFinding[] = [];
  function evidence(
    row: Source,
    field: string,
    value: Evidence["value"],
    unit = "state",
    method = "Reported field",
    assumptions: string[] = [],
  ): Evidence {
    return {
      reportId: r.id,
      sourceId: row.id,
      accountId:
        "accountType" in row
          ? row.id
          : "accountId" in row
            ? row.accountId
            : null,
      field,
      value,
      unit,
      observedAt:
        "reportingMonth" in row
          ? row.reportingMonth
          : "incomeFrequency" in row
            ? row.updatedAt
            : "lastReportedAt" in row
              ? (row.lastReportedAt ?? r.reportDate)
              : r.reportDate,
      sourceType: row.source,
      verificationStatus: row.verificationStatus,
      method,
      assumptions,
    };
  }
  function add(
    ruleId: string,
    category: Category,
    title: string,
    action: string,
    priority: number,
    proof: Evidence[],
    a?: CreditAccount,
    detail?: string,
  ) {
    const review =
      category === "missing-information" ||
      category === "potential-report-error";
    const reasons = [
      "",
      "Protect essential spending and mandatory payments first.",
      "An outstanding or near-term obligation needs attention.",
      "Review measurable borrowing costs or utilisation after required payments.",
      "Verify records or review longer-term exposure.",
      "Informational context only.",
    ];
    if (cash.shortfall && priority === 3) priority = 4;
    if (a?.nextDueDate && priority === 2 && a.nextDueDate <= d.asOf)
      priority = 1;
    const severity: Severity =
      priority === 1
        ? "critical"
        : priority === 2
          ? "high"
          : priority === 3
            ? "medium"
            : priority === 4
              ? "low"
              : "informational";
    findings.push({
      id: [r.id, ruleId, a?.id ?? "report"].join(":"),
      userId: r.userId,
      reportId: r.id,
      accountId: a?.id ?? null,
      category,
      severity,
      priority,
      priorityReason:
        reasons[priority] +
        (cash.shortfall ? " Additional payments are paused." : ""),
      title,
      description: detail ?? title,
      evidence: proof,
      recommendedActions: [action],
      sourceReferences: [...new Set([r.id, ...proof.map((e) => e.sourceId)])],
      dataCompleteness:
        review ||
        r.coverage !== "complete" ||
        proof.some((e) => e.value === null || !e.observedAt)
          ? "partial"
          : "complete",
      ruleId,
      ruleVersion: version,
      evaluatedAt: d.asOf,
      status: review ? "requires-review" : "open",
    });
  }
  const profileEvidence = [
    evidence(p, "monthlyNetIncomePaise", cash.incomePaise, "paise/month"),
    evidence(
      p,
      "essentialExpensesPaise",
      cash.essentialPaise,
      "paise/month",
      "Aggregate or itemized total",
    ),
    evidence(
      p,
      "mandatoryPaise",
      cash.mandatoryPaise,
      "paise/month",
      "Reported obligations net of overlaps",
      cash.assumptions,
    ),
    evidence(
      p,
      "cashFlowPaise",
      cash.cashFlowPaise,
      "paise/month",
      "Income minus all allocations",
      cash.assumptions,
    ),
  ];
  if (cash.shortfall)
    add(
      "FLOW",
      "financial-stress",
      "Monthly cash-flow deficit",
      "Pause extras and discuss any payment gap with the lender.",
      1,
      profileEvidence,
    );
  else if (cash.capacityPaise === 0)
    add(
      "NO_ROOM",
      "affordability",
      "No extra repayment capacity",
      "Keep funds for essential spending and dues.",
      1,
      profileEvidence,
    );
  if (stress[0].requiredShortfallPaise)
    add(
      "UNFUNDED",
      "financial-stress",
      "Mandatory payments exceed funds after essentials",
      "Review dates and contact lenders before due dates.",
      1,
      profileEvidence,
    );
  if (stress[0].highBurden)
    add(
      "BURDEN",
      "affordability",
      "Mandatory debt exceeds the planning threshold",
      "Check payment commitments against income.",
      cash.shortfall ? 1 : 3,
      [
        ...profileEvidence,
        evidence(
          p,
          "dti",
          cash.dtiPercent,
          "percent",
          "Mandatory divided by net income",
          ["Threshold " + d.burdenPercent + "%"],
        ),
      ],
    );
  if (d.borrowingForPayments)
    add(
      "BORROWING",
      "financial-stress",
      "Borrowing to cover dues reported",
      "Review recurring shortfalls with lenders.",
      1,
      [
        {
          ...evidence(
            p,
            "borrowingForPayments",
            true,
            "flag",
            "User declaration",
          ),
          sourceType: "manual-entry",
          verificationStatus: "user-confirmed",
          observedAt: d.asOf,
        },
      ],
    );
  if (!cash.shortfall && stress[1].deficitPaise)
    add(
      "SHOCK",
      "financial-stress",
      "Income reduction would create a deficit",
      "Review the safety margin.",
      4,
      [
        ...profileEvidence,
        evidence(
          p,
          "scenarioDeficit",
          stress[1].deficitPaise,
          "paise",
          "Income stress",
          ["Income reduced by " + d.incomeShock + "%"],
        ),
      ],
    );
  if (cash.missing.length || !r.reportDate || r.coverage !== "complete")
    add(
      "INPUTS",
      "missing-information",
      "Incomplete financial inputs",
      "Confirm income, spending, reserve and required payments.",
      4,
      [
        ...profileEvidence,
        evidence(p, "reserve", cash.reservePaise, "paise"),
        evidence(r, "coverage", r.coverage),
      ],
      undefined,
      [
        ...cash.missing.filter((m) => !m.includes(":")),
        r.coverage + " report",
      ].join(", "),
    );
  if (cash.warnings.length)
    add(
      "CONFLICT",
      "potential-report-error",
      "Financial data needs review",
      "Check source statements and expense totals.",
      4,
      [
        evidence(
          p,
          "conflicts",
          cash.warnings.length,
          "count",
          "Consistency checks",
        ),
      ],
    );
  function ratio(value: number | null, a?: CreditAccount) {
    if (value === null || value <= d.thresholds[0]) return;
    const band =
      value > 100
        ? "Over limit"
        : value > d.thresholds[2]
          ? "High"
          : value > d.thresholds[1]
            ? "Elevated"
            : "Review";
    const proof = [
      evidence(
        a ?? r,
        "utilization",
        value,
        "percent",
        "Sum of paired balances divided by corresponding limits",
        ["Planning thresholds " + d.thresholds.join(", ") + " percent"],
      ),
    ];
    if (a)
      proof.push(
        evidence(
          a,
          "outstandingBalancePaise",
          a.outstandingBalancePaise,
          "paise",
        ),
        evidence(a, "creditLimitPaise", a.creditLimitPaise, "paise"),
      );
    add(
      a ? "CARD_USE" : "TOTAL_USE",
      value > 100 ? "over-limit-credit" : "high-utilization",
      band + " · " + (a ? "individual" : "combined") + " revolving utilisation",
      "Review available credit and compare affordable options.",
      value > d.thresholds[1] || d.preference === "utilization" ? 3 : 4,
      proof,
      a,
      "Planning band only. No bureau score impact is inferred.",
    );
  }
  if (usage.complete && r.coverage === "complete")
    ratio(usage.combined?.utilizationPercent ?? null);
  for (const a of r.accounts) {
    const field = (key: keyof CreditAccount, unit = "state") =>
      evidence(a, key, a[key], unit);
    if (a.overdueAmountPaise)
      add(
        "ARREARS",
        "overdue-payment",
        "Current overdue amount",
        "Confirm the arrears and overlap with this month’s payment.",
        2,
        [
          field("overdueAmountPaise", "paise"),
          field("overdueIncludedPaise", "paise"),
          field("nextDueDate"),
        ],
        a,
        "Resolving current dues does not erase historical records.",
      );
    const due = required(a);
    if (
      due !== null &&
      due > 0 &&
      a.nextDueDate &&
      a.nextDueDate >= d.asOf &&
      Date.parse(a.nextDueDate) - Date.parse(d.asOf) <= d.dueDays * 86400000
    )
      add(
        "DUE",
        "affordability",
        "Upcoming payment",
        "Check funds and the due date before making extras.",
        2,
        [
          field("nextDueDate", "date"),
          evidence(a, "required", due, "paise", "Due plus uncovered arrears"),
        ],
        a,
      );
    const payments = r.paymentHistory.filter(
      (x) =>
        x.accountId === a.id &&
        x.reportingMonth <= d.asOf.slice(0, 7) &&
        (!x.paymentDate || x.paymentDate <= d.asOf),
    );
    const delays = payments.filter(
      (x) => x.paymentStatus === "missed" || x.paymentStatus === "paid-late",
    );
    for (const status of ["missed", "paid-late", "repeated"]) {
      const records = delays.filter(
        (x) => status === "repeated" || x.paymentStatus === status,
      );
      if (records.length < (status === "repeated" ? 2 : 1)) continue;
      add(
        "HISTORY_" + status,
        status === "missed" ? "missed-payment" : "late-payment",
        status === "repeated"
          ? "Repeated payment delays"
          : "Historical payment · " + status,
        "Compare the reported periods with receipts. Accurate history may remain.",
        4,
        records.map((x) => evidence(x, "paymentStatus", x.paymentStatus)),
        a,
      );
    }
    const incomplete: (keyof CreditAccount)[] = [
      "openedAt",
      "maskedAccountReference",
      "outstandingBalancePaise",
      "overdueAmountPaise",
    ];
    if (a.accountStatus === "active")
      incomplete.push(
        "interestRate",
        ...(a.creditFacilityType === "revolving"
          ? (["creditLimitPaise", "minimumDuePaise"] as const)
          : (["emiAmountPaise"] as const)),
      );
    const gaps = incomplete.filter(
      (k) => a[k] === null || (k === "creditLimitPaise" && a[k] === 0),
    );
    if (gaps.length)
      add(
        "FIELDS",
        "missing-information",
        "Incomplete account fields",
        "Confirm " + gaps.join(", ") + " from a statement.",
        4,
        gaps.map((k) => field(k)),
        a,
      );
    if (!["active", "closed"].includes(a.accountStatus))
      add(
        "STATUS",
        "account-status",
        "Reported status · " + a.accountStatus,
        "Confirm what this status means with the reporting lender.",
        4,
        [field("accountStatus")],
        a,
      );
    if (a.ownershipType !== "individual")
      add(
        "OWNER",
        "potential-report-error",
        "Confirm account responsibility",
        "Check whether the listed ownership and liability are expected.",
        4,
        [field("ownershipType")],
        a,
      );
    const duplicates = r.accounts.filter(
      (b) =>
        b.id !== a.id &&
        a.lenderName &&
        a.maskedAccountReference &&
        b.lenderName === a.lenderName &&
        b.maskedAccountReference === a.maskedAccountReference,
    );
    if (duplicates.length)
      add(
        "SIMILAR",
        "potential-report-error",
        "Similar account references",
        "Check whether these entries represent distinct accounts.",
        4,
        [a, ...duplicates].map((row) =>
          evidence(
            row,
            "matchingReference",
            true,
            "flag",
            "Same lender and masked suffix",
          ),
        ),
        a,
      );
    if (
      (a.openedAt && a.openedAt > d.asOf) ||
      (a.closedAt &&
        (a.closedAt > d.asOf ||
          a.accountStatus === "active" ||
          (a.openedAt && a.closedAt < a.openedAt))) ||
      (a.accountStatus === "closed" && a.outstandingBalancePaise) ||
      cash.warnings.some((w) => w.startsWith(a.id) && !w.includes("duplicate"))
    )
      add(
        "REVIEW",
        "potential-report-error",
        "Conflicting account values",
        "Check dates, balances and status against the report.",
        4,
        [
          field("openedAt"),
          field("closedAt"),
          field("accountStatus"),
          field("outstandingBalancePaise", "paise"),
          field("overdueAmountPaise", "paise"),
        ],
        a,
      );
    if (
      a.openedAt &&
      a.openedAt <= d.asOf &&
      Date.parse(d.asOf) - Date.parse(a.openedAt) < 90 * 86400000
    )
      add(
        "NEW",
        "credit-history",
        "Recently opened account",
        "Confirm the opening date and first due date.",
        5,
        [field("openedAt", "date")],
        a,
      );
    if (
      a.accountStatus === "active" &&
      a.outstandingBalancePaise &&
      a.interestRate !== null &&
      a.interestRate > 0
    )
      add(
        "COST",
        "affordability",
        "Interest-bearing balance",
        "Compare known costs only after required payments.",
        d.preference === "interest" ? 3 : 4,
        [
          field("interestRate", "annual percent"),
          field("outstandingBalancePaise", "paise"),
        ],
        a,
      );
    ratio(
      usage.individual.find((i) => i.id === a.id)?.utilizationPercent ?? null,
      a,
    );
  }
  if (!r.scoreRecord?.reportedScore)
    add(
      "SCORE_MISSING",
      "missing-information",
      "Reported score unavailable",
      "Check source coverage. No score is estimated.",
      5,
      [evidence(r, "scoreAvailability", r.scoreRecord?.availability ?? null)],
    );
  if (history.unknownPeriods || history.accountsWithoutHistory)
    add(
      "GAPS",
      "missing-information",
      "Unknown payment periods",
      "Verify missing periods without assuming missed payments.",
      4,
      [
        evidence(
          r,
          "unknownPeriods",
          history.unknownPeriods,
          "months",
          "Reported unknowns and internal gaps",
        ),
        evidence(
          r,
          "withoutHistory",
          history.accountsWithoutHistory,
          "accounts",
          "No reported rows",
        ),
      ],
    );
  if (history.oldestMonths === null || history.oldestMonths < 12)
    add(
      "THIN",
      "credit-history",
      "Limited reported history",
      "Review available records. No new borrowing is required.",
      5,
      [
        evidence(
          r,
          "oldestMonths",
          history.oldestMonths,
          "months",
          "Calendar month difference",
        ),
      ],
    );
  if (history.recentEnquiries)
    add(
      "ENQUIRIES",
      "recent-enquiries",
      "Recent reported enquiries",
      "Verify unfamiliar entries. Unknown type does not imply harm.",
      5,
      Object.entries(history.enquiryTypes).map(([type, n]) =>
        evidence(r, type, n, "count", "90-day observation window"),
      ),
    );
  const byId = new Map(r.accounts.map((a) => [a.id, a]));
  const order = (f: CreditFinding) => byId.get(f.accountId ?? "");
  findings.sort(
    (a, b) =>
      a.priority - b.priority ||
      (a.priority <= 2
        ? (order(a)?.nextDueDate ?? "").localeCompare(
            order(b)?.nextDueDate ?? "",
          )
        : 0) ||
      (d.preference === "interest"
        ? (order(b)?.interestRate ?? -1) - (order(a)?.interestRate ?? -1)
        : 0) ||
      a.id.localeCompare(b.id),
  );
  return { findings, history, cash, usage, stress };
}
