import { decisionRequest } from "../domain/decisions";
import { creditHistory } from "./credit-history";
import { protectedCash } from "./financial-stress/stress-detector";
import { emi } from "./emi-calculator";
import { subtractMoney } from "../domain/money";
export function readiness(input: unknown) {
  const d = decisionRequest.parse(input),
    r = d.report;
  const cash = protectedCash(d),
    history = creditHistory(r, d.asOf);
  const loan = d.proposed ? emi(d.proposed) : null;
  const age = r.reportDate
    ? (Date.parse(d.asOf) - Date.parse(r.reportDate)) / 86400000
    : null;
  const concerns: string[] = [],
    missing = [...cash.missing];
  if (!loan) missing.push("loan terms");
  if (!r.scoreRecord?.reportedScore) missing.push("reported score");
  if (!r.reportDate || r.coverage !== "complete")
    missing.push("report coverage");
  if (
    history.unknownPeriods ||
    history.accountsWithoutHistory ||
    !history.knownPeriods
  )
    missing.push("payment history");
  if (age !== null && age > 90)
    concerns.push("Report older than 90 days. Refresh before review.");
  if (history.missed || history.late)
    concerns.push("Review reported payment delays.");
  if (r.accounts.some((a) => a.overdueAmountPaise))
    concerns.push("Current overdue obligations.");
  if (cash.dtiPercent !== null && cash.dtiPercent > d.burdenPercent)
    concerns.push("Debt burden exceeds the selected planning threshold.");
  if (cash.warnings.length) concerns.push("Resolve conflicting inputs.");
  const reliable =
    r.coverage === "complete" &&
    !!r.reportDate &&
    !cash.warnings.length &&
    ![r, d.profile, ...r.accounts].some(
      (x) => x.verificationStatus === "requires-review",
    );
  if (!reliable) missing.push("verified inputs");
  const remainingPaise =
    loan && cash.cashFlowPaise !== null && reliable
      ? subtractMoney(cash.cashFlowPaise, loan.emiPaise)
      : null;
  if (remainingPaise !== null && remainingPaise < 0)
    concerns.push("Proposed EMI exceeds available cash flow.");
  return {
    assessment:
      remainingPaise === null
        ? "incomplete"
        : remainingPaise < 0
          ? "shortfall"
          : "fits stated monthly budget",
    emiPaise: loan?.emiPaise ?? null,
    remainingPaise,
    capacityPaise: reliable ? cash.capacityPaise : null,
    mandatoryPaise: cash.mandatoryPaise,
    dtiPercent: cash.dtiPercent,
    reportAgeDays: age,
    scoreRecord: r.scoreRecord,
    concerns,
    missing,
    checklist: [
      "Current report and corrections",
      "Income and expense records",
      "Outstanding statements and payment schedules",
      "Proposed loan terms, fees and rate changes",
    ],
    assumptions: [
      ...cash.assumptions,
      ...(loan?.assumptions ?? []),
      "Budget illustration only. No approval decision or underwriting prediction.",
    ],
  };
}
