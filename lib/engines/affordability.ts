import {
  accountsSchema,
  financialProfile,
  expenseKeys,
  reviewAccounts,
  type FinancialProfile,
  type CreditAccount,
} from "../domain/credit";
import { addMoney, percent, subtractMoney } from "../domain/money";
export function affordability(
  profile: FinancialProfile,
  accounts: CreditAccount[],
) {
  const p = financialProfile.parse(profile),
    rows = accountsSchema.parse(accounts);
  if (rows.some((a) => a.userId !== p.userId))
    throw Error("Ownership mismatch");
  const missing: string[] = [],
    warnings = reviewAccounts(rows);
  const parts = expenseKeys.map((key) => p[key]);
  const itemized = parts.every((v) => v !== null) ? addMoney(...parts) : null;
  const essential = p.essentialExpensesPaise ?? itemized;
  if (
    itemized !== null &&
    p.essentialExpensesPaise !== null &&
    itemized !== essential
  )
    warnings.push("Expense representations disagree");
  let obligations = 0,
    minimum = 0,
    known = true,
    minimumKnown = true;
  for (const a of rows) {
    if (
      a.accountStatus === "closed" &&
      a.outstandingBalancePaise === 0 &&
      a.overdueAmountPaise === 0
    )
      continue;
    const card = a.creditFacilityType === "revolving";
    const due = card ? a.minimumDuePaise : a.emiAmountPaise;
    if (
      a.creditFacilityType === "unknown" ||
      !["individual", "joint"].includes(a.ownershipType) ||
      a.accountStatus === "unknown"
    ) {
      missing.push(a.id + ": liability unclear");
      known = false;
      if (a.creditFacilityType !== "installment") minimumKnown = false;
      continue;
    }
    if (card) {
      if (due === null) minimumKnown = false;
      else minimum = addMoney(minimum, due);
    }
    const overdue = a.overdueAmountPaise;
    const included = overdue === 0 ? 0 : a.overdueIncludedPaise;
    if (due === null || overdue === null || included === null) {
      known = false;
      missing.push(a.id + ": payment or overdue overlap");
      continue;
    }
    if (
      included > Math.min(due, overdue) ||
      (overdue === 0 && a.overdueIncludedPaise)
    ) {
      known = false;
      warnings.push(a.id + ": contradictory overdue overlap");
      continue;
    }
    obligations = addMoney(obligations, due, overdue - included);
  }
  const income = p.monthlyNetIncomePaise,
    discretionary = p.discretionaryExpensesPaise,
    reserve = p.emergencyReserveContributionPaise;
  if (income === null) missing.push("monthly income");
  if (essential === null) missing.push("essential expenses");
  if (discretionary === null) missing.push("discretionary expenses");
  if (reserve === null) missing.push("reserve allocation");
  const flow =
    known &&
    !warnings.length &&
    income !== null &&
    essential !== null &&
    discretionary !== null &&
    reserve !== null
      ? subtractMoney(
          income,
          addMoney(essential, discretionary, reserve, obligations),
        )
      : null;
  return {
    incomePaise: income,
    essentialPaise: essential,
    discretionaryPaise: discretionary,
    reservePaise: reserve,
    mandatoryPaise: known ? obligations : null,
    minimumRevolvingPaise: minimumKnown ? minimum : null,
    cashFlowPaise: flow,
    surplusPaise: flow === null ? null : Math.max(0, flow),
    deficitPaise: flow === null ? null : Math.max(0, -flow),
    shortfall: flow === null ? null : flow < 0,
    capacityPaise: flow === null ? null : Math.max(0, flow),
    dtiPercent: known && income !== null ? percent(obligations, income) : null,
    missing,
    warnings,
    complete: flow !== null,
    assumptions: [
      "Monthly net input is already normalized. Aggregate essential expenses take precedence and exclude debt payments. Joint liability counted in full. Overdue added only to extent excluded from dues.",
    ],
  };
}
