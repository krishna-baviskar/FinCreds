import { z } from "zod";
import { addMoney, money, D, roundMoney } from "../domain/money";
import { date, loanSchema, monthlyRate, anchoredMonth } from "../domain/rates";
export const amortizationRequest = loanSchema.extend({
  firstPaymentDate: date,
  extraPaise: money.default(0),
  feePaise: money.default(0),
  prepayment: z.enum(["unrestricted", "restricted"]).default("unrestricted"),
});
type ScheduleInput = z.input<typeof amortizationRequest>;
function payment(p: number, months: number, r: InstanceType<typeof D>) {
  if (r.isZero()) return roundMoney(new D(p).div(months));
  const factor = r.plus(1).pow(months);
  return roundMoney(new D(p).mul(r).mul(factor).div(factor.minus(1)));
}
export function amortize(input: ScheduleInput) {
  const a = amortizationRequest.parse(input);
  if (a.extraPaise && a.prepayment === "restricted")
    throw new RangeError("Unsupported prepayment terms");
  const r = monthlyRate(a.nominalAnnualPercent);
  const emiPaise = payment(a.principalPaise, a.months, r);
  const deferredPrincipal =
    a.principalPaise > 0 &&
    a.months > 1 &&
    emiPaise <= roundMoney(r.mul(a.principalPaise)) &&
    !a.extraPaise;
  const rows = [];
  let balance = a.principalPaise,
    totalInterestPaise = 0,
    totalFeesPaise = 0;
  for (let i = 1; i <= a.months && balance > 0; i++) {
    const openingBalancePaise = balance;
    const interestPaise = roundMoney(r.mul(balance));
    const principalPaise =
      i === a.months
        ? balance
        : Math.min(balance, Math.max(0, emiPaise - interestPaise));
    const additionalPrincipalPaise = Math.min(
      balance - principalPaise,
      a.extraPaise,
    );
    balance -= principalPaise + additionalPrincipalPaise;
    totalInterestPaise = addMoney(totalInterestPaise, interestPaise);
    totalFeesPaise = addMoney(totalFeesPaise, a.feePaise);
    rows.push({
      installment: i,
      paymentDate: anchoredMonth(a.firstPaymentDate, i - 1),
      openingBalancePaise,
      scheduledPaymentPaise: addMoney(principalPaise, interestPaise),
      interestPaise,
      principalPaise,
      additionalPrincipalPaise,
      feePaise: a.feePaise,
      closingBalancePaise: balance,
      cumulativeInterestPaise: totalInterestPaise,
      cumulativePrincipalPaise: a.principalPaise - balance,
    });
  }
  return {
    principalPaise: a.principalPaise,
    months: a.months,
    emiPaise,
    rows,
    totalInterestPaise,
    totalPrincipalPaise: a.principalPaise - balance,
    totalFeesPaise,
    totalRepaymentPaise: addMoney(
      a.principalPaise,
      totalInterestPaise,
      totalFeesPaise,
    ),
    assumptions: [
      ...(deferredPrincipal
        ? [
            "Rounded installments cover interest only. All principal is due in the final payment.",
          ]
        : []),
      "Estimate only. Fixed nominal annual rate divided by twelve. Monthly end-of-period payments.",
      "Fees per actual installment. Recurring extra goes to principal after scheduled payment. Final installment reconciles rounding.",
    ],
  };
}
