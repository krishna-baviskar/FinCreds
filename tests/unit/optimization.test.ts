import { it, expect } from "vitest";
import { decisionExample } from "../../lib/domain/decision-examples";
import { optimize, compare } from "../../lib/engines/optimization/repayment";
function sample() {
  const r = decisionExample();
  for (const a of r.report.accounts)
    Object.assign(a, {
      overdueAmountPaise: 0,
      overdueIncludedPaise: 0,
      daysPastDue: 0,
      minimumDuePaise: 0,
      emiAmountPaise: 0,
    });
  return r;
}
it("compares fixed inputs without invented aggregate improvement", () => {
  const r = sample(),
    plans = compare(r);
  const [a, s, u, h] = plans;
  expect(a.allocations[0].additionalPaise).toBe(1000000);
  expect(s.allocations[1].additionalPaise).toBe(1000000);
  expect(u.before.combined).toBe(70);
  expect(u.after.highest).toBe(70);
  expect(u.after.combined).toBe(60);
  expect(s.after.combined).toBe(u.after.combined);
  expect(h.status).toBe("valid");
  expect(compare(r)).toEqual(plans);
});
it("protects obligations, scheduled amounts and reserve before extras", () => {
  const r = decisionExample();
  r.terms[r.report.accounts[0].id].scheduledPaise = 200000;
  r.budgetPaise = 0;
  const p = optimize(r);
  expect(p.requiredPaise).toBe(900000);
  expect(p.additionalPaise).toBe(0);
  expect(p.allocations[0].requiredPaise).toBe(300000);
  expect(p.remainingOverduePaise).toBe(0);
  r.budgetMode = "TOTAL_PAYMENT_BUDGET";
  r.budgetPaise = 950000;
  expect(optimize(r).additionalPaise).toBe(50000);
  r.budgetPaise = 100;
  expect(optimize(r).status).toBe("infeasible");
});
it("guards shortfalls and uncertain data", () => {
  expect(optimize(decisionExample(2)).status).toBe("infeasible");
  expect(optimize(decisionExample(3)).status).toBe("incomplete");
  expect(optimize(decisionExample(4)).status).toBe("incomplete");
  const p = optimize(decisionExample(7));
  expect(p.interestPaise).toBeNull();
  expect(p.warnings.length).toBeGreaterThan(0);
  expect(optimize({ ...sample(), horizon: 37 }).status).toBe("invalid");
});
it("redistributes without crossing restrictions or balances", () => {
  const r = sample();
  r.budgetPaise = 10000000;
  r.profile.monthlyNetIncomePaise = 50000000;
  r.terms[r.report.accounts[2].id].prepayment = "restricted";
  for (const p of compare(r)) {
    expect(p.additionalPaise).toBe(7000000);
    expect(p.unusedPaise).toBe(3000000);
    expect(p.allocations[2].additionalPaise).toBe(0);
    expect(p.paidOff).toBe(2);
  }
});
