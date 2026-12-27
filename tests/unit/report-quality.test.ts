import { expect, it } from "vitest";
import samples from "../fixtures/reports/samples.json";
import { parseBlocks } from "../../lib/parsers/registry";
import { extraction } from "../../lib/parsers/pdf-extractor";
import { review } from "../../lib/documents/review";
import { inspectReport } from "../../lib/documents/analysis";
import { compareReports } from "../../lib/engines/report-comparison";
const expected: Record<string, Record<string, string | number>> = {
  R: {
    reportDate: "2024-02-28",
    accounts: 2,
    enquiries: 1,
    totalPaise: 12500050,
    reportedScore: 735,
    rangeMin: 300,
    rangeMax: 900,
  },
  A: {
    lenderName: "Example Finance",
    maskedAccountReference: "****1234",
    accountType: "credit-card",
    creditFacilityType: "revolving",
    ownershipType: "individual",
    accountStatus: "active",
    openedAt: "2021-01-31",
    creditLimitPaise: 10000000,
    outstandingBalancePaise: 4500050,
    overdueAmountPaise: 0,
    minimumDuePaise: 250000,
    interestRate: 36,
    interestRateType: "fixed",
    nextDueDate: "2024-03-12",
    lastReportedAt: "2024-02-28",
    daysPastDue: 0,
  },
  B: {
    lenderName: "Sample Loans",
    maskedAccountReference: "****5678",
    accountType: "personal-loan",
    creditFacilityType: "installment",
    ownershipType: "individual",
    accountStatus: "active",
    openedAt: "2022-04-20",
    sanctionedAmountPaise: 15000000,
    outstandingBalancePaise: 8000000,
    overdueAmountPaise: 0,
    emiAmountPaise: 400000,
    interestRate: 12,
    interestRateType: "fixed",
    remainingTenureMonths: 24,
  },
  P1: {
    account: "A",
    reportingMonth: "2024-01",
    rawStatusCode: "000",
    paymentStatus: "paid-on-time",
    daysPastDue: 0,
  },
  P2: {
    account: "A",
    reportingMonth: "2023-12",
    rawStatusCode: "030",
    paymentStatus: "paid-late",
    daysPastDue: 30,
  },
  P3: { account: "A", reportingMonth: "2023-10", rawStatusCode: "XU" },
  E4: {
    lenderName: "Test Credit",
    enquiryDate: "2024-01-15",
    requestedAmountPaise: 12500050,
    enquiryPurpose: "personal loan",
    enquiryType: "unknown",
  },
};
const uid = crypto.randomUUID(),
  stamp = "2025-02-01T00:00:00Z";
function sample(index: number) {
  const original = parseBlocks(extraction.parse(samples[index].output).blocks);
  return review(original.rows, original, uid, stamp, crypto.randomUUID(), true);
}
it.each([0, 1, 2, 3, 4, 5, 6])(
  "scores synthetic FC1 extraction %i",
  (index) => {
    const truth = structuredClone(expected);
    if (index !== 4)
      truth.R.bureau = index < 4 ? samples[index].title : "TransUnion CIBIL";
    if (index === 5) {
      delete truth.R.reportedScore;
      delete truth.R.rangeMin;
      delete truth.R.rangeMax;
    }
    if (index === 6) delete truth.A.interestRate;
    const fields = sample(index).fields,
      observed = fields.filter((f) => f.page !== null && f.normalized !== null);
    const wanted = Object.values(truth).flatMap((x) =>
      Object.entries(x),
    ).length;
    const right = observed.filter((f) => {
      const [r, k] = f.id.split(".");
      return truth[r]?.[k] === f.normalized;
    });
    const count = (pattern: RegExp) =>
      right.filter((f) => pattern.test(f.id)).length;
    const missing = fields.filter(
      (f) => f.page === null && f.normalized === null,
    );
    console.info(
      samples[index].title,
      "right, observed, expected, money, dates, payments, nulls",
      right.length,
      observed.length,
      wanted,
      count(/Paise$/),
      count(/(At|Date|Month)$/),
      count(/^P/),
      missing.length,
    );
    expect(right.length).toBe(wanted);
    expect(right.length).toBe(observed.length);
    expect(
      fields
        .filter((f) => f.page === null && f.normalized !== null)
        .every((f) => f.normalized === "unknown"),
    ).toBe(true);
  },
);
it("compares conservatively and integrates reviewed records with the current engines", () => {
  const r = sample(0),
    report = r.report!,
    profile = r.profile!;
  const newer = structuredClone(report);
  newer.reportDate = newer.scoreRecord!.reportDate = "2024-05-01";
  newer.scoreRecord!.reportedScore = 740;
  newer.accounts[0].creditLimitPaise = 12000000;
  newer.accounts[0].outstandingBalancePaise = 4000000;
  newer.accounts[1].maskedAccountReference = "****1111";
  newer.enquiries.push({ ...newer.enquiries[0], id: crypto.randomUUID() });
  const diff = compareReports(report, newer);
  expect(diff.score).toBe(5);
  expect(diff.pairs[0]).toMatchObject({ balance: -500050, limit: 2000000 });
  expect(diff.missing.length).toBe(1);
  expect(diff.newlyReported.length).toBe(1);
  expect(diff.enquiries.length).toBe(1);
  expect(() => compareReports(report, sample(1).report!)).toThrow();
  expect(inspectReport(report, profile).projection).toBeNull();
  const a = inspectReport(
    report,
    {
      ...profile,
      monthlyNetIncomePaise: 10000000,
      essentialExpensesPaise: 2000000,
      discretionaryExpensesPaise: 0,
      emergencyReserveContributionPaise: 500000,
    },
    500000,
    Object.fromEntries(
      report.accounts.map((x) => [
        x.id,
        { prepayment: "allowed", monthlyFeePaise: 0 },
      ]),
    ),
  );
  expect(a.health.metrics).toBeTruthy();
  expect(a.decision.diagnosis.findings.length).toBeGreaterThan(0);
  expect(a.decision.plans.length).toBe(4);
  expect(a.snapshot.initialDebt).toBe(12500050);
  expect(a.projection?.status).toBe("valid");
});
