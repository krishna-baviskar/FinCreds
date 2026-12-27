# Financial registry

Only locally selected names can run. Each tool validates the strict args in context.ts and checks entity ownership against the snapshot. Amounts use integer paise. Account and dispute selectors are UUIDs. Goal, action and obligation selectors are bounded strings. Targets are percentages from 0 to 100. Months default to six (1–12) and days to seven (1–90). Loan and scenario data follow domain schemas.

Credit reads use confirmed data. Calculations, simulations and draft generation can return hypothetical results without committing them. Guardian and dispute tools use the scoped ledger. Missing evidence can yield limitations or clarification. Validated panels carry source, metrics and supporting details. For example detect_payment_shortfalls shows a ₹2,000 practice gap between ₹8,000 cash and ₹10,000 obligations. See AI_APPROVAL_GATEWAY.md for separate mutations.

## credit

- get_credit_summary
- get_credit_accounts
- get_credit_diagnosis
- explain_credit_factor
- compare_credit_reports
- get_credit_history

## finance

- calculate_repayment_capacity
- compare_repayment_strategies
- optimize_repayments
- calculate_credit_utilization
- calculate_interest_cost
- calculate_emi
- generate_amortization_schedule
- calculate_target_utilization_repayment
- assess_financial_stress
- assess_loan_readiness

## simulation

- simulate_financial_scenario
- compare_financial_scenarios
- simulate_additional_repayment
- simulate_income_change
- simulate_expense_change
- simulate_loan_prepayment
- simulate_balance_transfer
- simulate_debt_consolidation
- evaluate_financial_goal

## planning

- get_active_improvement_plan
- get_upcoming_actions
- get_action_details
- generate_improvement_plan_draft
- evaluate_plan_affordability
- get_financial_goals
- get_goal_progress
- get_progress_summary
- compare_plan_versions
- generate_plan_revision_draft
- get_weekly_review
- get_monthly_review

## guardian

- get_upcoming_obligations
- get_overdue_obligations
- get_payment_calendar
- get_payment_history
- forecast_cash_flow
- detect_payment_shortfalls
- get_payment_risks
- get_notification_preferences

## dispute

- get_report_inconsistencies
- get_dispute_cases
- get_dispute_details
- evaluate_dispute_readiness
- generate_evidence_checklist
- prepare_dispute_communication
- get_dispute_followups
- get_dispute_resolution_observations
