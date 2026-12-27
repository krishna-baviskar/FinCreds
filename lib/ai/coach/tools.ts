import {
  args,
  panel,
  authorize,
  type Context,
  type Args,
  type Panel,
} from "./context";
import { metrics } from "../../engines/progress/goal-tracker";
import { creditHistory } from "../../engines/credit-history";
import { diagnose } from "../../engines/diagnosis/credit-diagnosis";
import { compareReports } from "../../engines/report-comparison";
import { utilization } from "../../engines/credit-utilization";
import { compare, optimize } from "../../engines/optimization/repayment";
import {
  stressTest,
  protectedCash,
} from "../../engines/financial-stress/stress-detector";
import { readiness } from "../../engines/loan-readiness";
import { amortize } from "../../engines/amortization";
import { emi } from "../../engines/emi-calculator";
import { interest } from "../../engines/interest-calculator";
import {
  simulate,
  twin,
  engine,
} from "../../engines/simulation/financial-simulator";
import { solve } from "../../engines/goals/goal-planner";
import { weekly } from "../../engines/reviews/weekly-review";
import { monthly } from "../../engines/reviews/monthly-review";
import { diff } from "../../engines/adaptation/plan-diff";
import { calendar, forecast, risks } from "../../guardian/payments";
import { reconcile } from "../../guardian/reconcile";
import {
  candidates,
  eligibility,
  letter,
  checklist,
} from "../../guardian/disputes";
import { makeDraft } from "./approval";
const groups = {
  credit: [
    "get_credit_summary",
    "get_credit_accounts",
    "get_credit_diagnosis",
    "explain_credit_factor",
    "compare_credit_reports",
    "get_credit_history",
  ],
  finance: [
    "calculate_repayment_capacity",
    "compare_repayment_strategies",
    "optimize_repayments",
    "calculate_credit_utilization",
    "calculate_interest_cost",
    "calculate_emi",
    "generate_amortization_schedule",
    "calculate_target_utilization_repayment",
    "assess_financial_stress",
    "assess_loan_readiness",
  ],
  simulation: [
    "simulate_financial_scenario",
    "compare_financial_scenarios",
    "simulate_additional_repayment",
    "simulate_income_change",
    "simulate_expense_change",
    "simulate_loan_prepayment",
    "simulate_balance_transfer",
    "simulate_debt_consolidation",
    "evaluate_financial_goal",
  ],
  planning: [
    "get_active_improvement_plan",
    "get_upcoming_actions",
    "get_action_details",
    "generate_improvement_plan_draft",
    "evaluate_plan_affordability",
    "get_financial_goals",
    "get_goal_progress",
    "get_progress_summary",
    "compare_plan_versions",
    "generate_plan_revision_draft",
    "get_weekly_review",
    "get_monthly_review",
  ],
  guardian: [
    "get_upcoming_obligations",
    "get_overdue_obligations",
    "get_payment_calendar",
    "get_payment_history",
    "forecast_cash_flow",
    "detect_payment_shortfalls",
    "get_payment_risks",
    "get_notification_preferences",
  ],
  dispute: [
    "get_report_inconsistencies",
    "get_dispute_cases",
    "get_dispute_details",
    "evaluate_dispute_readiness",
    "generate_evidence_checklist",
    "prepare_dispute_communication",
    "get_dispute_followups",
    "get_dispute_resolution_observations",
  ],
} as const;
export type Tool = (typeof groups)[keyof typeof groups][number];
function run(name: Tool, group: string, c: Context, a: Args) {
  const r = c.d.report,
    day = c.d.asOf,
    l = c.ledger,
    plan = c.plan;
  const source =
    group === "guardian" || group === "dispute"
      ? "Guardian " + (l?.revision ?? "unavailable") + " · " + r.id
      : group === "planning" && plan
        ? plan.plan.id
        : r.id;
  const o: Panel = {
    tool: name,
    kind: "metrics",
    title: name.replaceAll("_", " "),
    notes: [],
    metrics: [],
    source,
    asOf: day,
    engine:
      group === "simulation"
        ? engine
        : group === "planning"
          ? "6.0.0"
          : group === "guardian" || group === "dispute"
            ? "7.0.0"
            : "3.0.0",
    missing: [],
  };
  const add = (
    label: string,
    value: number | null | undefined,
    unit: Panel["metrics"][number]["unit"] = "INR",
    verification = "calculated",
    date: string | null = day,
  ) => {
    o.metrics.push({
      label,
      value: value ?? null,
      unit,
      verification,
      date,
      source,
    });
  };
  const note = (...s: string[]) =>
    o.notes.push(
      ...s.slice(0, 32 - o.notes.length).map((x) => x.slice(0, 2500)),
    );
  const need = (s: string) => {
    o.missing.push(s);
    return o;
  };
  const accounts = r.accounts.filter((x) => !a.account || x.id === a.account);
  const ref = (id: string) =>
    r.accounts.find((x) => x.id === id)?.maskedAccountReference ??
    "Account " + (1 + r.accounts.findIndex((x) => x.id === id));
  if (group === "guardian") {
    if (!l)
      return need("Open Guardian and confirm obligations and current cash.");
    if (name === "get_notification_preferences") {
      note(
        l.preferences.enabled ? "In-app reminders enabled" : "Reminders off",
        l.preferences.zone,
        "Email and web push disabled",
      );
      return o;
    }
    if (name === "get_payment_history") {
      for (const p of l.payments
        .filter((x) => !a.account || x.account === a.account)
        .slice(-15))
        add(
          p.reversal ? "Reversed" : "Recorded",
          p.amount,
          "INR",
          "self-reported",
          p.day,
        );
      note("Recording a payment does not establish lender receipt.");
      return o;
    }
    if (name === "get_payment_risks") {
      o.kind = "findings";
      for (const x of risks(l, day).slice(0, 10))
        note(x.level + " · " + x.reason);
      return o;
    }
    if (name === "forecast_cash_flow" || name === "detect_payment_shortfalls") {
      o.kind = "cash";
      const f = forecast(l, day, a.days);
      if (f.missing.length)
        need(
          "Conditional projection. Confirm opening cash, required amounts and dates.",
        );
      note(
        "Assumes income before same-day debits and all entered expenses. Check essentials before any optional repayment.",
      );
      if (name === "forecast_cash_flow") {
        for (const x of a.days > 30 ? f.weekly : f.daily)
          add(x.day, x.cash, "INR", "projected", x.day);
      } else {
        const first = f.shortfalls[0];
        add("Lowest projected cash", f.low, "INR", "projected");
        if (first) {
          add("First shortfall", first.gap, "INR", "projected", first.day);
          note(
            "Review optional payments and the active plan. Confirm due dates with lenders.",
          );
        } else if (!f.missing.length)
          note("No shortfall in the entered schedule.");
      }
      return o;
    }
    o.kind = "payments";
    const due = calendar(l, day).filter(
      (x) =>
        x.state === "open" &&
        (!a.account || x.account === a.account) &&
        (!a.obligation || x.id === a.obligation) &&
        (name === "get_overdue_obligations"
          ? x.status === "overdue"
          : name === "get_payment_calendar" ||
            (x.remaining !== 0 &&
              (!x.due ||
                (x.due >= day &&
                  Date.parse(x.due) - Date.parse(day) < a.days * 86400000)))),
    );
    for (const x of due.slice(0, 10)) {
      const prefix =
        x.type + " · " + (x.account ? ref(x.account) : "manual") + " · ";
      for (const [k, v] of [
        ["Remaining", x.remaining],
        ["Required", x.mandatory],
        ["Recorded", x.paid],
        ["Total", x.total],
        [
          "Reported outstanding",
          r.accounts.find((t) => t.id === x.account)?.outstandingBalancePaise,
        ],
      ] as const)
        add(
          prefix + k,
          v,
          "INR",
          k === "Recorded" ? "user-reported" : x.verification,
          x.due,
        );
      note(x.type + " · " + x.status);
    }
    if (!due.length)
      note("No matching entered obligations. Check current statements.");
    return o;
  }
  if (group === "dispute") {
    o.kind = "checklist";
    if (name === "get_report_inconsistencies") {
      note(
        ...candidates(r, c.old).slice(0, 10),
        "Review the original and reporting date. A concern alone cannot establish an error.",
      );
      return o;
    }
    const cases =
        l?.disputes.filter((x) => !a.dispute || x.id === a.dispute) ?? [],
      x = cases[0];
    if (!x) return need("Open Disputes and confirm a genuine concern first.");
    if (name === "get_dispute_cases" || name === "get_dispute_followups") {
      for (const y of cases)
        note(
          y.field + " · " + y.status + " · follow-up " + (y.follow ?? "unset"),
        );
      return o;
    }
    if (cases.length > 1) return need("Select a case.");
    if (name === "generate_evidence_checklist") note(...checklist(x.category));
    else if (name === "prepare_dispute_communication") {
      o.kind = "draft";
      note(
        letter(x, "clarification"),
        "Review your claims privately. Nothing was sent.",
      );
    } else if (name === "get_dispute_resolution_observations")
      note(...x.observations.slice(-6), "Changes do not establish causation.");
    else note(x.field + " · " + x.status, eligibility(x), x.verification);
    return o;
  }
  if (group === "planning") {
    if (
      name === "generate_improvement_plan_draft" ||
      name === "generate_plan_revision_draft"
    ) {
      const p = makeDraft(c, a, crypto.randomUUID()).plan;
      o.kind = "scenario";
      note(
        "Unsaved · " + p.feasibility,
        p.config.strategy,
        p.end,
        ...p.missing.slice(0, 5),
      );
      add("Proposed monthly ceiling", p.budget, "INR", "proposal");
      return o;
    }
    if (!plan) return need("Open or create a plan for this report.");
    const b = reconcile(plan, l, day),
      p = b.plan;
    if (name === "compare_plan_versions") {
      if (!c.previous) return need("Select a plan with a previous version.");
      const delta = diff(c.previous.plan, p);
      add("Budget change", delta.budget);
      note(...delta.reasons, delta.note);
      return o;
    }
    const q = name === "get_weekly_review" ? weekly(b, day) : monthly(b, day);
    if (name === "get_financial_goals" || name === "get_goal_progress") {
      o.kind = "progress";
      for (const g of q.goals.filter((x) => !a.goal || a.goal === x.id)) {
        add(g.type + " · " + g.status, g.progress.display, "%", "tracked");
        note(g.deadline + " · " + (g.estimate?.status ?? "Observation only"));
      }
      return o;
    }
    if (["get_upcoming_actions", "get_action_details"].includes(name)) {
      o.kind = "actions";
      for (const x of p.actions
        .filter((x) =>
          a.action
            ? x.id === a.action
            : !["cancelled", "completed", "skipped"].includes(x.status),
        )
        .slice(0, 8))
        add(
          x.category + " · " + x.status,
          x.amount,
          "INR",
          "planned",
          x.scheduled,
        );
      return o;
    }
    note(
      p.status + " · " + p.config.strategy,
      q.next,
      ...b.holds.slice(0, 4),
      ...q.changes.slice(0, 4).map((x) => x.reason),
    );
    add("Plan ceiling", p.budget, "INR", "planned");
    add("Reported repayments · " + q.from, q.reported, "INR", "user-reported");
    add("Observed debt change", q.observedDebt, "INR", "observed");
    add("Completed actions", q.completed.length, "count");
    return o;
  }
  if (name === "get_credit_summary") {
    const m = metrics(c.d);
    note(r.bureau + " · " + r.coverage + " · " + r.source);
    add(
      "Reported score",
      r.scoreRecord?.reportedScore,
      "points",
      r.verificationStatus,
      r.reportDate,
    );
    if (r.scoreRecord?.reportedScore == null)
      need("No reported score available.");
    add("Outstanding", m.debt);
    add("Overdue", m.overdue);
    add("Revolving use", m.utilization, "%");
    return o;
  }
  if (name === "get_credit_accounts") {
    for (const x of accounts.slice(0, 12)) {
      const label = x.accountType + " " + ref(x.id);
      add(
        label + " balance",
        x.outstandingBalancePaise,
        "INR",
        x.verificationStatus,
        r.reportDate,
      );
      add(label + " limit", x.creditLimitPaise);
      add(label + " annual rate", x.interestRate, "%");
      add(
        label + " obligation",
        x.minimumDuePaise ?? x.emiAmountPaise,
        "INR",
        x.verificationStatus,
        x.nextDueDate,
      );
    }
    return o;
  }
  if (name === "get_credit_history") {
    const h = creditHistory(r, day);
    add("Known payments", h.knownPeriods, "count");
    add("Unknown periods", h.unknownPeriods, "count");
    add("Missed", h.missed, "count");
    add("Oldest account", h.oldestMonths, "months");
    add("Recent enquiries", h.recentEnquiries, "count");
    return o;
  }
  if (name === "compare_credit_reports") {
    if (!c.old) return need("Select an earlier compatible report.");
    const delta = compareReports(c.old, r);
    add("Reported score difference", delta.score, "points");
    for (const x of delta.pairs.slice(0, 12))
      add(ref(x.to) + " balance change", x.balance);
    note(c.old.id, delta.notice);
    return o;
  }
  if (name === "get_credit_diagnosis" || name === "explain_credit_factor") {
    o.kind = "findings";
    for (const f of diagnose(c.d)
      .findings.filter(
        (x) => !a.account || !x.accountId || x.accountId === a.account,
      )
      .slice(0, 5)) {
      note(
        f.severity + " · " + f.title,
        f.description,
        ...f.recommendedActions.slice(0, 1),
        ...f.evidence
          .slice(0, 2)
          .map(
            (x) =>
              x.field +
              " · " +
              String(x.value ?? "unknown") +
              " " +
              x.unit +
              " · " +
              x.verificationStatus,
          ),
      );
    }
    note("These observations cannot establish the bureau's scoring formula.");
    return o;
  }
  if (
    name === "calculate_credit_utilization" ||
    name === "calculate_target_utilization_repayment"
  ) {
    o.kind = "utilization";
    const u = utilization({
      accounts,
      targetPercent: a.target ?? c.d.targetPercent,
      repaymentPaise: a.amount ?? 0,
    });
    add("Revolving use", u.combined?.utilizationPercent, "%");
    add("Target", u.targetPercent, "%", "assumption");
    add("Reduction to target", u.combined?.requiredPaise, "INR", "estimate");
    if (a.amount)
      add(
        "If fully applied to cards",
        u.combined?.projectedPercent,
        "%",
        "hypothetical",
      );
    note(
      "Outstanding relative to available limits. A target is an illustration, not a score guarantee.",
    );
    if (!u.complete || !u.combined)
      need("Check active cards, limits and balances.");
    return o;
  }
  if (
    name === "calculate_emi" ||
    name === "generate_amortization_schedule" ||
    name === "calculate_interest_cost"
  ) {
    if (!a.loan) return need("Enter principal, nominal annual rate and term.");
    const v = emi(a.loan);
    add("EMI", v.emiPaise);
    add("Total interest", v.totalInterestPaise);
    if (name === "calculate_interest_cost")
      add(
        "First period interest",
        interest({
          principalPaise: a.loan.principalPaise,
          nominalAnnualPercent: a.loan.nominalAnnualPercent,
          method: "periodic",
          periods: 1,
          periodsPerYear: 12,
        }).interestPaise,
      );
    if (name === "generate_amortization_schedule") {
      o.kind = "debt";
      for (const [i, x] of amortize({ ...a.loan, firstPaymentDate: day })
        .rows.slice(0, 24)
        .entries())
        add("Month " + (i + 1), x.closingBalancePaise, "INR", "projected");
    }
    note(...v.assumptions);
    return o;
  }
  if (name === "assess_loan_readiness") {
    const x = readiness({ ...c.d, proposed: a.loan });
    note(x.assessment, ...x.concerns, "No lender approval prediction.");
    add("Illustrative EMI", x.emiPaise);
    add("Monthly cash left", x.remainingPaise);
    if (x.missing.length) need(x.missing.join(", ").slice(0, 245));
    return o;
  }
  if (name === "assess_financial_stress") {
    for (const s of stressTest(c.d))
      add(s.scenario.name, s.deficitPaise, "INR", "stress test");
    return o;
  }
  const cash = protectedCash(c.d);
  if (name === "calculate_repayment_capacity") {
    add("Monthly capacity", cash.capacityPaise);
    add("Required dues", cash.mandatoryPaise);
    add("Monthly cash flow", cash.cashFlowPaise);
    note(
      "Protect essentials, the reserve and required payments first. Check actual cash before paying.",
    );
    if (!cash.complete) need("Confirm income, expenses and mandatory amounts.");
    return o;
  }
  const budget = Math.min(cash.capacityPaise ?? 0, a.amount ?? c.d.budgetPaise);
  const input = { ...c.d, budgetPaise: budget, horizon: a.months };
  if (
    name === "optimize_repayments" ||
    name === "compare_repayment_strategies"
  ) {
    o.kind = "comparison";
    if (!cash.complete || cash.cashFlowPaise === null || cash.cashFlowPaise < 0)
      return need(
        "Resolve missing information or cash deficits before additional commitments.",
      );
    note(
      "Monthly extra ceiling, stable rates, no new spending. Confirm current terms and fees.",
    );
    add("Monthly ceiling", budget, "INR", "assumption");
    add("Horizon", a.months, "months", "assumption");
    for (const p of name === "optimize_repayments"
      ? [optimize(input)]
      : compare(input)) {
      note(p.strategy + " · " + p.status + " · " + p.tradeoff);
      if (p.status !== "valid") {
        need("Confirm current rates, eligibility, fees and terms.");
        continue;
      }
      add(p.strategy + " interest", p.interestPaise, "INR", "simulated");
      for (const x of p.allocations
        .filter((y) => y.additionalPaise > 0)
        .slice(0, 6))
        add(
          p.strategy + " · " + ref(x.accountId) + " extra",
          x.additionalPaise,
          "INR",
          "simulated",
        );
    }
    return o;
  }
  const t = twin(input, c.demo ? "DEMO" : "ACTUAL");
  if (name === "evaluate_financial_goal") {
    const result = solve(t, {
      type: "utilization",
      target: a.target ?? input.targetPercent,
      horizon: a.months,
      budget,
    });
    note(
      result.status,
      "Target date · " + (result.date ?? "unknown"),
      "Alternative · " + (result.alternative ?? "unknown"),
    );
    add("Monthly requirement", result.required, "INR", "estimate");
    add("Funding gap", result.shortfall);
    return o;
  }
  o.kind = "scenario";
  const base = { id: "illustration", date: day, amount: a.amount };
  const action =
    a.scenario ??
    (name === "simulate_income_change"
      ? { ...base, type: "incomeDown" }
      : name === "simulate_expense_change"
        ? { ...base, type: "essentialUp" }
        : name === "simulate_loan_prepayment"
          ? {
              ...base,
              type: "prepay",
              account: a.account,
              fee: 0,
              option: "tenure",
            }
          : { ...base, type: "pay", account: a.account });
  if (
    !a.scenario &&
    ["simulate_balance_transfer", "simulate_debt_consolidation"].includes(name)
  )
    return need("Enter complete terms in the simulator before comparison.");
  if (!a.scenario && !a.amount)
    return need("Enter the hypothetical amount in rupees.");
  if (
    !a.scenario &&
    action.type === "pay" &&
    (!cash.complete || a.amount! > budget)
  )
    return need(
      "The requested amount exceeds confirmed monthly capacity or inputs are missing.",
    );
  if (a.scenario) {
    const allowed: Partial<Record<Tool, string[]>> = {
      simulate_income_change: ["incomeUp", "incomeDown"],
      simulate_expense_change: ["essentialUp", "essentialDown"],
      simulate_loan_prepayment: ["prepay"],
      simulate_balance_transfer: ["transfer"],
      simulate_debt_consolidation: ["consolidate"],
      simulate_additional_repayment: ["pay", "monthly"],
    };
    if (allowed[name] && !allowed[name]?.includes(a.scenario.type))
      return need("Match the scenario to the requested operation.");
    const { assumptions: untrusted, ...parameters } = a.scenario;
    void untrusted;
    note(
      "Scenario inputs in paise, months and percentages · " +
        JSON.stringify(parameters),
    );
  }
  if (action.type === "prepay" && !a.scenario)
    note(
      "Assumes zero prepayment fees and shorter tenure. Confirm lender terms.",
    );
  const sim = simulate(t, {
    horizon: a.months,
    actions: [action],
    strategy: input.strategy,
  });
  note(
    "Simulated · " +
      sim.status +
      " · " +
      input.strategy +
      " · " +
      action.type +
      " · " +
      day,
    "Monthly settlement, no further purchases. Current balances and reported scores stay unchanged.",
    ...sim.issues.slice(0, 5),
  );
  add("Horizon", a.months, "months", "assumption");
  if ("amount" in action)
    add("Scenario amount", action.amount, "INR", "assumption");
  if (!sim.summary)
    return need("Confirm account terms, fees, eligibility and available cash.");
  if (name === "compare_financial_scenarios")
    add(
      "Baseline closing debt",
      simulate(t, { horizon: a.months, actions: [] }).summary?.debt,
      "INR",
      "simulated",
    );
  add("Closing use", sim.summary.combined, "%", "simulated");
  add("Closing interest", sim.summary.interest, "INR", "simulated");
  for (const m of sim.months) add(m.date, m.debt, "INR", "simulated", m.date);
  return o;
}
export const registry = new Map(
  Object.entries(groups).flatMap(([group, names]) =>
    names.map(
      (name) =>
        [
          name,
          {
            name,
            description: name.replaceAll("_", " "),
            input: args,
            output: panel,
            permission: "owner",
            sensitivity: "private",
            timeout: 8000,
            policy:
              group === "simulation" ||
              /compare_repayment|forecast|optimize|generate_|prepare_|assess_|calculate_emi/.test(
                name,
              )
                ? "B"
                : "A",
            context: group,
            errors: ["denied", "invalid", "timeout", "missing"],
            handler: (c: Context, a: Args) => run(name, group, c, a),
          },
        ] as const,
    ),
  ),
);
export function execute(name: string, c: Context, raw: unknown, limit = 8000) {
  const t = registry.get(name as Tool);
  if (!t) throw Error("Unknown tool");
  const a = t.input.parse(raw);
  authorize(c, a);
  const start = performance.now(),
    out = t.output.parse(t.handler(c, a));
  if (
    performance.now() - start >= Math.min(t.timeout, limit) ||
    JSON.stringify(out).length > 24000
  )
    throw Error("Tool budget");
  return out;
}
