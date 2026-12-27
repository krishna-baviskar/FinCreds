import { decisionRequest, type RequestInput } from "../../domain/decisions";
import { addMoney, formatINR } from "../../domain/money";
import { anchoredMonth } from "../../domain/rates";
import { evaluate } from "../recommendations";
import { simulate, twin } from "../simulation/financial-simulator";
import { solve } from "../goals/goal-planner";
import { metrics, measure, increasing, value } from "../progress/goal-tracker";
import { order } from "./dependency-resolver";
import {
  generation,
  type Category,
  type ImprovementAction,
  type PlanStatus,
} from "./model";
import { schedule } from "./plan-scheduler";
export function generate(input: RequestInput, settings: unknown) {
  const g = generation.parse(settings),
    { start, end, count } = schedule(g.now, g.days);
  const d = decisionRequest.parse({
    ...input,
    proposed: undefined,
    asOf: start,
    horizon: count,
    budgetPaise: g.budget,
    budgetMode: "ADDITIONAL_PAYMENT_BUDGET",
    strategy: g.strategy,
    terms: g.terms,
    targetPercent: g.goals.find((x) => x.type === "utilization")?.target ?? 30,
  });
  const r = d.report,
    userId = r.userId,
    accounts = r.accounts;
  if (
    (r.source !== "synthetic-demo" &&
      r.verificationStatus !== "user-confirmed" &&
      r.verificationStatus !== "source-verified") ||
    accounts.length > 50 ||
    (g.incomeDate && (g.incomeDate < start || g.incomeDate > end))
  )
    throw Error("Check report, income date or account limit");
  const initial = metrics(d),
    capacity = initial.capacity,
    budget = Math.min(g.budget, capacity ?? 0);
  d.budgetPaise = budget;
  const graph = twin(d, r.source === "synthetic-demo" ? "DEMO" : "ACTUAL");
  const result = evaluate(d, "optimize"),
    opt = result.plans[0],
    findings = result.diagnosis.findings;
  const projection = simulate(graph, {
    horizon: count,
    strategy: g.strategy,
    actions: budget
      ? [
          {
            id: "monthly",
            type: "monthly",
            frequency: "monthly",
            amount: budget,
            date: start,
          },
        ]
      : [],
  });
  const missing = [
    ...new Set([
      ...graph.missing,
      ...opt.errors.map((e) => e.code),
      ...opt.warnings,
      ...projection.issues,
    ]),
  ];
  const conflict =
    g.incomeDate &&
    accounts.some(
      (a) =>
        a.nextDueDate &&
        a.nextDueDate < g.incomeDate! &&
        a.outstandingBalancePaise,
    );
  if (conflict)
    missing.push("Check available funds before the earliest due date.");
  const feasibility =
    opt.status === "invalid"
      ? "invalid"
      : opt.status === "infeasible" || projection.status === "shortfall"
        ? "infeasible"
        : conflict ||
            opt.status !== "valid" ||
            projection.status === "incomplete"
          ? "incomplete"
          : "valid";
  const usable = feasibility === "valid";
  const actions: ImprovementAction[] = [];
  function add(
    key: string,
    category: Category,
    title: string,
    description: string,
    priority: number,
    at: string,
    account: string | null = null,
    amount = 0,
    bucket: ImprovementAction["bucket"] = "review",
    dependencies: string[] = [],
    period = 0,
    due: string | null = null,
    effect = "Confirm the information before making a commitment.",
  ) {
    const id = g.id + "/" + key;
    const related = findings.filter((f) => f.accountId === account).slice(0, 5);
    const a: ImprovementAction = {
      id,
      userId,
      planId: g.id,
      category,
      title,
      description,
      priority,
      severity: ["", "critical", "high", "medium", "low", "informational"][
        priority
      ],
      account,
      period,
      stage:
        priority <= 2
          ? "Stabilize"
          : bucket === "extra"
            ? "Reduce debt"
            : category === "obtain-updated-credit-report"
              ? "Verify"
              : "Maintain",
      amount,
      bucket,
      scheduled: at,
      due,
      dependencies,
      effect,
      findings: related.map((f) => f.id),
      recommendations: result.recommendations
        .filter((x) =>
          x.findingIds.some((f) => related.some((y) => y.id === f)),
        )
        .slice(0, 5)
        .map((x) => x.id),
      evidence: related
        .flatMap((f) =>
          f.evidence.map(
            (e) =>
              e.field + " · " + String(e.value ?? "unknown") + " " + e.unit,
          ),
        )
        .slice(0, 6),
      criteria: amount
        ? "Record the amount, date and any variance."
        : "Record your review and next step.",
      method: amount
        ? "Reconcile against a later statement."
        : "Check against the original source.",
      status: dependencies.length
        ? "blocked"
        : at > start
          ? "scheduled"
          : "pending",
      verification: amount ? "unverified" : "not-required",
      notes: "",
      created: g.now,
      updated: g.now,
      completed: null,
      paid: 0,
    };
    actions.push(a);
    return id;
  }
  const check = add(
    "capacity",
    "update-financial-profile",
    usable
      ? "Confirm this month’s available cash"
      : "Review income, expenses and required dues",
    usable
      ? "Check net income, essentials, existing automatic payments and reserve before allocating funds. Available extra " +
          formatINR(capacity!)
      : "Pause extra payments. Check missing information or a cash shortfall with current records.",
    1,
    start,
  );
  const confirms = new Map<string, string>();
  for (const [i, a] of accounts.entries()) {
    const label =
      a.accountType + " " + (a.maskedAccountReference ?? String(i + 1));
    const overdue = a.overdueAmountPaise;
    const info = add(
      "terms-" + i,
      a.creditFacilityType === "installment"
        ? "review-loan-terms"
        : "confirm-account-status",
      overdue
        ? "Check " + formatINR(overdue) + " overdue on " + label
        : "Check terms for " + label,
      (a.nextDueDate
        ? "Reported due " + a.nextDueDate + ". "
        : "Payment date unknown. Ask the lender for the actual date. ") +
        "Check minimum or EMI, arrears overlap, fees and prepayment permission. Confirm scheduled payments before adding funds.",
      overdue ? 1 : 2,
      start,
      a.id,
      0,
      "review",
      [],
      0,
      a.nextDueDate,
    );
    confirms.set(a.id, info);
    if (!usable && overdue)
      add(
        "contact-" + i,
        "contact-lender",
        "Review options with " + label,
        "Check the payable amount and affordable arrangements. No contact is sent.",
        1,
        start,
        a.id,
      );
  }
  for (const f of findings
    .filter((f) =>
      [
        "ENQUIRIES",
        "CONFLICT",
        "GAPS",
        "REVIEW",
        "SIMILAR",
        "FIELDS",
        "STATUS",
        "OWNER",
        "INPUTS",
        "SHOCK",
        "UNFUNDED",
      ].includes(f.ruleId),
    )
    .slice(0, 24)) {
    add(
      "review-" + actions.length,
      f.ruleId === "ENQUIRIES"
        ? "review-unfamiliar-enquiry"
        : "verify-credit-report-information",
      f.title,
      f.recommendedActions.join(" "),
      f.priority,
      start,
      f.accountId,
    );
  }
  const periods = usable
    ? projection.months.map((m, i) => {
        const at = i ? m.date : (g.incomeDate ?? m.date);
        const gate = i
          ? add(
              "cycle-" + i,
              "review-financial-goal",
              "Recheck the monthly budget",
              "Verify new statements, cash and actual due dates. Recalculate before acting on changed terms.",
              2,
              at,
              null,
              0,
              "review",
              [],
              i,
            )
          : check;
        const dues: string[] = [];
        let scheduled = 0;
        for (const [j, row] of m.accounts.entries()) {
          const a = accounts[j],
            covered = i ? 0 : (d.terms[a.id]?.scheduledPaise ?? 0);
          scheduled += covered;
          const amount = row.due - covered;
          if (amount > 0)
            dues.push(
              add(
                "due-" + i + "-" + j,
                !i && a.overdueAmountPaise
                  ? "resolve-overdue-payment"
                  : "make-required-payment",
                "Cover remaining dues · " + formatINR(amount),
                "Required amount after scheduled funds. Arrears included once. Verify the current statement and any automatic debits.",
                !i && a.overdueAmountPaise ? 1 : 2,
                at,
                a.id,
                amount,
                "mandatory",
                [gate, confirms.get(a.id)!],
                i,
                i ? null : a.nextDueDate,
                "Cover this period’s obligation.",
              ),
            );
        }
        const reserve = m.contribution
          ? add(
              "reserve-" + i,
              "build-emergency-reserve",
              "Protect " + formatINR(m.contribution) + " in savings",
              "Keep the reserve contribution separate from debt payments.",
              2,
              at,
              null,
              m.contribution,
              "reserve",
              [gate, ...dues],
              i,
              null,
              "Maintain the stated reserve allocation.",
            )
          : null;
        for (const [j, row] of m.accounts.entries())
          if (row.extra) {
            const a = accounts[j];
            add(
              "extra-" + i + "-" + j,
              a.creditFacilityType === "revolving"
                ? "reduce-revolving-balance"
                : "make-additional-repayment",
              "Extra repayment · " + formatINR(row.extra),
              opt.tradeoff +
                " Verify the eligible balance and any early settlement charges.",
              3,
              at,
              a.id,
              row.extra,
              "extra",
              [
                gate,
                confirms.get(a.id)!,
                ...dues,
                ...(reserve ? [reserve] : []),
              ],
              i,
              null,
              "Simulated closing balance " + formatINR(row.balance),
            );
          }
        return {
          date: m.date,
          mandatory: m.mandatory,
          scheduled,
          reserve: m.contribution,
          extra: m.extra,
          other: addMoney(m.essential, m.discretionary),
          income: m.income,
          cash: m.cash,
          debt: m.debt,
          use: m.combined,
          interest: m.interest,
          financedFees: m.financedFees,
          allocations: m.accounts.map((a, j) => ({
            account: a.id,
            due: a.due,
            extra: a.extra,
            scheduled: i ? 0 : (d.terms[accounts[j].id]?.scheduledPaise ?? 0),
          })),
        };
      })
    : [];
  if (!usable)
    add(
      "review-goals",
      "review-financial-goal",
      "Revisit goals after stabilizing cash flow",
      "Resolve missing information or cash shortfalls before allocating additional funds.",
      2,
      end,
      null,
      0,
      "review",
      [check],
    );
  add(
    "verify",
    "obtain-updated-credit-report",
    "Review a later compatible report",
    "Compare changes in reported balances and check uncertain matches. A lower balance does not verify a payment.",
    4,
    end,
  );
  const goals = g.goals.map((goal, i) => {
    const deadline = goal.deadline ?? end;
    if (
      deadline < start ||
      deadline > end ||
      (goal.account && !accounts.some((a) => a.id === goal.account))
    )
      throw Error("Invalid goal");
    const horizon = Array.from({ length: count }, (_, n) =>
      anchoredMonth(start, n),
    ).filter((x) => x <= deadline).length;
    const baseline = value(initial, goal),
      measurement = measure(initial, goal, baseline);
    const type = goal.type === "debt" ? "reduction" : goal.type;
    const target =
      type === "reduction" && baseline !== null
        ? Math.max(0, baseline - goal.target)
        : type === "cash" && baseline !== null
          ? Math.max(0, goal.target - baseline)
          : goal.target;
    const estimate =
      usable &&
      accounts.length * horizon * g.goals.length <= 600 &&
      baseline !== null &&
      ["reduction", "payoff", "reserve", "cash", "utilization"].includes(type)
        ? solve(graph, {
            type,
            target,
            horizon,
            budget: goal.type === "reserve" ? 0 : budget,
            account: goal.account,
          })
        : null;
    return {
      ...goal,
      id: g.id + "/goal-" + i,
      deadline,
      baseline,
      current: baseline,
      method: increasing(goal) ? "increase" : "decrease",
      unit:
        type === "utilization"
          ? "percent"
          : type === "punctuality"
            ? "months"
            : "paise",
      source: r.source,
      verification: "unverified",
      complete: baseline !== null,
      estimate,
      measurement,
      status:
        measurement.status === "achieved"
          ? "achieved"
          : !usable || (estimate && estimate.status !== "feasible")
            ? "at-risk"
            : measurement.status,
    };
  });
  return {
    id: g.id,
    userId,
    version: g.version,
    parent: g.parent,
    engine: "6.0.0",
    title: "Financial recovery · " + g.days + " days",
    description: "Review verified obligations before additional repayments.",
    reportId: r.id,
    profileId: d.profile.id,
    diagnosisRun: g.id + "/diagnosis",
    optimizationRun: g.id + "/optimization",
    created: g.now,
    updated: g.now,
    activated: null as string | null,
    start,
    end,
    config: g,
    baseline: initial,
    goals,
    milestones: goals.map((x) => ({
      goal: x.id,
      state: x.status === "achieved" ? "achieved" : "upcoming",
    })),
    status: "draft" as PlanStatus,
    feasibility,
    complete: usable,
    budget: usable ? budget : 0,
    periods,
    expected: usable ? projection.summary : null,
    missing,
    risks: result.diagnosis.stress
      .filter((s) => s.deficitPaise)
      .map((s) => s.scenario.name),
    assumptions: [
      ...opt.assumptions,
      "Reconfirm each month. Future dates are planning dates only. Goal estimates are independent tests of a shared budget.",
    ],
    actions: order(
      actions.sort(
        (a, b) =>
          a.scheduled.localeCompare(b.scheduled) ||
          a.priority - b.priority ||
          a.id.localeCompare(b.id),
      ),
    ),
  };
}
export type CreditImprovementPlan = ReturnType<typeof generate>;
export { validate } from "./plan-validator";
