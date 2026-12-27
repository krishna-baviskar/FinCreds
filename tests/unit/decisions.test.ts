import { it, expect } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import { decisionRequest } from "../../lib/domain/decisions";
import { diagnose } from "../../lib/engines/diagnosis/credit-diagnosis";
import { readiness } from "../../lib/engines/loan-readiness";
import { evaluate } from "../../lib/engines/recommendations";
import { stressTest } from "../../lib/engines/financial-stress/stress-detector";
import { compare, optimize } from "../../lib/engines/optimization/repayment";
import { validateAllocations } from "../../lib/engines/optimization/allocation";
it("distinguishes scarce, missing and conflicting inputs", () => {
  const healthy = diagnose(decisionExample(0));
  expect(healthy.findings.some((f) => f.severity === "critical")).toBe(false);
  expect(diagnose(decisionExample(1)).findings.map((f) => f.ruleId)).toContain(
    "TOTAL_USE",
  );
  const negative = evaluate(decisionExample(2));
  expect(negative.diagnosis.findings.map((f) => f.ruleId)).toEqual(
    expect.arrayContaining(["FLOW", "ARREARS", "HISTORY_missed", "CARD_USE"]),
  );
  expect(
    negative.diagnosis.findings.some((f) => f.category === "over-limit-credit"),
  ).toBe(true);
  expect(negative.diagnosis.cash.deficitPaise).toBe(2400000);
  expect(negative.recommendations.every((r) => r.requiredPaise === null)).toBe(
    true,
  );
  const incomplete = diagnose(decisionExample(3));
  expect(incomplete.cash.capacityPaise).toBeNull();
  expect(
    incomplete.findings.some((f) =>
      f.evidence.some(
        (e) => e.field === "creditLimitPaise" && e.value === null,
      ),
    ),
  ).toBe(true);
  const inconsistent = diagnose(decisionExample(4));
  expect(inconsistent.findings.map((f) => f.ruleId)).toEqual(
    expect.arrayContaining(["SIMILAR", "REVIEW", "GAPS"]),
  );
  expect(inconsistent.history.missed).toBe(0);
});
it("attaches source evidence and stable explanations for current and historical delays", () => {
  const r = decisionExample();
  r.report.paymentHistory[0].paymentStatus = "paid-late";
  r.report.paymentHistory[1].paymentStatus = "paid-late";
  const { findings } = diagnose(r);
  expect(findings).toEqual(diagnose(r).findings);
  expect(findings.map((f) => f.ruleId)).toEqual(
    expect.arrayContaining([
      "HISTORY_paid-late",
      "HISTORY_repeated",
      "ARREARS",
    ]),
  );
  for (const f of findings) {
    expect(f.evidence.length).toBeGreaterThan(0);
    expect(f.priorityReason).toBeTruthy();
    expect(f.sourceReferences).toContain(r.report.id);
  }
  expect(findings[0].priority).toBe(2);
});
it("stress scenarios and preparedness are bounded by available inputs", () => {
  const r = decisionExample(1);
  const stress = stressTest(r);
  expect(stress[0].cashFlowPaise).toBe(50000);
  expect(stress[1].deficitPaise).toBe(400000);
  expect(stress[2].deficitPaise).toBe(850000);
  expect(stress[3].deficitPaise).toBe(200000);
  expect(stress[4].deficitPaise).toBe(950000);
  const loan = readiness(r);
  expect(loan.emiPaise).toBe(1660715);
  expect(loan.assessment).toBe("shortfall");
  expect(readiness(decisionExample(3)).remainingPaise).toBeNull();
  const mixed = decisionExample(5);
  expect(stressTest(mixed)[5].complete).toBe(false);
  mixed.report.accounts[0].remainingTenureMonths = 120;
  expect(stressTest(mixed)[5].complete).toBe(true);
  expect(
    diagnose({ ...r, borrowingForPayments: true }).findings[0].ruleId,
  ).toBe("BORROWING");
});
it("compares a capped payment against scheduled amounts, reserve floors and repeated goals", () => {
  const r = decisionExample(1);
  r.reserveFloorPaise = 550000;
  expect(optimize(r).additionalPaise).toBe(0);
  r.reserveFloorPaise = 600000;
  expect(optimize(r).status).toBe("infeasible");
  const mixed = decisionExample();
  mixed.preference = "smallest";
  expect(optimize(mixed).allocations[1].additionalPaise).toBe(1000000);
  mixed.preference = "interest";
  expect(optimize(mixed).allocations[0].additionalPaise).toBe(1000000);
  mixed.terms[mixed.report.accounts[0].id].prepayment = "restricted";
  expect(optimize(mixed).allocations[1].additionalPaise).toBe(1000000);
});
it("resolves equal rates and balances by identifier, excludes paid off debts", () => {
  const r = decisionExample(1);
  r.horizon = 1;
  for (const a of r.report.accounts)
    Object.assign(a, {
      interestRate: 20,
      minimumDuePaise: 0,
      outstandingBalancePaise: 500000,
    });
  r.report.accounts.reverse();
  for (const strategy of ["avalanche", "snowball"]) {
    const plan = optimize({ ...r, strategy, budgetPaise: 200000 });
    expect(plan.allocations[1].additionalPaise).toBe(200000);
  }
  r.report.accounts[1].outstandingBalancePaise = 0;
  expect(
    optimize({ ...r, strategy: "avalanche" }).allocations[0].additionalPaise,
  ).toBe(500000);
});
it("prioritises over-limit amounts, preserves weighted aggregate invariance and missing data", () => {
  const r = decisionExample();
  r.horizon = 1;
  const [a, b] = r.report.accounts;
  a.creditLimitPaise = 4000000;
  b.creditLimitPaise = 8000000;
  const [, snow, use] = compare(r);
  expect(use.allocations[0].additionalPaise).toBe(1000000);
  expect(use.after.combined).toBe(snow.after.combined);
  expect(use.after.combined).toBeCloseTo(45.833333);
  b.creditLimitPaise = null;
  expect(optimize(r).status).toBe("incomplete");
});
it("rolls balances, fees, promos, declining minimums and detects growing debt", () => {
  const r = decisionExample(0);
  const a = r.report.accounts[0];
  r.budgetPaise = 0;
  r.horizon = 3;
  Object.assign(a, {
    minimumDuePaise: 0,
    interestRate: 0,
    interestRateType: "promotional",
  });
  Object.assign(r.terms[a.id], {
    monthlyFeePaise: 100,
    minimumPercent: 0,
    promoMonths: 1,
    postPromoRate: 12,
  });
  const p = optimize(r);
  expect(p.months[0].interestPaise).toBe(0);
  expect(p.months[1].closingPaise).toBe(500100);
  expect(p.months[2].interestPaise).toBe(5001);
  expect(p.interestPaise).toBe(5001);
  expect(p.feesPaise).toBe(200);
  expect(p.warnings.join(" ")).toMatch(/grows/);
  const normal = optimize({ ...decisionExample(), horizon: 3 });
  expect(normal.months[1].accounts[0].requiredPaise).not.toBe(
    normal.months[0].accounts[0].requiredPaise,
  );
  expect(optimize(decisionExample(0)).duration).toBe(1);
});
it("detects tampered allocations and duplicate identifiers", () => {
  const r = decisionRequest.parse(decisionExample());
  const p = optimize(r);
  const a = r.report.accounts[0];
  p.allocations[0].additionalPaise = -1;
  expect(
    validateAllocations(r.report.accounts, r, p.allocations, 100, 1).length,
  ).toBeGreaterThan(0);
  r.report.accounts.push(a);
  expect(optimize(r).status).toBe("invalid");
});
it("checks generated portfolios across all four strategies", () => {
  for (let i = 0; i < 20; i++) {
    const r = decisionExample();
    r.budgetPaise = i * 237001;
    r.horizon = 3;
    r.terms[r.report.accounts[i % 3].id].prepayment = "restricted";
    for (const p of compare(r)) {
      expect(p.status).toBe("valid");
      for (const m of p.months) {
        expect(m.additionalPaise + m.unusedPaise).toBe(r.budgetPaise);
        expect(m.additionalPaise).toBeLessThanOrEqual(m.availablePaise);
        expect(
          m.openingPaise +
            m.interestPaise +
            m.feesPaise -
            m.requiredPaise -
            m.additionalPaise,
        ).toBe(m.closingPaise);
        expect(m.accounts[i % 3].additionalPaise).toBe(0);
        expect(m.accounts.every((a) => a.remainingPaise >= 0)).toBe(true);
      }
    }
  }
});
it.each([1, 5, 20, 100])("measures a portfolio of %i accounts", (size) => {
  const r = decisionExample(0);
  const a = r.report.accounts[0];
  r.profile.monthlyNetIncomePaise = 100000000;
  r.horizon = 12;
  r.report.paymentHistory = [];
  r.report.accounts = Array.from({ length: size }, (_, i) => ({
    ...a,
    id: "11111111-1111-4111-8111-" + String(i).padStart(12, "0"),
    maskedAccountReference: "****" + String(i).padStart(4, "0"),
    interestRate: 10 + (i % 25),
    outstandingBalancePaise: 4000000 + i * 10000,
    minimumDuePaise: 150000,
  }));
  r.terms = Object.fromEntries(
    r.report.accounts.map((row) => [
      row.id,
      { prepayment: "allowed", monthlyFeePaise: 0, minimumPercent: 5 },
    ]),
  );
  const start = performance.now();
  const plans = compare(r);
  console.info(
    "Synthetic benchmark",
    size,
    "accounts, four strategies, 12 periods (ms)",
    (performance.now() - start).toFixed(2),
  );
  expect(plans.every((plan) => plan.status === "valid")).toBe(true);
});
