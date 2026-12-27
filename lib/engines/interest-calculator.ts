import { z } from "zod";
import { D, money, roundMoney, addMoney } from "../domain/money";
import { rate, monthlyRate } from "../domain/rates";
const costs = { principalPaise: money, feesPaise: money.default(0) };
const annual = { ...costs, nominalAnnualPercent: rate };
const periods = z.int().min(1).max(36500);
export const interestRequest = z.discriminatedUnion("method", [
  z.strictObject({
    ...annual,
    method: z.enum(["simple", "daily"]),
    days: periods,
    yearDays: z.union([z.literal(365), z.literal(360), z.literal(366)]),
  }),
  z.strictObject({
    ...annual,
    method: z.enum(["periodic", "compound"]),
    periods,
    periodsPerYear: z.int().min(1).max(366),
  }),
  z.strictObject({
    ...costs,
    method: z.literal("monthly"),
    monthlyPercent: rate,
    periods,
  }),
  z.strictObject({
    ...annual,
    method: z.literal("reducing"),
    principalPaymentsPaise: z.array(money).min(1).max(1200),
  }),
]);
export function interest(input: z.input<typeof interestRequest>) {
  const a = interestRequest.parse(input);
  const principal = new D(a.principalPaise);
  let amount = new D(0),
    effectiveAnnualPercent: number | null = null;
  const assumptions = [
    "Estimate only. Fees are separate and excluded from interest. No APR inference.",
  ];
  if ("days" in a) {
    amount = principal
      .mul(a.nominalAnnualPercent)
      .mul(a.days)
      .div(100 * a.yearDays);
    assumptions.push(
      "Constant principal, simple accrual for " +
        a.days +
        " days on a " +
        a.yearDays +
        " day basis.",
    );
  } else if (a.method === "reducing") {
    const r = monthlyRate(a.nominalAnnualPercent);
    let balance = principal;
    for (const payment of a.principalPaymentsPaise) {
      if (balance.lt(payment)) throw new RangeError("Payment exceeds balance");
      amount = amount.add(roundMoney(balance.mul(r)));
      balance = balance.minus(payment);
    }
    assumptions.push(
      "Monthly opening balance, principal paid at period end, interest rounded monthly.",
    );
  } else {
    const frequency = "monthly" === a.method ? 12 : a.periodsPerYear;
    const r =
      a.method === "monthly"
        ? new D(a.monthlyPercent).div(100)
        : new D(a.nominalAnnualPercent).div(100 * frequency);
    const factor = r.plus(1);
    amount =
      a.method === "compound"
        ? principal.mul(factor.pow(a.periods).minus(1))
        : principal.mul(r).mul(a.periods);
    effectiveAnnualPercent = factor
      .pow(frequency)
      .minus(1)
      .mul(100)
      .toDecimalPlaces(8)
      .toNumber();
    assumptions.push(
      frequency +
        " periods/year. Effective rate assumes reinvestment. Accrual: " +
        a.method +
        ".",
    );
  }
  const interestPaise = roundMoney(amount);
  return {
    method: a.method,
    interestPaise,
    feesPaise: a.feesPaise,
    costPaise: addMoney(interestPaise, a.feesPaise),
    effectiveAnnualPercent,
    assumptions,
  };
}
