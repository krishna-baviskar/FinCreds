import { compareReports } from "../lib/engines/report-comparison";
import { financialHealth } from "../lib/engines/financial-health";
import { affordability } from "../lib/engines/affordability";
import type { CreditReport, FinancialProfile } from "../lib/domain/credit";
import { formatINR } from "../lib/domain/money";

export function summarize(
  report: CreditReport,
  profile: FinancialProfile,
  asOf: string,
  prior?: CreditReport,
) {
  const health = financialHealth(report, profile, asOf);
  const { metrics: m, warnings } = health;
  const cash = affordability(profile, report.accounts);
  const flow = m.capacity.value == null ? null : cash.cashFlowPaise;
  const money = (value: number | null) =>
    value === null ? "Unavailable" : formatINR(value);
  const attention = warnings.length
    ? "check"
    : (m.overdue.value ?? 0) > 0
      ? "overdue"
      : flow === null
        ? "incomplete"
        : flow < 0
          ? "shortfall"
          : "compare";
  let comparison: { date: string; values: string[]; lower: boolean } | null =
    null;
  let progress: string | null = null;
  if (
    prior?.reportDate &&
    report.reportDate &&
    prior.reportDate < report.reportDate &&
    prior.userId === report.userId &&
    prior.bureau === report.bureau &&
    prior.coverage === "complete" &&
    report.coverage === "complete" &&
    !warnings.length
  ) {
    const earlier = financialHealth(prior, profile, asOf);
    if (!earlier.warnings.length) {
      const old = earlier.metrics;
      comparison = {
        date: prior.reportDate,
        lower:
          old.outstanding.value != null &&
          m.outstanding.value != null &&
          old.outstanding.value > m.outstanding.value,
        values: [
          money(old.outstanding.value),
          money(old.overdue.value),
          old.utilization.value == null
            ? "Unavailable"
            : old.utilization.value.toLocaleString("en-IN", {
                maximumFractionDigits: 1,
              }) + "%",
        ],
      };
    }
    const change = compareReports(prior, report);
    if (change.utilization !== null && !change.warnings.length) {
      const difference = Number(change.utilization.toFixed(2));
      progress =
        difference === 0
          ? "Credit use is unchanged since " + prior.reportDate + "."
          : "Credit use is " +
            Math.abs(difference) +
            " percentage points " +
            (difference > 0 ? "higher" : "lower") +
            " than on " +
            prior.reportDate +
            ".";
    }
  }
  return {
    comparison,
    reportKey: report.id,
    asOf,
    score: report.scoreRecord?.reportedScore ?? null,
    low: report.scoreRecord?.rangeMin ?? null,
    high: report.scoreRecord?.rangeMax ?? null,
    previous:
      prior?.userId === report.userId &&
      prior.bureau === report.bureau &&
      prior.reportDate &&
      report.reportDate &&
      prior.reportDate < report.reportDate &&
      prior.scoreRecord?.reportedScore != null
        ? { date: prior.reportDate, score: prior.scoreRecord.reportedScore }
        : null,
    accounts: report.accounts.map((a) => ({
      id: a.id,
      name: a.lenderName ?? "Account",
      balance: a.outstandingBalancePaise,
      limit: a.creditLimitPaise,
      overdue: a.overdueAmountPaise,
      due: a.nextDueDate,
      required: a.minimumDuePaise ?? a.emiAmountPaise,
      status: a.accountStatus,
    })),
    enquiries: report.enquiries.length,
    historyCount: report.paymentHistory.length,
    source: report.source,
    verification: report.verificationStatus,
    coverage: report.coverage,
    reserve: cash.reservePaise,
    essential: cash.essentialPaise,
    discretionary: cash.discretionaryPaise,
    budget:
      flow === null || cash.incomePaise === null || cash.mandatoryPaise === null
        ? null
        : {
            income: cash.incomePaise,
            required: cash.mandatoryPaise,
            costs: cash.incomePaise - cash.mandatoryPaise - flow,
            net: flow,
          },
    progress,
    attention,
    date: report.reportDate,
    bureau: report.bureau,
    metrics: [
      {
        name: "Outstanding debt",
        value: money(m.outstanding.value),
        status: m.outstanding.completeness,
      },
      {
        name: "Overdue",
        value: money(m.overdue.value),
        status: m.overdue.completeness,
      },
      {
        name: "Credit used",
        value:
          m.utilization.value === null
            ? "Unavailable"
            : m.utilization.value.toLocaleString("en-IN", {
                maximumFractionDigits: 1,
              }) + "%",
        status: m.utilization.completeness,
      },
      {
        name:
          flow !== null && flow < 0 ? "Monthly shortfall" : "Monthly remainder",
        value: flow === null ? "Unavailable" : money(Math.abs(flow)),
        status: m.capacity.completeness,
      },
    ],
  };
}
export type Overview = ReturnType<typeof summarize> | "unavailable" | null;
