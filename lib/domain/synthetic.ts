import {
  bureaus,
  creditReport,
  financialProfile,
  type CreditAccount,
  type PaymentHistoryRecord,
  type CreditReport,
  type FinancialProfile,
} from "./credit";
const uuid = (n: number) =>
  "00000000-0000-4000-8000-" + String(n).padStart(12, "0");
export const fixtureNames = [
  "Healthy",
  "High utilisation",
  "Financial stress",
  "Thin file",
  "Conflicting report",
  "Mixed portfolio",
] as const;
export const asOf = "2026-12-31";
export function example(index: number): {
  report: CreditReport;
  profile: FinancialProfile;
} {
  if (!Number.isInteger(index) || index < 0 || index >= fixtureNames.length)
    throw RangeError("Unknown fixture");
  const key = index * 1000,
    userId = uuid(key + 1),
    reportId = uuid(key + 2),
    stamp = asOf + "T12:00:00Z";
  const shared = {
    userId,
    source: "synthetic-demo",
    verificationStatus: "unverified",
  } as const;
  const rows: CreditAccount[] = [];
  function account(
    balance: number,
    limit: number,
    due: number,
    changes: Partial<CreditAccount> = {},
  ) {
    const n = rows.length + 1;
    rows.push({
      ...shared,
      id: uuid(key + 10 + n),
      reportId,
      lenderName: "Example Lender " + n,
      maskedAccountReference: "****900" + n,
      accountType: "credit-card",
      creditFacilityType: "revolving",
      ownershipType: "individual",
      accountStatus: "active",
      openedAt: "2023-01-10",
      closedAt: null,
      sanctionedAmountPaise: null,
      creditLimitPaise: limit * 100,
      outstandingBalancePaise: balance * 100,
      overdueAmountPaise: 0,
      minimumDuePaise: due * 100,
      emiAmountPaise: null,
      overdueIncludedPaise: 0,
      interestRate: 36,
      interestRateType: "fixed",
      remainingTenureMonths: null,
      nextDueDate: "2027-01-12",
      daysPastDue: 0,
      lastReportedAt: asOf,
      ...changes,
    });
  }
  function loan(home: boolean) {
    account(home ? 1800000 : 250000, 0, 0, {
      accountType: home ? "home-loan" : "personal-loan",
      creditFacilityType: "installment",
      creditLimitPaise: null,
      minimumDuePaise: null,
      emiAmountPaise: home ? 2400000 : 1200000,
      interestRate: home ? 8.5 : 13,
      interestRateType: home ? "floating" : "fixed",
    });
  }
  switch (index) {
    case 0:
      account(5000, 100000, 500);
      break;
    case 1:
      account(48500, 50000, 3500);
      account(96000, 100000, 6000);
      break;
    case 2:
      account(54000, 50000, 15000, {
        overdueAmountPaise: 900000,
        overdueIncludedPaise: 500000,
        daysPastDue: 45,
      });
      loan(false);
      break;
    case 3:
      account(0, 0, 0, {
        creditLimitPaise: null,
        outstandingBalancePaise: null,
        minimumDuePaise: null,
        overdueAmountPaise: null,
        openedAt: "2026-12-01",
        interestRate: null,
      });
      break;
    case 4:
      account(6000, 50000, 500, { closedAt: "2026-09-01" });
      account(6000, 50000, 500, {
        lenderName: "Example Lender 1",
        maskedAccountReference: "****9001",
        accountStatus: "closed",
        creditLimitPaise: null,
      });
      break;
    case 5:
      loan(true);
      loan(false);
      account(45000, 50000, 3000);
      account(30000, 150000, 2000, { interestRate: 30 });
  }
  const paymentHistory: PaymentHistoryRecord[] = [];
  if (index !== 3)
    for (const a of rows)
      for (const month of ["10", "11", "12"]) {
        if (index === 4 && month === "11") continue;
        const missed = index === 2 && month === "12";
        paymentHistory.push({
          ...shared,
          id: uuid(key + 100 + paymentHistory.length),
          reportId,
          accountId: a.id,
          reportingMonth: "2026-" + month,
          dueAmountPaise: null,
          paidAmountPaise: null,
          paymentDate: null,
          daysPastDue: null,
          paymentStatus: missed ? "missed" : "paid-on-time",
          rawStatusCode: null,
        });
      }
  const bureau = bureaus[index % 4];
  const report = creditReport.parse({
    ...shared,
    id: reportId,
    bureau,
    reportDate: asOf,
    importedAt: stamp,
    createdAt: stamp,
    updatedAt: stamp,
    schemaVersion: 1,
    coverage: index === 3 ? "partial" : "complete",
    scoreRecord: {
      ...shared,
      id: uuid(key + 5),
      reportId,
      bureau,
      reportDate: asOf,
      reportedScore: null,
      rangeMin: null,
      rangeMax: null,
      availability: index === 3 ? "thin-file" : "unavailable",
    },
    accounts: rows,
    paymentHistory,
    enquiries: [],
  });
  const profile = financialProfile.parse({
    ...shared,
    id: uuid(key + 3),
    monthlyNetIncomePaise: [6000000, 4500000, 4200000, null, 6500000, 12000000][
      index
    ],
    essentialExpensesPaise: 2500000,
    housingExpensesPaise: null,
    transportationExpensesPaise: null,
    insuranceExpensesPaise: null,
    dependentExpensesPaise: null,
    otherEssentialExpensesPaise: null,
    discretionaryExpensesPaise: 500000,
    emergencyReserveContributionPaise: 500000,
    availableLiquidSavingsPaise: index === 3 ? null : 5000000,
    incomeFrequency: index === 3 ? "irregular" : "monthly",
    incomeStability: index === 3 ? "variable" : "stable",
    financialGoals: [],
    updatedAt: stamp,
  });
  return { report, profile };
}
