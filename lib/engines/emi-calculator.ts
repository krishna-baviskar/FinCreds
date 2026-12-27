import { loanSchema, type Loan } from "../domain/rates";
import { amortize } from "./amortization";
export function emi(input: Loan) {
  // Equal monthly periods have no day-count dependency. Reuse schedule rounding.
  const plan = amortize({
    ...loanSchema.parse(input),
    firstPaymentDate: "2000-01-01",
  });
  return {
    principalPaise: plan.principalPaise,
    months: plan.months,
    emiPaise: plan.emiPaise,
    totalRepaymentPaise: plan.totalRepaymentPaise,
    totalInterestPaise: plan.totalInterestPaise,
    assumptions: plan.assumptions,
  };
}
