import { decisionRequest, version, type Operation } from "../domain/decisions";
import { diagnose } from "./diagnosis/credit-diagnosis";
import { compare, optimize } from "./optimization/repayment";
import { readiness } from "./loan-readiness";
import { formatINR } from "../domain/money";
export type Recommendation = {
  id: string;
  findingIds: string[];
  accountIds: string[];
  title: string;
  explanation: string;
  priority: number;
  proposedAction: string;
  requiredPaise: number | null;
  expectedEffect: string;
  dependencies: string[];
  assumptions: string[];
  dataCompleteness: "partial" | "complete";
  verificationMethod: string;
};
export function evaluate(input: unknown, operation: Operation = "compare") {
  const d = decisionRequest.parse(input);
  const diagnosis = diagnose(d);
  const plans =
    operation === "compare"
      ? compare(d)
      : operation === "optimize"
        ? [optimize(d)]
        : [];
  const selected = plans.find((p) => p.strategy === d.strategy);
  const loan = d.proposed ? readiness(d) : null;
  const recommendations: Recommendation[] = diagnosis.findings.map((f) => ({
    id: "review:" + f.id,
    findingIds: [f.id],
    accountIds: f.accountId ? [f.accountId] : [],
    title: f.title,
    explanation: f.priorityReason,
    priority: f.priority,
    proposedAction: f.recommendedActions[0],
    requiredPaise: null,
    expectedEffect: "Confirm the observed condition before acting.",
    dependencies: [],
    assumptions: ["Observations are only as current as the supplied report."],
    dataCompleteness: f.dataCompleteness,
    verificationMethod:
      "Compare the cited fields and dates with the corresponding statement.",
  }));
  if (
    selected?.status === "valid" &&
    !d.borrowingForPayments &&
    !diagnosis.cash.shortfall
  ) {
    for (const row of selected.allocations) {
      if (!row.additionalPaise && !row.requiredPaise) continue;
      const matches = diagnosis.findings.filter(
        (f) => f.accountId === row.accountId,
      );
      recommendations.push({
        id: "payment:" + row.accountId,
        findingIds: matches.map((f) => f.id),
        accountIds: [row.accountId],
        title: "Review planned payment",
        priority: row.requiredPaise ? 2 : 3,
        explanation: row.reasons.join(" "),
        proposedAction:
          "Confirm " +
          formatINR(row.requiredPaise) +
          " required (including " +
          formatINR(row.scheduledPaise) +
          " scheduled) and " +
          formatINR(row.additionalPaise) +
          " extra.",
        requiredPaise: row.requiredPaise + row.additionalPaise,
        expectedEffect: "Illustrative balance " + formatINR(row.remainingPaise),
        dependencies: [
          "Check due dates, previously scheduled funds, available cash and lender terms.",
        ],
        assumptions: selected.assumptions,
        dataCompleteness: "complete",
        verificationMethod:
          "Reconcile the payment and balance on the next statement.",
      });
    }
  }
  if (loan?.concerns.length || diagnosis.stress.some((s) => s.deficitPaise)) {
    const related = diagnosis.findings.filter(
      (f) =>
        f.category === "financial-stress" || f.category === "affordability",
    );
    recommendations.push({
      id: "buffer:" + d.report.id,
      findingIds: related.map((f) => f.id),
      accountIds: [],
      priority: diagnosis.cash.shortfall ? 1 : 4,
      title: "Check payment resilience",
      explanation:
        loan?.concerns.join(" ") || "A tested shock creates a shortfall.",
      proposedAction:
        "Review the affected dues and avoid relying on new borrowing to cover a shortfall.",
      requiredPaise: null,
      expectedEffect: "Identify the cash gap before committing funds.",
      dependencies: [],
      assumptions: diagnosis.cash.assumptions,
      dataCompleteness: diagnosis.cash.complete ? "complete" : "partial",
      verificationMethod:
        "Check cash flow and commitments against current records.",
    });
  }
  return {
    version,
    reportId: d.report.id,
    reportDate: d.report.reportDate,
    asOf: d.asOf,
    accounts: d.report.accounts.map((a) => ({
      id: a.id,
      type: a.accountType,
      reference: a.maskedAccountReference,
      balance: a.outstandingBalancePaise,
    })),
    diagnosis,
    loan,
    plans,
    recommendations: recommendations.sort((a, b) => a.priority - b.priority),
  };
}
export type Evaluation = ReturnType<typeof evaluate>;
