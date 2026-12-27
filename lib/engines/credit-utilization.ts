import { z } from "zod";
import { accountsSchema, reviewAccounts } from "../domain/credit";
import { D, addMoney, money, percent } from "../domain/money";
export const utilizationRequest = z.strictObject({
  accounts: accountsSchema,
  targetPercent: z.number().min(0).max(100),
  repaymentPaise: money.default(0),
});
export function utilization(input: z.input<typeof utilizationRequest>) {
  const { accounts, targetPercent, repaymentPaise } =
    utilizationRequest.parse(input);
  const missing: string[] = [],
    warnings = reviewAccounts(accounts);
  let balance = 0,
    limit = 0,
    available = 0,
    over = 0;
  function metrics(outstanding: number, ceiling: number, payment?: number) {
    const target = new D(ceiling)
      .mul(targetPercent)
      .div(100)
      .floor()
      .toNumber();
    const requiredPaise = Math.max(0, outstanding - target);
    const applied = Math.min(payment ?? requiredPaise, outstanding);
    return {
      utilizationPercent: percent(outstanding, ceiling),
      requiredPaise,
      appliedPaise: applied,
      projectedPercent: percent(outstanding - applied, ceiling),
    };
  }
  const individual = [];
  for (const a of accounts) {
    if (a.creditFacilityType === "installment" || a.accountStatus === "closed")
      continue;
    if (a.creditFacilityType === "unknown" || a.accountStatus === "unknown") {
      missing.push(a.id + ": eligibility");
      continue;
    }
    if (a.accountStatus !== "active") continue;
    const b = a.outstandingBalancePaise,
      l = a.creditLimitPaise;
    if (b === null || l === null || l === 0) {
      missing.push(
        a.id +
          ": " +
          [
            b === null ? "balance" : "",
            l === null ? "limit" : l === 0 ? "zero limit" : "",
          ]
            .filter(Boolean)
            .join(", "),
      );
      individual.push({
        id: a.id,
        utilizationPercent: null,
        availablePaise: l === 0 && b !== null ? 0 : null,
        overLimitPaise: l === 0 ? b : null,
        requiredPaise: null,
        appliedPaise: null,
        projectedPercent: null,
      });
      continue;
    }
    const availablePaise = Math.max(0, l - b),
      overLimitPaise = Math.max(0, b - l);
    balance = addMoney(balance, b);
    limit = addMoney(limit, l);
    available = addMoney(available, availablePaise);
    over = addMoney(over, overLimitPaise);
    individual.push({
      id: a.id,
      availablePaise,
      overLimitPaise,
      ...metrics(b, l),
    });
  }
  return {
    individual,
    missing,
    warnings,
    complete: !missing.length && !warnings.length,
    targetPercent,
    availablePaise: limit ? available : null,
    overLimitPaise: limit ? over : null,
    combined: limit ? metrics(balance, limit, repaymentPaise) : null,
    assumptions: [
      "Active revolving accounts with positive known limits only. Per-account projection assumes the target payment. Combined projection uses the supplied portfolio payment.",
    ],
  };
}
