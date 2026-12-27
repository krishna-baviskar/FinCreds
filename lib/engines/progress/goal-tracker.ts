import { addMoney, D } from "../../domain/money";
import type { Decision } from "../../domain/decisions";
import { protectedCash } from "../financial-stress/stress-detector";
import { snapshot } from "../optimization/allocation";
import { interest } from "../interest-calculator";
import type { Objective } from "../planning/model";
import { anchoredMonth } from "../../domain/rates";
export function progress(
  start: number | null,
  current: number | null,
  target: number,
  increasing: boolean,
) {
  if (start === null || current === null)
    return { raw: null, display: null, status: "requires-review" as const };
  const sign = increasing ? 1 : -1;
  const achieved = sign * (current - target) >= 0;
  const raw =
    sign * (target - start) <= 0
      ? achieved
        ? 100
        : 0
      : new D(current)
          .minus(start)
          .div(new D(target).minus(start))
          .mul(100)
          .toDecimalPlaces(4)
          .toNumber();
  return {
    raw,
    display: Math.min(100, Math.max(0, raw)),
    status: achieved
      ? "achieved"
      : sign * (current - start) < 0 || sign * (target - start) <= 0
        ? "at-risk"
        : raw === 0
          ? "not-started"
          : "in-progress",
  };
}
export function metrics(d: Decision) {
  const r = d.report,
    c = protectedCash(d),
    a = r.accounts,
    u = snapshot(a, d.targetPercent);
  const full = r.coverage === "complete" && !!r.reportDate;
  const balances = full && a.every((x) => x.outstandingBalancePaise !== null);
  const history = r.paymentHistory;
  let streak = 0;
  const tracked = a.filter((x) => x.accountStatus === "active");
  if (r.reportDate && tracked.length) {
    const known = new Set(
      history
        .filter((x) => x.paymentStatus === "paid-on-time" && !x.daysPastDue)
        .map((x) => x.accountId + "/" + x.reportingMonth),
    );
    for (let n = 0; n < 12; n++) {
      const m = anchoredMonth(r.reportDate, -n).slice(0, 7);
      if (!tracked.every((x) => known.has(x.id + "/" + m))) break;
      streak++;
    }
  }
  return {
    income: c.incomePaise,
    expenses: c.essentialPaise,
    discretionary: c.discretionaryPaise,
    contribution: c.reservePaise,
    mandatory: full ? c.mandatoryPaise : null,
    capacity: full ? c.capacityPaise : null,
    cash: full ? c.cashFlowPaise : null,
    reserve: d.profile.availableLiquidSavingsPaise,
    utilization: full && u.complete ? u.combined : null,
    debt: balances
      ? addMoney(...a.map((x) => x.outstandingBalancePaise!))
      : null,
    overdue:
      full && a.every((x) => x.overdueAmountPaise !== null)
        ? addMoney(...a.map((x) => x.overdueAmountPaise!))
        : null,
    interest:
      balances &&
      a.every((x) => !x.outstandingBalancePaise || x.interestRate !== null)
        ? addMoney(
            ...a.map((x) =>
              x.outstandingBalancePaise
                ? interest({
                    principalPaise: x.outstandingBalancePaise,
                    nominalAnnualPercent: x.interestRate!,
                    method: "periodic",
                    periods: 1,
                    periodsPerYear: 12,
                  }).interestPaise
                : 0,
            ),
          )
        : null,
    punctuality: full && history.length ? streak : null,
    accounts: a.map((x) => ({
      id: x.id,
      balance: x.outstandingBalancePaise,
      rate: x.interestRate,
      limit: x.creditLimitPaise,
      status: x.accountStatus,
      overdue: x.overdueAmountPaise,
      reference: x.maskedAccountReference,
      type: x.accountType,
    })),
    score: r.scoreRecord,
    reportId: r.id,
    reportDate: r.reportDate,
    bureau: r.bureau,
    source: r.source,
    profileDate: d.profile.updatedAt,
  };
}
export type Metrics = ReturnType<typeof metrics>;
export const increasing = (g: Objective) =>
  ["cash", "reserve", "punctuality"].includes(g.type);
export function value(m: Metrics, g: Objective) {
  return g.type === "payoff"
    ? (m.accounts.find((x) => x.id === g.account)?.balance ?? null)
    : m[g.type];
}
export function measure(m: Metrics, g: Objective, start: number | null) {
  return progress(start, value(m, g), g.target, increasing(g));
}
