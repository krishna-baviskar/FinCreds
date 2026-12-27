import { decisionRequest, type Decision } from "../../domain/decisions";
import { anchoredMonth } from "../../domain/rates";
import { addMoney as sum, D, percent, roundMoney } from "../../domain/money";
import type { CreditAccount } from "../../domain/credit";
import { emi } from "../emi-calculator";
import { interest } from "../interest-calculator";
import { protectedCash, stressTest } from "../financial-stress/stress-detector";
import { readiness } from "../loan-readiness";
import {
  allocate,
  required,
  effectiveRate,
  snapshot,
} from "../optimization/allocation";
import {
  scenario,
  schedule,
  stage,
  type Scenario,
  type Action,
} from "./events";
export const engine = "4.0.0";
export const assumptions = [
  "INR paise, calendar months in India. First settlement uses reported dues. Later months charge nominal annual rate / 12 on prior closing debt.",
  "Monthly account fees on carried balances. Cash fees paid separately. No purchases or financing beyond explicit events.",
  "Monthly surplus is not carried. Reserve withdrawals require actual savings. Loan proceeds fund external purchases or replace selected liabilities.",
  "Confirm lender permissions, rate changes and settlement fees. Limits are hypothetical and do not erase debt. Delays are risk tests only.",
];
const balance = (a: CreditAccount) => {
  if (a.outstandingBalancePaise === null) throw Error("Missing balance");
  return a.outstandingBalancePaise;
};
const debt = (rows: CreditAccount[]) => sum(...rows.map(balance));
const card = (a: CreditAccount) => a.creditFacilityType === "revolving";
export function twin(input: unknown, source: "DEMO" | "ACTUAL") {
  const data = decisionRequest.parse(input),
    r = data.report,
    cash = protectedCash(data);
  const missing = [...cash.missing, ...cash.warnings];
  if (
    !r.reportDate ||
    r.coverage !== "complete" ||
    [r, data.profile, ...r.accounts].some(
      (x) => x.verificationStatus === "requires-review",
    )
  )
    missing.push("Confirm report coverage and verification");
  for (const a of r.accounts) {
    const b = a.outstandingBalancePaise,
      due = required(a),
      t = data.terms[a.id];
    if (
      b === null ||
      due === null ||
      due > b ||
      (t?.scheduledPaise ?? 0) > due ||
      !["active", "closed"].includes(a.accountStatus) ||
      (a.openedAt && a.openedAt > data.asOf) ||
      (a.lastReportedAt && a.lastReportedAt > data.asOf)
    )
      missing.push(a.id + " check balance, status or obligation");
    if (b && (effectiveRate(a, data, 1) === null || t?.monthlyFeePaise == null))
      missing.push(a.id + " missing interest or fee");
    if (card(a) && a.accountStatus === "active" && !a.creditLimitPaise)
      missing.push(a.id + " missing limit");
  }
  return {
    id: [r.id, r.updatedAt, data.profile.updatedAt, data.asOf].join("/"),
    userId: r.userId,
    reportIds: [r.id],
    asOf: data.asOf,
    source,
    engine,
    schema: 1,
    data,
    cash,
    missing,
    initialDebt: r.accounts.some((a) => a.outstandingBalancePaise === null)
      ? null
      : debt(r.accounts),
    usage: snapshot(r.accounts, data.targetPercent),
    stress: stressTest(data),
  };
}
export type FinancialDigitalTwin = ReturnType<typeof twin>;
type RecordEntry = {
  date: string;
  id: string;
  type: string;
  reason: string;
  applied?: number;
};
type Period = {
  date: string;
  opening: number;
  income: number;
  essential: number;
  discretionary: number;
  contribution: number;
  reserve: number | null;
  withdrawal: number;
  mandatory: number;
  paid: number;
  extra: number;
  interest: number;
  fees: number;
  financedFees: number;
  spending: number;
  borrowed: number;
  debt: number;
  cash: number;
  overdue: number;
  dti: number | null;
  combined: number | null;
  highest: number | null;
  principal: number;
  cumulativeInterest: number;
  accounts: {
    id: string;
    balance: number;
    limit: number | null;
    available: number | null;
    ratio: number | null;
    due: number;
    paid: number;
    extra: number;
    interest: number;
    closed: boolean;
    rate: number | null;
    emi: number | null;
  }[];
};
export function simulate(t: FinancialDigitalTwin, input: unknown) {
  const p = scenario.parse(input),
    { events, outside } = schedule(t.asOf, p);
  const d: Decision = structuredClone(t.data),
    rows = d.report.accounts,
    original = structuredClone(rows);
  const months: Period[] = [],
    executed: RecordEntry[] = [],
    rejected: RecordEntry[] = [],
    warnings = new Set<string>(),
    issues = [...t.missing],
    loans: ReturnType<typeof readiness>[] = [];
  const log = (e: Action, reason: string, ok = false, applied?: number) =>
    (ok ? executed : rejected).push({
      date: e.date,
      id: e.id,
      type: e.type,
      reason,
      applied,
    });
  outside.forEach((e) => log(e, "Outside projection"));
  const start = new Map(rows.map((a) => [a.id, 0])),
    fixed = new Map<string, number>(),
    closed: Record<string, string> = {},
    principal = new Map(
      rows.map((a) => [a.id, a.outstandingBalancePaise ?? 0]),
    );
  let reserve = d.profile.availableLiquidSavingsPaise,
    strategy = p.strategy,
    cumulativeInterest = 0,
    deficit = false;
  const active = (id: string) =>
    rows.find((a) => a.id === id && a.accountStatus === "active");
  const rules: Action[] = [];
  try {
    for (let i = 0; i < p.horizon && !issues.length; i++) {
      const date = anchoredMonth(t.asOf, i),
        key = date.slice(0, 7),
        batch = events.filter((a) => a.date.startsWith(key));
      const opening = debt(rows),
        charges = new Map<string, number>(),
        delayed = new Set<string>(),
        fresh = new Set<string>();
      let interestDue = 0,
        financedFees = 0,
        fees = 0,
        spending = 0,
        borrowed = 0,
        withdrawal = 0,
        extra = 0,
        paid = 0,
        mandatory = 0,
        repaid = 0;
      let income = t.cash.incomePaise!,
        essential = t.cash.essentialPaise!,
        discretionary = t.cash.discretionaryPaise!,
        contribution = t.cash.reservePaise!;
      const rates = new Map(
        rows.map((a) => [
          a.id,
          effectiveRate(a, d, Math.max(1, i - (start.get(a.id) ?? 0))),
        ]),
      );
      for (const e of [...rules, ...batch.filter((e) => stage(e) === 1)]) {
        const prior = rules.includes(e);
        if ("until" in e && e.until && e.until.slice(0, 7) <= key) {
          if (!prior) log(e, "Recovery within same month");
          continue;
        }
        const a = "account" in e && e.account ? active(e.account) : undefined;
        let keep = false;
        if (e.type === "rate") {
          if (!a) {
            if (!prior) log(e, "Unavailable account");
            continue;
          }
          rates.set(a.id, e.rate);
          keep = true;
        } else if (e.type === "strategy") strategy = e.strategy;
        else if (e.type === "withdraw") {
          if (reserve === null || reserve < e.amount) {
            log(e, "Insufficient confirmed reserves");
            continue;
          }
          reserve -= e.amount;
          withdrawal += e.amount;
        } else if (e.type === "unexpected") essential += e.amount;
        else if (e.type === "discretionary") {
          discretionary = e.amount;
          keep = true;
        } else if (e.type === "reserve") {
          if (e.amount < d.reserveFloorPaise) {
            log(e, "Below reserve floor");
            continue;
          }
          contribution = e.amount;
          keep = true;
        } else if (e.type === "limitUp" || e.type === "limitDown") {
          if (
            !a ||
            !card(a) ||
            !a.creditLimitPaise ||
            (e.type === "limitDown" && a.creditLimitPaise <= e.amount)
          ) {
            log(e, "Invalid revolving limit");
            continue;
          }
          a.creditLimitPaise += e.type === "limitUp" ? e.amount : -e.amount;
          warnings.add(
            "Hypothetical limit change requires lender approval and does not reduce debt.",
          );
        } else if (
          e.type === "incomeDown" ||
          e.type === "incomeUp" ||
          e.type === "essentialUp" ||
          e.type === "essentialDown"
        ) {
          const salary = e.type.startsWith("income"),
            before = salary ? income : essential;
          const change =
            e.amount ?? roundMoney(new D(before).mul(e.percent!).div(100));
          const next = before + (e.type.endsWith("Down") ? -change : change);
          if (next < 0) {
            if (!prior) log(e, "Negative income or expense");
            else issues.push("Overlapping shocks exceed income or expense");
            continue;
          }
          if (salary) income = next;
          else essential = next;
          keep = true;
        }
        if (!prior) {
          if (keep) rules.push(e);
          log(e, "Monthly assumption applied", true);
        }
      }
      if (issues.length) break;
      for (const a of rows) {
        if (!i || !balance(a)) continue;
        const rate = rates.get(a.id),
          fee = d.terms[a.id]?.monthlyFeePaise;
        if (rate == null || fee == null) {
          issues.push(a.id + " unknown future cost");
          break;
        }
        const charge = interest({
          principalPaise: balance(a),
          nominalAnnualPercent: rate,
          method: "periodic",
          periods: 1,
          periodsPerYear: 12,
        }).interestPaise;
        charges.set(a.id, charge);
        interestDue += charge;
        financedFees += fee;
        a.outstandingBalancePaise = sum(balance(a), charge, fee);
      }
      if (issues.length) break;
      for (const e of batch.filter((a) => stage(a) === 2)) {
        const a = "account" in e && e.account ? active(e.account) : undefined;
        if (e.type === "delay") {
          if (!p.risk || !a || delayed.has(a.id)) {
            log(e, "Requires risk mode and active account");
            continue;
          }
          delayed.add(a.id);
          warnings.add("Delayed payments may incur unmodelled charges.");
        } else if (e.type === "spend") {
          if (
            !a ||
            !card(a) ||
            !a.creditLimitPaise ||
            (!original.find((x) => x.id === a.id)?.outstandingBalancePaise &&
              d.terms[a.id]?.minimumPercent == null) ||
            balance(a) + e.amount > a.creditLimitPaise ||
            effectiveRate(a, d, i + 1) === null ||
            d.terms[a.id]?.monthlyFeePaise == null
          ) {
            log(e, "Check credit available and terms");
            continue;
          }
          a.outstandingBalancePaise = balance(a) + e.amount;
          spending += e.amount;
          principal.set(a.id, (principal.get(a.id) ?? 0) + e.amount);
        } else if (
          e.type === "transfer" ||
          e.type === "borrow" ||
          e.type === "consolidate"
        ) {
          const transfer = e.type === "transfer",
            amount = transfer ? e.amount : e.principal;
          const ids =
            e.type === "consolidate" ? e.accounts : transfer ? [e.account] : [];
          const selected = rows.filter((x) => ids.includes(x.id));
          if (
            rows.length >= 100 ||
            selected.length !== ids.length ||
            selected.some(
              (x) =>
                !active(x.id) ||
                !balance(x) ||
                d.terms[x.id]?.prepayment !== "allowed" ||
                delayed.has(x.id),
            ) ||
            (transfer &&
              (!a ||
                !card(a) ||
                amount > balance(a) ||
                amount > e.limit ||
                e.after === null)) ||
            (e.type === "consolidate" && amount !== debt(selected))
          ) {
            log(
              e,
              "Check settlement principal, eligibility, limit, rate and account count",
            );
            continue;
          }
          const id =
            "eeeeeeee-eeee-4eee-8eee-" +
            String(p.actions.findIndex((x) => x.id === e.id) + 1).padStart(
              12,
              "0",
            );
          if (rows.some((x) => x.id === id) || !rows.length) {
            log(e, "Account identity unavailable");
            continue;
          }
          const terms = {
            principalPaise: amount,
            nominalAnnualPercent: e.rate,
            months: transfer ? 1 : e.months,
          };
          const payment = transfer ? e.payment : emi(terms).emiPaise;
          if (e.type === "borrow") {
            borrowed += amount;
            loans.push(readiness({ ...t.data, proposed: terms }));
          }
          for (const x of selected) {
            x.outstandingBalancePaise = transfer ? balance(x) - amount : 0;
            principal.set(x.id, Math.min(balance(x), principal.get(x.id) ?? 0));
            x.overdueAmountPaise = Math.min(
              balance(x),
              x.overdueAmountPaise ?? 0,
            );
            x.overdueIncludedPaise = Math.min(
              x.overdueAmountPaise,
              x.overdueIncludedPaise ?? 0,
            );
          }
          fees +=
            e.fee +
            (transfer
              ? e.tax
              : e.type === "consolidate"
                ? e.foreclosure + e.other
                : 0);
          const next: CreditAccount = {
            ...rows[0],
            id,
            accountStatus: "active",
            openedAt: e.date,
            closedAt: null,
            lenderName: null,
            maskedAccountReference: null,
            ownershipType: "individual",
            accountType: transfer
              ? "credit-card"
              : e.type === "borrow"
                ? e.kind
                : "personal-loan",
            creditFacilityType: transfer ? "revolving" : "installment",
            creditLimitPaise: transfer ? e.limit : null,
            sanctionedAmountPaise: amount,
            outstandingBalancePaise: amount,
            overdueAmountPaise: 0,
            overdueIncludedPaise: 0,
            daysPastDue: 0,
            nextDueDate: null,
            lastReportedAt: null,
            interestRate: e.rate,
            interestRateType: transfer ? "promotional" : "fixed",
            remainingTenureMonths: transfer ? null : e.months,
            minimumDuePaise: transfer ? payment : null,
            emiAmountPaise: transfer ? null : payment,
          };
          rows.push(next);
          fresh.add(id);
          principal.set(id, amount);
          start.set(id, i);
          rates.set(id, e.rate);
          if (transfer) fixed.set(id, payment);
          d.terms[id] = {
            prepayment: "restricted",
            monthlyFeePaise: 0,
            minimumPercent: null,
            scheduledPaise: 0,
            ...(transfer
              ? { promoMonths: e.promo, postPromoRate: e.after! }
              : {}),
          };
        }
        log(e, "Applied before settlement", true);
      }

      const details = rows.map((a, j) => {
        const b = balance(a),
          o = original[j],
          term = d.terms[a.id];
        let due = 0;
        if (b && !fresh.has(a.id)) {
          if (!i) due = Math.min(b, required(a)!);
          else {
            let regular = a.emiAmountPaise ?? 0;
            if (card(a)) {
              const fraction =
                term?.minimumPercent != null
                  ? new D(term.minimumPercent).div(100)
                  : new D(o?.minimumDuePaise ?? 0)
                      .minus(o?.overdueIncludedPaise ?? 0)
                      .div(o?.outstandingBalancePaise || 1);
              regular = fixed.get(a.id) ?? roundMoney(fraction.mul(b));
            } else if (
              a.remainingTenureMonths !== null &&
              a.remainingTenureMonths <= 1
            )
              regular = b;
            due = Math.min(b, regular + (a.overdueAmountPaise ?? 0));
          }
          if (!card(a) && a.remainingTenureMonths !== null)
            a.remainingTenureMonths = Math.max(0, a.remainingTenureMonths - 1);
        }
        mandatory += due;
        return {
          id: a.id,
          due,
          paid: 0,
          extra: 0,
          interest: charges.get(a.id) ?? 0,
        };
      });
      const available = income + withdrawal - essential - discretionary - fees;
      let funds = Math.max(0, available);
      for (const [j, a] of rows.entries()) {
        const item = details[j],
          n = delayed.has(a.id) ? 0 : Math.min(item.due, funds);
        funds -= n;
        paid += n;
        item.paid = n;
        a.outstandingBalancePaise = balance(a) - n;
        a.overdueAmountPaise = item.due - n;
        a.overdueIncludedPaise = 0;
      }
      const overdue = mandatory - paid;
      const saved = Math.min(contribution, funds);
      if (reserve !== null) reserve += saved;
      let room = overdue ? 0 : funds - saved;
      const pay = (j: number, n: number) => {
        const a = rows[j];
        a.outstandingBalancePaise = balance(a) - n;
        details[j].extra += n;
        extra += n;
        room -= n;
      };
      for (const e of batch.filter((e) => stage(e) >= 3)) {
        const a = "account" in e && e.account ? active(e.account) : undefined;
        if (e.type === "close") {
          if (!a || balance(a)) {
            log(e, "Only active zero balances can close");
            continue;
          }
          a.accountStatus = "closed";
          a.closedAt = e.date;
          closed[a.id] = e.date;
          log(e, "Closed", true);
          continue;
        }
        if (e.type !== "pay" && e.type !== "monthly" && e.type !== "prepay")
          continue;
        if (
          e.frequency === "monthly" &&
          (a ? balance(a) === 0 : !e.account && !debt(rows))
        ) {
          log(e, "No remaining debt. Nothing collected.", true, 0);
          continue;
        }
        const fee = e.type === "prepay" ? e.fee : 0;
        const cap = Math.min(e.amount, room - fee);
        if (cap <= 0) {
          log(e, "No uncommitted cash");
          continue;
        }
        let applied = 0;
        if (e.account) {
          if (
            !a ||
            !balance(a) ||
            d.terms[a.id]?.prepayment !== "allowed" ||
            (e.type === "prepay" &&
              (card(a) ||
                (e.option === "emi" &&
                  (!a.remainingTenureMonths || rates.get(a.id) == null))))
          ) {
            log(e, "Check eligibility, remaining balance and tenure");
            continue;
          }
          applied = Math.min(cap, balance(a));
          pay(rows.indexOf(a), applied);
          fees += fee;
          room -= fee;
          if (e.type === "prepay" && e.option === "emi")
            a.emiAmountPaise = balance(a)
              ? emi({
                  principalPaise: balance(a),
                  months: a.remainingTenureMonths!,
                  nominalAnnualPercent: rates.get(a.id)!,
                }).emiPaise
              : 0;
        } else {
          const eligible = rows.map((x) => ({
            ...x,
            minimumDuePaise: 0,
            emiAmountPaise: 0,
            interestRate: rates.get(x.id) ?? null,
            interestRateType: "fixed" as const,
          }));
          const allocation = allocate(
            eligible,
            {
              ...d,
              strategy,
              budgetMode: "ADDITIONAL_PAYMENT_BUDGET",
              budgetPaise: cap,
            },
            cap,
            2,
          );
          if (allocation.errors.length) throw Error("Allocation invariant");
          allocation.rows.forEach((r, j) => pay(j, r.additionalPaise));
          applied = cap - allocation.unused;
        }
        if (!applied) log(e, "No eligible debt");
        else {
          if (applied < e.amount)
            warnings.add("Payment capped at cash or eligible debt.");
          log(e, applied < e.amount ? "Capped" : "Paid", true, applied);
        }
      }
      const cash =
        income +
        withdrawal -
        essential -
        discretionary -
        contribution -
        mandatory -
        extra -
        fees;
      if (cash < 0 || overdue) {
        deficit = true;
        warnings.add("Unfunded commitments. Unpaid dues carry forward.");
      }
      const usage = snapshot(rows, d.targetPercent),
        closing = debt(rows);
      if (closing > opening + spending + borrowed)
        warnings.add("Charges exceed repayments in at least one month.");
      if (!usage.complete) warnings.add("Incomplete utilisation");
      const accounts = rows.map((a, j) => {
        const b = balance(a),
          prev = principal.get(a.id)!,
          limit =
            card(a) && a.accountStatus === "active" ? a.creditLimitPaise : null;
        repaid += Math.max(0, prev - b);
        principal.set(a.id, Math.min(prev, b));
        return {
          ...details[j],
          balance: b,
          limit,
          available: limit === null ? null : Math.max(0, limit - b),
          ratio: limit ? percent(b, limit) : null,
          closed: a.accountStatus === "closed",
          rate: rates.get(a.id) ?? null,
          emi: a.emiAmountPaise,
        };
      });
      if (
        closing !==
          sum(
            opening,
            interestDue,
            financedFees,
            spending,
            borrowed,
            -paid,
            -extra,
          ) ||
        accounts.some(
          (a) =>
            a.balance < 0 ||
            a.paid > a.due ||
            a.extra < 0 ||
            (a.closed && a.balance > 0),
        ) ||
        sum(...accounts.map((a) => a.paid)) !== paid ||
        sum(...accounts.map((a) => a.extra)) !== extra ||
        sum(...accounts.map((a) => a.due)) !== mandatory ||
        (reserve !== null && !Number.isSafeInteger(reserve)) ||
        (extra > 0 && (cash < 0 || overdue > 0)) ||
        paid + extra >
          Math.max(0, income + withdrawal - essential - discretionary - fees) ||
        !Number.isSafeInteger(cash)
      )
        throw Error("Reconciliation");
      cumulativeInterest = sum(cumulativeInterest, interestDue);
      months.push({
        date,
        opening,
        income,
        essential,
        discretionary,
        contribution: saved,
        reserve,
        withdrawal,
        mandatory,
        paid,
        extra,
        interest: interestDue,
        fees: fees + financedFees,
        financedFees,
        spending,
        borrowed,
        debt: closing,
        cash,
        overdue,
        dti: percent(mandatory, income),
        combined: usage.combined,
        highest: usage.highest,
        principal: repaid,
        cumulativeInterest,
        accounts,
      });
    }
  } catch {
    issues.push("Unsupported arithmetic or reconciliation failure");
  }
  if (!issues.length) {
    const signature = (a: { id: string; date: string }) => a.id + "/" + a.date;
    const expected = [...events, ...outside].map(signature).sort();
    const actual = [...executed, ...rejected].map(signature).sort();
    if (
      expected.length !== actual.length ||
      expected.some((e, i) => actual[i] !== e)
    )
      issues.push("Event identity or timing mismatch");
  }
  const recovery =
    months.find(
      (m, i) =>
        m.cash >= 0 &&
        !m.overdue &&
        i > 0 &&
        (months[i - 1].cash < 0 || months[i - 1].overdue > 0),
    )?.date ?? null;
  const last = months.at(-1);
  const total = (f: (m: Period) => number) => {
    try {
      return sum(...months.map(f));
    } catch {
      issues.push("Cumulative monetary limit exceeded");
      return null;
    }
  };
  const duration =
    last?.debt === 0
      ? months.map((m) => m.debt > 0).lastIndexOf(true) + 2
      : null;
  const summary = last
    ? {
        debt: last.debt,
        interest: cumulativeInterest,
        fees: total((m) => m.fees),
        payments: total((m) => m.paid + m.extra + m.fees - m.financedFees),
        principal: total((m) => m.principal),
        funding: total((m) => Math.max(0, -m.cash)),
        combined: last.combined,
        highest: last.highest,
        cash: last.cash,
        mandatory: last.mandatory,
        cleared: last.accounts.filter(
          (a) =>
            !a.balance && original.some((o) => o.id === a.id && balance(o)),
        ).length,
        duration: duration === 1 && !t.initialDebt ? 0 : duration,
      }
    : null;
  return {
    name: p.name,
    engine,
    source: "SIMULATED",
    status: issues.length
      ? "incomplete"
      : deficit
        ? "shortfall"
        : rejected.length
          ? "review"
          : "valid",
    issues,
    warnings: [...warnings],
    months,
    summary,
    executed,
    rejected,
    closed,
    loans,
    recovery,
  };
}
export type Result = ReturnType<typeof simulate>;
export function comparePlans(t: FinancialDigitalTwin, plans: Scenario[]) {
  if (
    !plans.length ||
    plans.length > 4 ||
    plans.some((p) => p.horizon !== plans[0].horizon)
  )
    throw Error("Use one to four plans with the same horizon");
  const baseline = simulate(t, {
    name: "Baseline",
    actions: [],
    horizon: plans[0].horizon,
  });
  const proposals = plans.map((p) => {
    const run = simulate(t, p),
      a = baseline.summary,
      b = run.summary;
    const delta: Record<string, number | null> = {};
    if (
      a &&
      b &&
      run.status !== "incomplete" &&
      baseline.status !== "incomplete"
    )
      for (const k of Object.keys(a) as (keyof typeof a)[]) {
        const x = a[k],
          y = b[k];
        delta[k] = x === null || y === null ? null : y - x;
      }
    const closureChanges = [
      ...new Set([...Object.keys(baseline.closed), ...Object.keys(run.closed)]),
    ].map((account) => ({
      account,
      baseline: baseline.closed[account] ?? null,
      proposed: run.closed[account] ?? null,
    }));
    return {
      run,
      closureChanges,
      delta: Object.keys(delta).length ? delta : null,
    };
  });
  return { baseline, proposals };
}
