import type { Result } from "../simulation/financial-simulator";
import type { Scenario } from "../simulation/events";
import { emi } from "../emi-calculator";
import { addMoney } from "../../domain/money";
export function costs(b: Result, r: Result, p: Scenario) {
  if (
    !b.summary ||
    !r.summary ||
    [b, r].some((x) => x.status === "incomplete") ||
    r.rejected.length
  )
    return null;
  let savings = 0,
    breakEven: string | null = null;
  const path = r.months.map((m, i) => {
    const base = b.months[i];
    savings = addMoney(savings, base.interest, base.fees, -m.interest, -m.fees);
    if (!breakEven && savings > 0) breakEven = m.date;
    return {
      date: m.date,
      savings,
      paymentChange: m.mandatory - base.mandatory,
      cashChange: m.cash - base.cash,
    };
  });
  const contracts = p.actions.flatMap((a, i) => {
    if (!a.enabled || !r.executed.some((e) => e.id === a.id)) return [];
    const index = r.months.findIndex(
      (m) => m.date.slice(0, 7) === a.date.slice(0, 7),
    );
    const account =
      a.type === "prepay"
        ? a.account
        : "eeeeeeee-eeee-4eee-8eee-" + String(i + 1).padStart(12, "0");
    const rows = r.months
      .slice(index)
      .map((m) => m.accounts.find((x) => x.id === account));
    const current = rows[0],
      next = rows[1],
      end = rows.findIndex((x) => x?.balance === 0);
    if (
      !current ||
      !["transfer", "prepay", "borrow", "consolidate"].includes(a.type)
    )
      return [];
    const schedule =
      a.type === "borrow" || a.type === "consolidate"
        ? emi({
            principalPaise: a.principal,
            months: a.months,
            nominalAnnualPercent: a.rate,
          })
        : null;
    const existing =
      a.type === "consolidate"
        ? b.months[index].accounts
            .filter((x) => a.accounts.includes(x.id))
            .reduce((n, x) => n + x.due, 0)
        : null;
    const fee =
      "fee" in a
        ? a.fee +
          (a.type === "transfer"
            ? a.tax
            : a.type === "consolidate"
              ? a.other + a.foreclosure
              : 0)
        : 0;
    return [
      {
        id: a.id,
        account,
        type: a.type,
        principal: current.balance,
        existingDue: existing,
        emi: current.emi ?? next?.due,
        months: end < 0 ? null : end,
        fee,
        contractInterest: schedule?.totalInterestPaise,
        fullContractCost: schedule
          ? addMoney(schedule.totalInterestPaise, fee)
          : null,
        promoBalance: a.type === "transfer" ? rows[a.promo]?.balance : null,
        postPromoInterest:
          a.type === "transfer"
            ? rows
                .slice(a.promo + 1)
                .reduce((s, x) => s + (x?.interest ?? 0), 0)
            : null,
      },
    ];
  });
  const interestSaving = b.summary.interest - r.summary.interest;
  return {
    contracts,
    path,
    interestSaving,
    netSaving: savings,
    breakEven,
    lowerPaymentHigherCost:
      path.some((x) => x.paymentChange < 0) && savings < 0,
    feesOffset: interestSaving > 0 && savings <= 0,
    unaffordable: r.status === "shortfall",
    scope:
      "Portfolio over selected horizon. First positive cumulative saving can reverse. Contract cost assumes scheduled payments.",
  };
}
