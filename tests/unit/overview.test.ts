import { it, expect } from "vitest";
import { example, asOf } from "../../lib/domain/synthetic";
import { summarize } from "../../components/overview";
it("distinguishes a shortfall from discretionary cash", () => {
  const { profile, report } = example(2);
  const result = summarize(report, profile, asOf);
  expect(result.attention).toBe("overdue");
  expect(result.metrics[3]).toMatchObject({
    name: "Monthly shortfall",
    value: "\u20b924,000.00",
  });
});
it("never invents a remainder from missing monthly inputs", () => {
  const { profile, report } = example(3);
  expect(summarize(report, profile, asOf).metrics[3].value).toBe("Unavailable");
});
it("only compares earlier reports for the same owner and bureau", () => {
  const { profile, report } = example(0);
  const prior = {
    ...report,
    reportDate: "2026-11-30",
    scoreRecord: report.scoreRecord
      ? { ...report.scoreRecord, reportDate: "2026-11-30" }
      : null,
  };
  expect(summarize(report, profile, asOf, prior).progress).toContain(
    "unchanged",
  );
  expect(
    summarize(report, profile, asOf, {
      ...prior,
      userId: example(1).report.userId,
    }).progress,
  ).toBeNull();
  expect(summarize(report, profile, asOf, report).progress).toBeNull();
});
