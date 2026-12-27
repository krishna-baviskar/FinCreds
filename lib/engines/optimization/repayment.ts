import {
  decisionRequest,
  strategies,
  type Decision,
  type Strategy,
} from "../../domain/decisions";
import { addMoney, D, roundMoney } from "../../domain/money";
import { anchoredMonth } from "../../domain/rates";
import { affordability } from "../affordability";
import { interest } from "../interest-calculator";
import {
  allocate,
  required,
  snapshot,
  effectiveRate,
  type Allocation,
  type Issue,
} from "./allocation";
const tradeoffs = {
  avalanche:
    "Prioritises known immediate borrowing cost. Unknown rates are skipped.",
  snowball: "Prioritises smaller balances. Interest may be higher.",
  "utilization-first":
    "Reduces over-limit balances and then the highest card ratios toward target before cost.",
  hybrid:
    "Protects obligations, then addresses over-limit balances before the selected objective.",
};
export const assumptions = [
  "Immediate payments on the reported balances. Each subsequent month charges interest on the prior post-payment balance before payment.",
  "No spending or new arrears. Stable monthly income and protected expenses. No prepayment fees unless explicitly restricted.",
  "Card minimums after month one use supplied percentages or the initial minimum-to-balance ratio. EMIs continue until payoff.",
  "Fixed monthly account fees apply to open balances. Rates are annual nominal, floating rates held constant except in stress tests.",
];
type Status = "valid" | "incomplete" | "invalid" | "infeasible";
type Month = {
  month: number;
  date: string;
  openingPaise: number;
  requiredPaise: number;
  additionalPaise: number;
  availablePaise: number;
  unusedPaise: number;
  interestPaise: number;
  feesPaise: number;
  closingPaise: number;
  utilization: ReturnType<typeof snapshot>;
  paidOff: number;
  cumulativeInterestPaise: number;
  cumulativePrincipalPaise: number;
  accounts: (Allocation & {
    interestPaise: number;
    feePaise: number;
    previousBalancePaise: number;
  })[];
};
export type Plan = {
  status: Status;
  strategy: Strategy;
  tradeoff: string;
  assumptions: string[];
  warnings: string[];
  errors: Issue[];
  allocations: Allocation[];
  months: Month[];
  budgetPaise: number;
  unusedPaise: number;
  additionalPaise: number;
  requiredPaise: number | null;
  capacityPaise: number | null;
  interestPaise: number | null;
  feesPaise: number | null;
  duration: number | null;
  paidOff: number;
  remainingOverduePaise: number | null;
  before: ReturnType<typeof snapshot>;
  after: ReturnType<typeof snapshot>;
  remainingPaise: number | null;
};
function blank(strategy: Strategy, budgetPaise: number): Plan {
  const empty = snapshot([], 0);
  return {
    strategy,
    tradeoff: tradeoffs[strategy],
    assumptions,
    status: "valid",
    warnings: [],
    errors: [],
    allocations: [],
    months: [],
    budgetPaise,
    unusedPaise: budgetPaise,
    additionalPaise: 0,
    requiredPaise: null,
    capacityPaise: null,
    interestPaise: null,
    feesPaise: null,
    duration: null,
    paidOff: 0,
    remainingOverduePaise: null,
    before: empty,
    after: empty,
    remainingPaise: null,
  };
}
function project(d: Decision): Plan {
  const p = blank(d.strategy, d.budgetPaise);
  const fail = (status: Status, code: string, accountId?: string) => {
    p.errors.push({ code, accountId });
    p.status = status;
    if (status === "invalid") {
      p.allocations = [];
      p.months = [];
      p.additionalPaise = 0;
      p.unusedPaise = d.budgetPaise;
    }
    return p;
  };
  const warn = (s: string) => {
    if (!p.warnings.includes(s)) p.warnings.push(s);
  };
  const initial = d.report.accounts;
  p.before = snapshot(initial, d.targetPercent);
  const reserve = d.profile.emergencyReserveContributionPaise;
  const profile = {
    ...d.profile,
    emergencyReserveContributionPaise:
      reserve === null ? null : Math.max(reserve, d.reserveFloorPaise),
  };
  const base = affordability(profile, initial);
  p.requiredPaise = base.mandatoryPaise;
  if (
    d.report.coverage !== "complete" ||
    !d.report.reportDate ||
    [d.report, d.profile, ...initial].some(
      (r) => r.verificationStatus === "requires-review",
    )
  )
    return fail("incomplete", "review-snapshot");
  p.capacityPaise = base.capacityPaise;
  if (initial.every((a) => a.overdueAmountPaise !== null))
    p.remainingOverduePaise = addMoney(
      ...initial.map((a) => a.overdueAmountPaise ?? 0),
    );
  if (d.borrowingForPayments)
    return fail("incomplete", "review-borrowing-dependence");
  if (base.shortfall) return fail("infeasible", "cash-flow-deficit");
  if (base.capacityPaise === null || base.mandatoryPaise === null)
    return fail("incomplete", "verify-required-inputs");
  const ceiling = addMoney(base.capacityPaise, base.mandatoryPaise);
  const total = d.budgetMode === "TOTAL_PAYMENT_BUDGET";
  if (!p.before.complete)
    warn("Incomplete utilisation data. Only known eligible limits contribute.");
  for (const a of initial) {
    const t = d.terms[a.id];
    if (a.outstandingBalancePaise === null)
      return fail("incomplete", "unknown-balance", a.id);
    if (
      (a.openedAt && a.openedAt > d.asOf) ||
      (a.closedAt && a.closedAt > d.asOf) ||
      (a.lastReportedAt && a.lastReportedAt > d.asOf)
    )
      return fail("incomplete", "inconsistent-dates", a.id);
    const due = required(a);
    if (due === null || due > a.outstandingBalancePaise || due < 0)
      return fail("incomplete", "verify-payable", a.id);
    if ((t?.scheduledPaise ?? 0) > due)
      return fail("incomplete", "scheduled-exceeds-due", a.id);
    if (a.outstandingBalancePaise && (!t || t.prepayment === "unknown"))
      warn(
        "Accounts without confirmed prepayment terms are excluded from extras.",
      );
    if (effectiveRate(a, d, 1) === null && a.outstandingBalancePaise)
      warn("Unknown interest rate. No complete cost estimate.");
    if (t?.monthlyFeePaise == null && a.outstandingBalancePaise)
      warn("Unknown monthly fees. Confirm lender costs.");
    if (a.interestRateType === "promotional")
      warn("Promotional cost ranking uses the rate in force for that period.");
  }
  let accounts = initial.map((a) => ({ ...a })),
    cumulative = 0,
    fees = 0;
  const principals = initial.map((a) => a.outstandingBalancePaise ?? 0);
  const original = addMoney(...principals);
  let last = original;
  for (let month = 1; month <= d.horizon; month++) {
    const previous = accounts.map((a) => a.outstandingBalancePaise ?? 0);
    const charges: {
      interestPaise: number;
      feePaise: number;
      previousBalancePaise: number;
    }[] = [];
    for (const [i, a] of accounts.entries()) {
      let dueInterest = 0,
        fee = 0;
      const b = previous[i],
        term = d.terms[a.id];
      if (month > 1 && b) {
        const annual = effectiveRate(a, d, month - 1);
        if (annual === null || term?.monthlyFeePaise == null) {
          warn(
            "Missing rate, promotional expiry or fee terms. Projection stopped before unknown charges.",
          );
          return fail("incomplete", "unknown-cost", a.id);
        }
        dueInterest = interest({
          principalPaise: b,
          nominalAnnualPercent: annual,
          method: "periodic",
          periods: 1,
          periodsPerYear: 12,
        }).interestPaise;
        fee = term.monthlyFeePaise;
      }
      charges.push({
        interestPaise: dueInterest,
        feePaise: fee,
        previousBalancePaise: b,
      });
      if (month === 1) continue;
      const balance = addMoney(b, dueInterest, fee);
      if (balance > 1e12) return fail("incomplete", "balance-limit", a.id);
      a.outstandingBalancePaise = balance;
      a.overdueAmountPaise = 0;
      a.overdueIncludedPaise = 0;
      if (a.creditFacilityType === "revolving") {
        const start = initial[i];
        const fraction =
          term?.minimumPercent != null
            ? new D(term.minimumPercent).div(100)
            : new D(start.minimumDuePaise ?? 0)
                .minus(start.overdueIncludedPaise ?? 0)
                .div(start.outstandingBalancePaise || 1);
        a.minimumDuePaise = Math.min(
          balance,
          roundMoney(fraction.mul(balance)),
        );
      } else
        a.emiAmountPaise =
          a.remainingTenureMonths !== null && month >= a.remainingTenureMonths
            ? balance
            : Math.min(balance, initial[i].emiAmountPaise ?? 0);
    }
    const mandatory = addMoney(...accounts.map((a) => required(a) ?? 0));
    if (mandatory > ceiling || (total && mandatory > d.budgetPaise))
      return fail("infeasible", "required-payments-exceed-funds");
    const requested = d.budgetPaise - (total ? mandatory : 0);
    const allowance = Math.min(ceiling - mandatory, requested);
    if (requested > allowance)
      warn(
        "Budget capped at affordable monthly capacity after protected expenses and reserve.",
      );
    const result = allocate(accounts, d, allowance, month);
    if (result.errors.length) {
      p.errors.push(...result.errors);
      return fail("invalid", "allocation-validation");
    }
    const rows = result.rows.map((row, i) => ({ ...row, ...charges[i] }));
    const extra = addMoney(...rows.map((r) => r.additionalPaise));
    const unused = requested - extra;
    const interestPaise = addMoney(...charges.map((c) => c.interestPaise)),
      feePaise = addMoney(...charges.map((c) => c.feePaise));
    accounts = accounts.map((a, i) => ({
      ...a,
      outstandingBalancePaise: rows[i].remainingPaise,
      overdueAmountPaise: 0,
      overdueIncludedPaise: 0,
    }));
    const closing = addMoney(...rows.map((r) => r.remainingPaise));
    if (closing !== addMoney(last, interestPaise, feePaise, -mandatory, -extra))
      return fail("invalid", "month-reconciliation");
    for (const [i, row] of rows.entries())
      principals[i] = Math.min(principals[i], row.remainingPaise);
    cumulative = addMoney(cumulative, interestPaise);
    fees = addMoney(fees, feePaise);
    const utilization = snapshot(accounts, d.targetPercent);
    const paidOff = accounts.filter(
      (a, i) =>
        initial[i].outstandingBalancePaise && a.outstandingBalancePaise === 0,
    ).length;
    p.months.push({
      month,
      date: anchoredMonth(d.asOf, month - 1),
      openingPaise: last,
      requiredPaise: mandatory,
      additionalPaise: extra,
      availablePaise: allowance,
      unusedPaise: unused,
      interestPaise,
      feesPaise: feePaise,
      closingPaise: closing,
      utilization,
      paidOff,
      cumulativeInterestPaise: cumulative,
      cumulativePrincipalPaise: original - addMoney(...principals),
      accounts: rows,
    });
    if (month === 1) {
      p.allocations = result.rows;
      p.additionalPaise = extra;
      p.unusedPaise = unused;
      p.after = utilization;
      p.remainingOverduePaise = 0;
    }
    if (month > 1 && closing >= last && closing > 0)
      warn(
        "Portfolio is not shrinking in at least one month. Check rates and required payments.",
      );
    if (
      rows.some(
        (r) =>
          r.previousBalancePaise > 0 &&
          r.remainingPaise > r.previousBalancePaise,
      )
    )
      warn("At least one balance grows after interest or fees.");
    p.paidOff = paidOff;
    p.remainingPaise = closing;
    if (!closing) {
      p.duration = original === 0 ? 0 : month;
      break;
    }
    last = closing;
  }
  p.interestPaise = cumulative;
  p.feesPaise = fees;
  if (
    p.warnings.some(
      (w) =>
        w.startsWith("Unknown") ||
        w.startsWith("Accounts without") ||
        w.startsWith("Incomplete utilisation"),
    )
  )
    p.status = "incomplete";
  if (
    p.status === "incomplete" &&
    p.warnings.some((w) => w.startsWith("Unknown interest"))
  )
    p.interestPaise = null;
  return p;
}
export function optimize(input: unknown): Plan {
  const parsed = decisionRequest.safeParse(input);
  if (!parsed.success)
    return {
      ...blank("hybrid", 0),
      status: "invalid",
      errors: parsed.error.issues.map((i) => ({
        code: "invalid-" + i.path.join("."),
      })),
    };
  try {
    return project(parsed.data);
  } catch {
    return {
      ...blank(parsed.data.strategy, parsed.data.budgetPaise),
      status: "invalid",
      errors: [{ code: "unsupported-arithmetic" }],
    };
  }
}
export function compare(input: unknown) {
  const valid = decisionRequest.parse(input);
  return strategies.map((strategy) => optimize({ ...valid, strategy }));
}
