import { it, expect } from "vitest";
import { example, asOf, fixtureNames } from "../../lib/domain/synthetic";
import {
  creditReport,
  ownedFinancialData,
  creditEnquiry,
  type CreditReport,
} from "../../lib/domain/credit";
import { utilization } from "../../lib/engines/credit-utilization";
import { affordability } from "../../lib/engines/affordability";
import { financialHealth } from "../../lib/engines/financial-health";
import { creditHistory } from "../../lib/engines/credit-history";
it("uses only eligible limits and weights them by size", () => {
  const { accounts } = example(5).report;
  const result = utilization({
    accounts,
    targetPercent: 30,
    repaymentPaise: 1500000,
  });
  expect(result.individual.map((a) => a.utilizationPercent)).toEqual([90, 20]);
  expect(result.combined).toEqual({
    utilizationPercent: 37.5,
    requiredPaise: 1500000,
    appliedPaise: 1500000,
    projectedPercent: 30,
  });
  expect(result.availablePaise).toBe(12500000);
  expect(
    utilization({ accounts: accounts.slice(0, 2), targetPercent: 0 }).combined,
  ).toBeNull();
  expect(() => utilization({ accounts, targetPercent: 101 })).toThrow();
});
it.each([null, 0])(
  "reports partial coverage for limit %s",
  (creditLimitPaise) => {
    const [one, two] = example(1).report.accounts;
    const u = utilization({
      accounts: [one, { ...two, creditLimitPaise }],
      targetPercent: 50,
    });
    expect(u.complete).toBe(false);
    expect(u.combined?.utilizationPercent).toBe(97);
    expect(u.individual[1].utilizationPercent).toBeNull();
    expect(u.missing).toHaveLength(1);
  },
);
it("shows over-limit balances, clamps repayment and rounds target safely", () => {
  const card = example(2).report.accounts[0];
  const u = utilization({
    accounts: [card],
    targetPercent: 30,
    repaymentPaise: 9000000,
  });
  expect(u.overLimitPaise).toBe(400000);
  expect(u.combined?.utilizationPercent).toBe(108);
  expect(u.combined?.projectedPercent).toBe(0);
  expect(u.availablePaise).toBe(0);
  expect(
    utilization({
      accounts: [
        { ...card, outstandingBalancePaise: 99, creditLimitPaise: 101 },
      ],
      targetPercent: 30,
    }).combined?.requiredPaise,
  ).toBe(69);
});
it("reconciles aggregate and itemized expenses without double counting", () => {
  const { profile, report } = example(0);
  const p = {
    ...profile,
    housingExpensesPaise: 2000000,
    transportationExpensesPaise: 500000,
    dependentExpensesPaise: 0,
    insuranceExpensesPaise: 0,
    otherEssentialExpensesPaise: 0,
  };
  const cards = [
    {
      ...report.accounts[0],
      minimumDuePaise: 1500000,
      emiAmountPaise: 1500000,
    },
  ];
  const a = affordability(p, cards);
  expect(a.capacityPaise).toBe(1000000);
  expect(a.dtiPercent).toBe(25);
  expect(
    affordability({ ...p, essentialExpensesPaise: null }, cards).capacityPaise,
  ).toBe(1000000);
  expect(
    affordability({ ...p, monthlyNetIncomePaise: 5000000 }, cards)
      .cashFlowPaise,
  ).toBe(0);
  expect(
    affordability({ ...p, monthlyNetIncomePaise: 0 }, cards).dtiPercent,
  ).toBeNull();
  expect(
    affordability({ ...p, housingExpensesPaise: 100 }, cards).warnings,
  ).toHaveLength(1);
});
it.each([
  "monthlyNetIncomePaise",
  "essentialExpensesPaise",
  "emergencyReserveContributionPaise",
  "discretionaryExpensesPaise",
])("missing %s prevents capacity", (key) => {
  const { profile, report } = example(0);
  expect(
    affordability({ ...profile, [key]: null }, report.accounts).capacityPaise,
  ).toBeNull();
});
it("adds only unpaid arrears outside the minimum and preserves actual deficit", () => {
  const { profile, report } = example(2);
  const a = affordability(profile, report.accounts);
  expect(a.mandatoryPaise).toBe(3100000);
  expect(a.deficitPaise).toBe(2400000);
  expect(a.capacityPaise).toBe(0);
  expect(a.shortfall).toBe(true);
  expect(
    affordability(profile, [
      { ...report.accounts[0], overdueIncludedPaise: null },
    ]).capacityPaise,
  ).toBeNull();
});
it("separates internal gaps, explicit unknowns and definite outcomes", () => {
  const { report } = example(4);
  report.paymentHistory[0].paymentStatus = "unknown";
  report.paymentHistory[1].paymentStatus = "paid-late";
  const h = creditHistory(report, asOf);
  expect([h.gaps, h.knownPeriods, h.unknownPeriods, h.missed, h.late]).toEqual([
    2, 3, 3, 0, 1,
  ]);
  expect(h.punctualityPercent).toBeCloseTo(66.666667);
  expect([h.active, h.closed, h.oldestMonths]).toEqual([1, 1, 47]);
  expect(h.warnings.length).toBeGreaterThan(0);
  expect(
    creditHistory({ ...report, accounts: [], paymentHistory: [] }, asOf)
      .punctualityPercent,
  ).toBeNull();
});
it("respects inclusive observation windows and enquiry evidence", () => {
  const { report } = example(0);
  const row = {
    userId: report.userId,
    reportId: report.id,
    lenderName: null,
    enquiryPurpose: null,
    requestedAmountPaise: null,
    source: report.source,
    verificationStatus: "unverified",
    enquiryType: "unknown",
    classificationEvidence: "none",
  };
  report.enquiries = [
    "2026-12-02",
    "2026-12-01",
    "2027-01-01",
    "2026-01-01",
  ].map((enquiryDate) =>
    creditEnquiry.parse({ ...row, enquiryDate, id: crypto.randomUUID() }),
  );
  expect(creditHistory(report, asOf, 30).enquiryTypes).toEqual({
    unknown: 1,
    hard: 0,
    soft: 0,
  });
  expect(creditHistory(report, asOf, 90).recentEnquiries).toBe(2);
  expect(creditHistory(report, asOf, 180).recentEnquiries).toBe(2);
  expect(creditHistory(report, asOf, 365).recentEnquiries).toBe(3);
  expect(
    creditEnquiry.safeParse({ ...report.enquiries[0], enquiryType: "hard" })
      .success,
  ).toBe(false);
});
it("rejects duplicate ids, unmasked numbers, invalid dates, mixed owners and incompatible scores", () => {
  const { report, profile } = example(1);
  expect(() =>
    ownedFinancialData(example(3).report.userId, report, profile),
  ).toThrow();
  const bad = (row: unknown) =>
    expect(creditReport.safeParse(row).success).toBe(false);
  for (const change of [
    { id: report.accounts[1].id },
    { userId: example(2).report.userId },
    { maskedAccountReference: "1234567812345678" },
    { creditLimitPaise: -1 },
    { openedAt: "2025-02-29" },
  ])
    bad({
      ...report,
      accounts: [{ ...report.accounts[0], ...change }, report.accounts[1]],
    });
  bad({
    ...report,
    paymentHistory: [report.paymentHistory[0], report.paymentHistory[0]],
  });
  bad({ ...report, scoreRecord: { ...report.scoreRecord, reportedScore: 0 } });
  bad({
    ...report,
    scoreRecord: {
      ...report.scoreRecord,
      availability: "reported",
      reportedScore: 1200,
      rangeMin: 1,
      rangeMax: 999,
    },
  });
});
it("retains date, bureau and provenance on the latest supplied record", () => {
  const { report, profile } = example(0);
  function prior(date: string): CreditReport {
    const r = example(0).report;
    const id = crypto.randomUUID();
    return creditReport.parse({
      ...r,
      id,
      reportDate: date,
      accounts: [],
      paymentHistory: [],
      scoreRecord: {
        ...r.scoreRecord,
        id: crypto.randomUUID(),
        reportId: id,
        reportDate: date,
        reportedScore: 42,
        availability: "reported",
        rangeMin: 1,
        rangeMax: 50,
      },
    });
  }
  const h = financialHealth(report, profile, asOf, [
    prior("2025-12-01"),
    prior("2026-01-01"),
  ]);
  expect(h.metrics.latestScore.value?.reportDate).toBe("2026-01-01");
  expect(h.metrics.latestScore.dataSource.bureau).toBe(report.bureau);
  expect(() =>
    financialHealth(report, profile, asOf, [example(1).report]),
  ).toThrow();
});
it.each(fixtureNames.map((name, i) => [name, i] as const))(
  "deterministic descriptive metrics for %s",
  (_, i) => {
    const { report, profile } = example(i);
    const h = financialHealth(report, profile, asOf);
    expect(h).toEqual(financialHealth(report, profile, asOf));
    expect(h.metrics.latestScore.value).toBeNull();
    expect(h.metrics.capacity.value).toBe(
      [2450000, 50000, 0, null, null, 4400000][i],
    );
    if (i === 3) expect(h.metrics.outstanding.value).toBeNull();
    if (i === 4) expect(h.completeness).toBe("requires-review");
    for (const metric of Object.values(h.metrics)) {
      expect(metric.asOf).toBe(asOf);
      expect(metric.unit).toBeTruthy();
      expect(metric.dataSource.reportId).toBe(report.id);
      expect(metric.assumptions.length).toBeGreaterThan(0);
    }
  },
);

it("does not infer capacity or obligations from omitted accounts", () => {
  const { profile, report } = example(0);
  const result = financialHealth(
    { ...report, coverage: "partial", accounts: [], paymentHistory: [] },
    profile,
    asOf,
  );
  expect(result.metrics.mandatory.value).toBeNull();
  expect(result.metrics.dti.value).toBeNull();
  expect(result.metrics.capacity.value).toBeNull();
  expect(result.metrics.outstanding.value).toBeNull();
  expect(() =>
    financialHealth(
      report,
      { ...profile, updatedAt: "2026-12-31T19:00:00Z" },
      asOf,
    ),
  ).toThrow(/after as-of/);
});
it("does not count conflicting punctuality as a success", () => {
  const { report, profile } = example(0);
  report.paymentHistory[0].daysPastDue = 5;
  const history = creditHistory(report, asOf);
  expect(history.knownPeriods).toBe(2);
  expect(history.unknownPeriods).toBe(1);
  expect(financialHealth(report, profile, asOf).completeness).toBe(
    "requires-review",
  );
});
