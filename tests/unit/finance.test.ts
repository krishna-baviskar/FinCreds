import { it, expect } from "vitest";
import * as m from "../../lib/domain/money";
import { interest } from "../../lib/engines/interest-calculator";
import { loanSchema } from "../../lib/domain/rates";
import { emi } from "../../lib/engines/emi-calculator";
import { amortize } from "../../lib/engines/amortization";
const loan = { principalPaise: 50000000, nominalAnnualPercent: 12, months: 36 };
it("converts exactly, including half paise and Indian grouping", () => {
  expect(m.rupeesToPaise("1.25")).toBe(125);
  expect(m.rupeesToPaise(10000)).toBe(1000000);
  expect(m.paiseToRupees(125)).toBe("1.25");
  expect(m.formatINR(Number.MAX_SAFE_INTEGER)).toContain(
    "9,00,71,99,25,47,409.91",
  );
  expect(m.addMoney(10, 20)).toBe(30);
  expect(m.subtractMoney(10, 11)).toBe(-1);
  expect(m.multiplyMoney(3, "0.5")).toBe(2);
  expect(m.divideMoney(1, 2)).toBe(1);
  expect(m.roundMoney("-2.5")).toBe(-3);
  expect(() => m.divideMoney(1, 0)).toThrow();
  expect(() => m.addMoney(Number.MAX_SAFE_INTEGER, 1)).toThrow();
});
it.each([-1, 0.1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])(
  "rejects invalid stored paise %s",
  (n) => expect(() => m.validateMoney(n)).toThrow(),
);
it("distinguishes rates, fees and reducing balances", () => {
  const args = { principalPaise: 5000000, nominalAnnualPercent: 36 };
  expect(
    interest({ ...args, method: "periodic", periods: 1, periodsPerYear: 12 })
      .interestPaise,
  ).toBe(150000);
  expect(
    interest({ ...args, method: "simple", days: 365, yearDays: 365 })
      .interestPaise,
  ).toBe(1800000);
  expect(
    interest({ ...args, method: "daily", days: 1, yearDays: 360 })
      .interestPaise,
  ).toBe(5000);
  const compound = interest({
    ...args,
    method: "compound",
    periods: 2,
    periodsPerYear: 12,
    feesPaise: 50,
  });
  expect(compound.interestPaise).toBe(304500);
  expect(compound.costPaise).toBe(304550);
  expect(compound.effectiveAnnualPercent).toBeCloseTo(42.576, 3);
  expect(
    interest({
      ...args,
      method: "reducing",
      principalPaymentsPaise: [1000000, 4000000],
    }).interestPaise,
  ).toBe(270000);
  expect(
    interest({
      principalPaise: 100,
      method: "monthly",
      monthlyPercent: 0,
      periods: 1,
    }).interestPaise,
  ).toBe(0);
});
it("computes reference and zero-rate EMI", () => {
  expect(emi(loan).emiPaise).toBe(1660715);
  expect(emi({ ...loan, principalPaise: 1 }).assumptions.join(" ")).toContain(
    "final payment",
  );
  expect(emi({ ...loan, principalPaise: 0 }).totalRepaymentPaise).toBe(0);
  expect(emi({ ...loan, nominalAnnualPercent: 0 }).emiPaise).toBe(1388889);
  for (const bad of [
    { months: 0 },
    { months: 1.2 },
    { nominalAnnualPercent: -1 },
    { nominalAnnualPercent: 5000 },
    { principalPaise: null },
  ])
    expect(() => loanSchema.parse({ ...loan, ...bad })).toThrow();
});
it("anchors month ends, adjusts final payment and caps extras", () => {
  const req = { ...loan, firstPaymentDate: "2028-01-31", feePaise: 99 };
  const rows = amortize(req).rows;
  expect(rows[1].paymentDate).toBe("2028-02-29");
  expect(rows[2].paymentDate).toBe("2028-03-31");
  expect(rows.at(-1)?.cumulativeInterestPaise).toBe(
    emi(loan).totalInterestPaise,
  );
  expect(rows.at(-1)?.scheduledPaymentPaise).not.toBe(
    rows[0].scheduledPaymentPaise,
  );
  const early = amortize({ ...req, extraPaise: 999999999 });
  expect(early.rows).toHaveLength(1);
  expect(early.rows[0].cumulativePrincipalPaise).toBe(loan.principalPaise);
  expect(early.totalFeesPaise).toBe(99);
  expect(() =>
    amortize({ ...req, extraPaise: 99, prepayment: "restricted" }),
  ).toThrow(/unsupported/i);
});
it("reconciles generated schedules without floating accumulation", () => {
  for (const principalPaise of [0, 1, 101, 489013, 100000000])
    for (const months of [1, 3, 24, 121])
      for (const nominalAnnualPercent of [0, 8.75, 36]) {
        const request = {
          principalPaise,
          months,
          nominalAnnualPercent,
          firstPaymentDate: "2027-02-28",
        };
        const plan = amortize(request);
        expect(amortize(request)).toEqual(plan);
        expect(plan.totalPrincipalPaise).toBe(principalPaise);
        expect(plan.totalRepaymentPaise).toBe(
          principalPaise + plan.totalInterestPaise,
        );
        for (const r of plan.rows) {
          expect(r.closingBalancePaise).toBeGreaterThanOrEqual(0);
          expect(r.closingBalancePaise).toBe(
            r.openingBalancePaise -
              r.principalPaise -
              r.additionalPrincipalPaise,
          );
          expect(r.scheduledPaymentPaise).toBe(
            r.principalPaise + r.interestPaise,
          );
        }
        expect(plan.rows.at(-1)?.closingBalancePaise ?? 0).toBe(0);
      }
});

it("rejects invalid interest requests and excludes fees from accrual", () => {
  const base = {
    principalPaise: 100000,
    method: "daily" as const,
    days: 1,
    yearDays: 365 as const,
    nominalAnnualPercent: 0,
    feesPaise: 300,
  };
  expect(interest(base)).toMatchObject({ interestPaise: 0, costPaise: 300 });
  for (const rate of [Infinity, NaN, -5, 1.000000001])
    expect(() => interest({ ...base, nominalAnnualPercent: rate })).toThrow();
  expect(() =>
    interest({
      method: "reducing",
      principalPaise: 5,
      principalPaymentsPaise: [6],
      nominalAnnualPercent: 1,
    }),
  ).toThrow();
  expect(() => m.rupeesToPaise("1,23,456")).toThrow();
  expect(m.rupeesToPaise("1.005")).toBe(101);
  expect(m.formatINR(-1)).toBe("-₹0.01");
});
