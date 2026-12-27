import { indianCalendarDate } from "../domain/rates";
import {
  ownedFinancialData,
  creditReport,
  type FinancialProfile,
  type CreditReport,
} from "../domain/credit";
import { addMoney } from "../domain/money";
import { utilization } from "./credit-utilization";
import { creditHistory } from "./credit-history";
import { affordability } from "./affordability";
export function financialHealth(
  input: CreditReport,
  profile: FinancialProfile,
  asOf: string,
  prior: CreditReport[] = [],
) {
  const { report: r, profile: p } = ownedFinancialData(
    input.userId,
    input,
    profile,
  );
  if (indianCalendarDate(p.updatedAt) > asOf)
    throw RangeError("Profile after as-of date");
  const history = creditHistory(r, asOf);
  const earlier = prior.map((row) => creditReport.parse(row));
  if (
    earlier.some(
      (row) =>
        row.userId !== r.userId ||
        row.bureau !== r.bureau ||
        !row.reportDate ||
        !r.reportDate ||
        row.reportDate >= r.reportDate,
    )
  )
    throw Error("Expected earlier reports from the same user and bureau");
  if (new Set([r, ...earlier].map((row) => row.id)).size !== earlier.length + 1)
    throw Error("Duplicate report");
  const latest =
    [r, ...earlier]
      .flatMap((row) =>
        row.scoreRecord?.availability === "reported" ? [row.scoreRecord] : [],
      )
      .sort((a, b) => b.reportDate.localeCompare(a.reportDate))[0] ?? null;
  const use = utilization({ accounts: r.accounts, targetPercent: 30 });
  const cash = affordability(p, r.accounts);
  const missing = [...use.missing, ...cash.missing];
  const warnings = [...new Set([...cash.warnings, ...history.warnings])];
  if (r.paymentHistory.some((row) => row.reportingMonth > asOf.slice(0, 7)))
    warnings.push("Payment periods beyond snapshot");
  if (r.enquiries.some((e) => e.enquiryDate && e.enquiryDate > asOf))
    warnings.push("Enquiry beyond snapshot");
  if (
    r.paymentHistory.some(
      (row) =>
        row.paymentStatus === "paid-on-time" &&
        row.daysPastDue !== null &&
        row.daysPastDue > 0,
    )
  )
    warnings.push("Payment status conflicts with days past due");
  if (r.coverage !== "complete") missing.push("report coverage");
  if (!r.reportDate) missing.push("report date");
  if (!r.scoreRecord?.reportedScore) missing.push("current score");
  if (history.missingAges) missing.push("opening dates");
  if (
    history.unknownPeriods ||
    history.accountsWithoutHistory ||
    !history.knownPeriods
  )
    missing.push("payment history");
  if (history.undatedEnquiries) missing.push("enquiry dates");
  if (p.availableLiquidSavingsPaise === null) missing.push("liquid savings");
  if (p.monthlyNetIncomePaise === 0)
    missing.push("DTI undefined for zero income");
  for (const a of r.accounts) {
    if (
      (a.openedAt && a.openedAt > asOf) ||
      (a.lastReportedAt && a.lastReportedAt > asOf) ||
      (a.closedAt && a.closedAt > asOf)
    )
      throw RangeError("Account after as-of date");
    if (a.creditFacilityType === "revolving" && a.creditLimitPaise === null)
      missing.push(a.id + ": limit");
    if (a.accountStatus === "unknown" || a.creditFacilityType === "unknown")
      missing.push(a.id + ": classification");
  }
  if (
    [
      r,
      p,
      r.scoreRecord,
      ...r.accounts,
      ...r.paymentHistory,
      ...r.enquiries,
    ].some((row) => row?.verificationStatus === "requires-review")
  )
    warnings.push("Source requires review");
  const source = {
    bureau: r.bureau,
    source: r.source,
    reportId: r.id,
    reportDate: r.reportDate,
    verification: r.verificationStatus,
  };
  const combined = {
    ...source,
    profileId: p.id,
    profileSource: p.source,
    profileVerification: p.verificationStatus,
    profileUpdatedAt: p.updatedAt,
  };
  const assumptions = [
    "Single report snapshot. No cross-bureau blending. Known totals include all reported balances.",
    ...cash.assumptions,
    ...use.assumptions,
    "Calendar month ages. Only known punctuality outcomes count. Enquiries use 90 calendar days ending on the as-of date.",
  ];
  function metric<T>(
    value: T,
    unit: string,
    partial = false,
    dataSource: typeof source = source,
  ) {
    return {
      value,
      unit,
      dataSource,
      asOf,
      completeness:
        value === null
          ? "unavailable"
          : partial ||
              warnings.length ||
              r.coverage !== "complete" ||
              !r.reportDate
            ? "partial"
            : "complete",
      assumptions,
    };
  }
  function total(field: "outstandingBalancePaise" | "overdueAmountPaise") {
    const values = r.accounts.flatMap((a) =>
      a[field] === null ? [] : [a[field]],
    );
    const partial = values.length !== r.accounts.length;
    if (partial) missing.push(field);
    return metric(
      !values.length && (partial || r.coverage !== "complete")
        ? null
        : addMoney(...values),
      "paise",
      partial,
    );
  }
  const agePartial = history.missingAges > 0;
  const metrics = {
    latestScore: metric(
      latest,
      "reported score",
      !r.scoreRecord?.reportedScore,
      latest
        ? {
            bureau: latest.bureau,
            reportId: latest.reportId,
            reportDate: latest.reportDate,
            verification: latest.verificationStatus,
            source: latest.source,
          }
        : source,
    ),
    outstanding: total("outstandingBalancePaise"),
    overdue: total("overdueAmountPaise"),
    utilization: metric(
      use.combined?.utilizationPercent ?? null,
      "percent",
      !use.complete,
    ),
    mandatory: metric(
      r.coverage === "complete" ? cash.mandatoryPaise : null,
      "paise/month",
      false,
      combined,
    ),
    capacity: metric(
      r.coverage === "complete" && r.reportDate && !warnings.length
        ? cash.capacityPaise
        : null,
      "paise/month",
      false,
      combined,
    ),
    dti: metric(
      r.coverage === "complete" ? cash.dtiPercent : null,
      "percent",
      false,
      combined,
    ),
    punctuality: metric(
      history.punctualityPercent,
      "percent",
      !!(history.unknownPeriods || history.accountsWithoutHistory),
    ),
    enquiries: metric(
      history.recentEnquiries,
      "count",
      !!history.undatedEnquiries,
    ),
    oldest: metric(history.oldestMonths, "months", agePartial),
    newest: metric(history.newestMonths, "months", agePartial),
    averageAge: metric(history.averageMonths, "months", agePartial),
  };
  return {
    metrics,
    missing: [...new Set(missing)],
    warnings,
    assumptions,
    completeness: warnings.length
      ? "requires-review"
      : missing.length
        ? "partial"
        : "complete",
  };
}
