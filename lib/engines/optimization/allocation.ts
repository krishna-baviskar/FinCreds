import type { CreditAccount } from "../../domain/credit";
import type { Decision } from "../../domain/decisions";
import { addMoney, D, percent } from "../../domain/money";
import { utilization } from "../credit-utilization";
export type Issue = { code: string; accountId?: string };
export type Allocation = {
  accountId: string;
  openingPaise: number;
  requiredPaise: number;
  scheduledPaise: number;
  additionalPaise: number;
  remainingPaise: number;
  reasons: string[];
};
export function required(a: CreditAccount) {
  const due =
    a.creditFacilityType === "revolving" ? a.minimumDuePaise : a.emiAmountPaise;
  if (
    a.accountStatus === "closed" &&
    a.outstandingBalancePaise === 0 &&
    a.overdueAmountPaise === 0
  )
    return 0;
  if (
    due === null ||
    a.overdueAmountPaise === null ||
    (a.overdueAmountPaise > 0 && a.overdueIncludedPaise === null)
  )
    return null;
  return addMoney(due, a.overdueAmountPaise, -(a.overdueIncludedPaise ?? 0));
}
export function snapshot(accounts: CreditAccount[], targetPercent: number) {
  const result = utilization({ accounts, targetPercent });
  const known = result.individual.flatMap((i) =>
    i.utilizationPercent === null ? [] : [i.utilizationPercent],
  );
  return {
    combined: result.combined?.utilizationPercent ?? null,
    highest: known.length ? Math.max(...known) : null,
    complete: result.complete,
    individual: result.individual.map((i) => ({
      accountId: i.id,
      percent: i.utilizationPercent,
    })),
  };
}
export function effectiveRate(a: CreditAccount, d: Decision, month: number) {
  const t = d.terms[a.id];
  if (a.interestRateType === "promotional") {
    if (t?.promoMonths === undefined) return null;
    if (month > t.promoMonths) return t.postPromoRate ?? null;
  }
  return a.interestRate;
}
export function validateAllocations(
  accounts: CreditAccount[],
  d: Decision,
  rows: Allocation[],
  allowance: number,
  month: number,
) {
  const errors: Issue[] = [];
  const ids = new Set(rows.map((r) => r.accountId));
  if (ids.size !== accounts.length || rows.length !== accounts.length)
    errors.push({ code: "identity" });
  let used = 0;
  for (const a of accounts) {
    const row = rows.find((r) => r.accountId === a.id);
    if (!row) {
      errors.push({ code: "account", accountId: a.id });
      continue;
    }
    const values = [
      row.openingPaise,
      row.requiredPaise,
      row.additionalPaise,
      row.scheduledPaise,
      row.remainingPaise,
    ];
    if (
      values.some((n) => !Number.isSafeInteger(n) || n < 0) ||
      row.openingPaise !== a.outstandingBalancePaise ||
      row.remainingPaise !==
        row.openingPaise - row.requiredPaise - row.additionalPaise
    )
      errors.push({ code: "reconciliation", accountId: a.id });
    const t = d.terms[a.id];
    const scheduled = month === 1 ? (t?.scheduledPaise ?? 0) : 0;
    if (
      row.scheduledPaise !== scheduled ||
      row.requiredPaise !== required(a) ||
      scheduled > row.requiredPaise
    )
      errors.push({ code: "obligation", accountId: a.id });
    if (
      row.additionalPaise &&
      d.strategy === "avalanche" &&
      effectiveRate(a, d, month) === null
    )
      errors.push({ code: "unknown-rate", accountId: a.id });
    if (
      row.additionalPaise &&
      (t?.prepayment !== "allowed" || a.accountStatus !== "active")
    )
      errors.push({ code: "restricted", accountId: a.id });
    used += row.additionalPaise;
  }
  if (
    !Number.isSafeInteger(used) ||
    !Number.isSafeInteger(allowance) ||
    used > allowance ||
    allowance < 0 ||
    used +
      (d.budgetMode === "TOTAL_PAYMENT_BUDGET"
        ? addMoney(
            ...rows.map((r) =>
              Number.isSafeInteger(r.requiredPaise) ? r.requiredPaise : 0,
            ),
          )
        : 0) >
      d.budgetPaise
  )
    errors.push({ code: "budget" });
  return errors;
}
export function allocate(
  accounts: CreditAccount[],
  d: Decision,
  allowance: number,
  month: number,
) {
  const entries = accounts.map((a) => {
    const due = required(a),
      opening = a.outstandingBalancePaise;
    if (due === null || opening === null) throw Error("Missing obligation");
    const t = d.terms[a.id];
    const row: Allocation = {
      accountId: a.id,
      openingPaise: opening,
      requiredPaise: due,
      scheduledPaise: month === 1 ? (t?.scheduledPaise ?? 0) : 0,
      additionalPaise: 0,
      remainingPaise: opening - due,
      reasons: [],
    };
    if (due)
      row.reasons.push(
        "Protect the required payment including any uncovered arrears. Scheduled funds count within it.",
      );
    if (t?.prepayment !== "allowed")
      row.reasons.push("Extra repayment restricted or unconfirmed.");
    const rate = effectiveRate(a, d, month);
    const limit =
      a.creditFacilityType === "revolving" ? a.creditLimitPaise : null;
    return {
      row,
      rate,
      limit,
      fee: t?.monthlyFeePaise ?? null,
      eligible: a.accountStatus === "active" && t?.prepayment === "allowed",
    };
  });
  let left = allowance;
  const eligible = () =>
    entries.filter((e) => e.eligible && e.row.remainingPaise > 0);
  type Item = (typeof entries)[number];
  const tie = (a: Item, b: Item) =>
    a.row.accountId.localeCompare(b.row.accountId);
  function pay(e: Item, amount: number, why: string) {
    const n = Math.min(e.row.remainingPaise, left, amount);
    if (n <= 0) return;
    left -= n;
    e.row.remainingPaise -= n;
    e.row.additionalPaise += n;
    e.row.reasons.push(why);
  }
  // Compare this month's interest saved per paise. A fee disappears only on full payoff.
  function cost(e: Item) {
    if (e.rate === null) return new D(-1);
    return new D(e.rate).plus(
      e.fee !== null && e.row.remainingPaise <= left
        ? new D(e.fee).mul(1200).div(e.row.remainingPaise)
        : 0,
    );
  }
  const avalanche = () => {
    for (let i = 0; i < entries.length && left > 0; i++) {
      const e = eligible()
        .filter((x) => x.rate !== null)
        .sort((a, b) => cost(b).cmp(cost(a)) || tie(a, b))[0];
      if (!e) break;
      pay(
        e,
        left,
        "Highest comparable immediate cost including any avoidable monthly fee.",
      );
    }
  };
  const snowball = () => {
    for (const e of eligible().sort(
      (a, b) => a.row.remainingPaise - b.row.remainingPaise || tie(a, b),
    ))
      pay(e, left, "Smallest remaining eligible balance first.");
  };
  function cards(target: number, why: string) {
    const level = (e: Item) =>
      percent(e.row.remainingPaise, e.limit ?? 0) ?? -1;
    for (const e of eligible()
      .filter((e) => e.limit !== null && e.limit > 0)
      .sort(
        (a, b) => level(b) - level(a) || cost(b).cmp(cost(a)) || tie(a, b),
      )) {
      const floor = new D(e.limit ?? 0).mul(target).div(100).floor().toNumber();
      pay(e, e.row.remainingPaise - floor, why);
    }
  }
  if (d.strategy === "hybrid" || d.strategy === "utilization-first")
    cards(100, "Address over-limit revolving balances first.");
  const goal =
    d.strategy === "hybrid"
      ? d.preference
      : d.strategy === "utilization-first"
        ? "utilization"
        : d.strategy === "snowball"
          ? "smallest"
          : "interest";
  if (goal === "smallest") snowball();
  else {
    if (goal === "utilization" || goal === "balanced")
      cards(
        goal === "balanced"
          ? Math.max(d.thresholds[1], d.targetPercent)
          : d.targetPercent,
        "Reduce the highest starting utilisation toward the selected planning band.",
      );
    avalanche();
  }
  const rows = entries.map((e) => e.row);
  return {
    rows,
    unused: left,
    errors: validateAllocations(accounts, d, rows, allowance, month),
  };
}
