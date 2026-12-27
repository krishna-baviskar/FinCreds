import { asOf, example, fixtureNames } from "./synthetic";
import type { RequestInput, Settings } from "./decisions";
export const cases = [
  ...fixtureNames,
  "Recovery example",
  "Unknown rate",
  "Restricted and zero-rate",
] as const;
export function defaults(): Settings {
  return {
    asOf,
    budgetPaise: 1000000,
    budgetMode: "ADDITIONAL_PAYMENT_BUDGET",
    strategy: "hybrid",
    horizon: 6,
    targetPercent: 30,
    preference: "balanced",
    terms: {},
    interestBasis: "nominal-monthly",
    unexpectedPaise: 1000000,
    proposed: {
      principalPaise: 50000000,
      months: 36,
      nominalAnnualPercent: 12,
    },
  };
}
export function decisionExample(index = 6): RequestInput {
  const { report, profile } = example(index < 6 ? index : 5);
  if (index >= 6) {
    const [, loan, a, b] = report.accounts;
    report.accounts = [a, b, loan];
    report.paymentHistory = report.paymentHistory.filter((p) =>
      report.accounts.some((row) => row.id === p.accountId),
    );
    Object.assign(a, {
      overdueAmountPaise: 200000,
      overdueIncludedPaise: 200000,
      daysPastDue: 8,
    });
    Object.assign(b, {
      outstandingBalancePaise: 2500000,
      creditLimitPaise: 5000000,
    });
    Object.assign(loan, {
      interestRate: 15,
      outstandingBalancePaise: 8000000,
      emiAmountPaise: 400000,
    });
    if (index === 7) b.interestRate = null;
    if (index === 8) b.interestRate = 0;
  }
  const settings = defaults();
  for (const a of report.accounts)
    settings.terms[a.id] = {
      prepayment:
        index === 8 && a.creditFacilityType === "installment"
          ? "restricted"
          : "allowed",
      monthlyFeePaise: 0,
      minimumPercent: a.creditFacilityType === "revolving" ? 5 : null,
    };
  return { ...settings, report, profile };
}
