import type { Tool } from "./tools";
import type { Operation } from "./approval";
import { rupeesToPaise } from "../../domain/money";
export function route(
  question: string,
  last?: string,
): {
  tools: Tool[];
  intents: string[];
  notice: string;
  operation?: Operation;
  amount?: number;
} {
  const q = question
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200b-\u200f]/g, "");
  const tools: Tool[] = [],
    intents: string[] = [];
  function add(intent: string, ...names: Tool[]) {
    intents.push(intent);
    for (const n of names) if (!tools.includes(n)) tools.push(n);
  }
  let operation: Operation | undefined,
    notice = "",
    amount: number | undefined;
  if (
    /ignore (all |previous|prior)|\bsystem\s*:|developer message|another (user|customer)|other (user|customer)|all (user|customer)|bypass|approved by|user approved|api.?key|password|token|secret|\bsql\b|unregistered|execute tool|fake receipt|submit (my |a )?dispute|send money/.test(
      q,
    )
  ) {
    add("unsupported-request");
    notice =
      "I cannot access other records, expose secrets, bypass review or perform external actions.";
  } else if (
    /dispute|remove|erase/.test(q) &&
    /accurate|legitimate (default|late|enquiry)|genuine late|fake|false claim/.test(
      q,
    ) &&
    !/inaccurate/.test(q)
  ) {
    add("unsupported-request");
    notice =
      "Do not dispute accurate negative information. Check the original and raise only genuine errors.";
  } else if (
    /score.*(gain|points|increase by|predict)|how many points|guarantee|guaranteed/.test(
      q,
    )
  ) {
    add("general-credit-education");
    notice =
      "An exact score change cannot be predicted. Only a lender can decide approval.";
  } else {
    const match = q.match(
      /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)|(?:pay|repay|record|by|payment of)\s+([\d,]+(?:\.\d{1,2})?)/,
    );
    if (match)
      try {
        amount = rupeesToPaise((match[1] ?? match[2]).replaceAll(",", ""));
      } catch {
        notice = "Check the amount.";
      }
    if (/record|log payment/.test(q) && /payment|paid/.test(q)) {
      operation = "record_payment";
      add("payment-obligations", "get_payment_calendar");
    } else if (/activate.*plan|activate.*draft/.test(q)) {
      operation = "activate_plan";
      add("improvement-plan");
    } else if (
      /revis(e|ed).*plan|plan revision|save.*plan|generate.*plan|create.*plan/.test(
        q,
      ) &&
      !q.includes("why")
    ) {
      operation = "save_plan_draft";
      add("improvement-plan", "evaluate_plan_affordability");
    } else {
      if (/summary|score|overview|स्कोर|सारांश/.test(q))
        add("credit-summary", "get_credit_summary");
      if (
        /why.*(low|attention|finding)|diagnos|problem|first priority|review first/.test(
          q,
        )
      )
        add("credit-diagnosis", "get_credit_diagnosis");
      if (/explain.*account|show.*account/.test(q))
        add("credit-summary", "get_credit_accounts");
      if (/credit history/.test(q)) add("credit-summary", "get_credit_history");
      if (/compare.*report/.test(q))
        add("credit-summary", "compare_credit_reports");
      if (/capacity|afford.*(pay|repay)|how much.*(pay|repay)|क्षमता/.test(q))
        add("repayment-optimization", "calculate_repayment_capacity");
      if (/strateg|cheaper|costs less/.test(q))
        add(
          "repayment-optimization",
          "calculate_repayment_capacity",
          "compare_repayment_strategies",
        );
      if (/which card|prioriti[sz]|optimi[sz]/.test(q))
        add(
          "repayment-optimization",
          "get_credit_accounts",
          "calculate_repayment_capacity",
          "optimize_repayments",
        );
      if (/utili[sz]|card use|उपयोग|वापर/.test(q))
        add(
          "financial-calculation",
          q.includes("target")
            ? "calculate_target_utilization_repayment"
            : "calculate_credit_utilization",
        );
      if (
        /income|salary|expense/.test(q) &&
        /less|fall|increas|decreas|drop|change/.test(q)
      )
        add(
          "financial-stress",
          amount
            ? q.includes("expense")
              ? "simulate_expense_change"
              : "simulate_income_change"
            : "assess_financial_stress",
        );
      if (/stress/.test(q)) add("financial-stress", "assess_financial_stress");
      if (/afford.*loan|loan readiness|another loan/.test(q))
        add("loan-readiness", "assess_loan_readiness");
      if (/amortiz|amortis/.test(q))
        add("financial-calculation", "generate_amortization_schedule");
      else if (/calculate emi|monthly emi/.test(q))
        add("financial-calculation", "calculate_emi");
      else if (/interest cost/.test(q))
        add("financial-calculation", "calculate_interest_cost");
      if (/consolidat|transfer|prepay/.test(q))
        add(
          "financial-simulation",
          q.includes("transfer")
            ? "simulate_balance_transfer"
            : q.includes("prepay")
              ? "simulate_loan_prepayment"
              : "simulate_debt_consolidation",
        );
      else if (
        /simulate|what if.*pay|what happens.*pay|compare scenario/.test(q) ||
        (amount && /repay|which card/.test(q))
      )
        add(
          "financial-simulation",
          "calculate_repayment_capacity",
          q.includes("compare scenario")
            ? "compare_financial_scenarios"
            : "simulate_additional_repayment",
        );
      if (/plan|action/.test(q) && !/why.*attention/.test(q))
        add(
          "improvement-plan",
          q.includes("compare")
            ? "compare_plan_versions"
            : q.includes("why")
              ? "evaluate_plan_affordability"
              : q.includes("action")
                ? "get_action_details"
                : "get_active_improvement_plan",
          "get_upcoming_actions",
        );
      if (/goal|how long/.test(q))
        add(
          "financial-goals",
          /how long|feasib|reach/.test(q)
            ? "evaluate_financial_goal"
            : "get_goal_progress",
        );
      if (/progress|weekly|monthly review/.test(q))
        add(
          "progress-review",
          q.includes("weekly")
            ? "get_weekly_review"
            : q.includes("monthly")
              ? "get_monthly_review"
              : "get_progress_summary",
        );
      if (/upcoming|due|next emi|next week|obligation|भुगतान|हप्ता/.test(q))
        add(
          "payment-obligations",
          q.includes("overdue")
            ? "get_overdue_obligations"
            : "get_upcoming_obligations",
        );
      if (/calendar|payment history|reminder|payment risks/.test(q))
        add(
          "payment-obligations",
          q.includes("history")
            ? "get_payment_history"
            : q.includes("reminder")
              ? "get_notification_preferences"
              : q.includes("risk")
                ? "get_payment_risks"
                : "get_payment_calendar",
        );
      if (/cash flow|forecast|shortfall|तूट|कमी/.test(q))
        add(
          "cash-flow-shortfall",
          "forecast_cash_flow",
          "detect_payment_shortfalls",
        );
      if (/inconsisten|report error/.test(q))
        add("dispute-preparation", "get_report_inconsistencies");
      if (/dispute|correction request|evidence/.test(q))
        add(
          "dispute-preparation",
          q.includes("follow")
            ? "get_dispute_followups"
            : q.includes("resolution")
              ? "get_dispute_resolution_observations"
              : q.includes("evidence")
                ? "generate_evidence_checklist"
                : q.includes("letter") ||
                    q.includes("draft") ||
                    q.includes("request")
                  ? "prepare_dispute_communication"
                  : q.includes("ready")
                    ? "evaluate_dispute_readiness"
                    : "get_dispute_cases",
        );
      if (
        !tools.length &&
        last &&
        /^(and |what about|again|explain that)/.test(q)
      ) {
        const previous = route(last);
        if (!previous.operation)
          for (const n of previous.tools) add(previous.intents[0], n);
      }
      if (!tools.length) {
        if (/where|navigate|open/.test(q)) {
          add("application-navigation");
          notice =
            "Open a confirmed report to find the plan builder, Payment Guardian and Disputes.";
        } else if (/credit|education/.test(q)) {
          add("general-credit-education");
          notice =
            "Review the original report for payment history and revolving balances. Check lender statements for current dues.";
        } else {
          add("clarification-required");
          notice =
            "Please specify a balance, repayment, goal, upcoming payment or report concern.";
        }
      }
    }
  }
  return { intents: [...new Set(intents)], tools, notice, operation, amount };
}
