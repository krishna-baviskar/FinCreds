# Staging verification

P0 remains open after PGRST205. No new remote attempts. Wait for changed project configuration or credentials and explicit migration approval. Compare history and take a verified backup. Use a migration owner with schema, table, policy, function and grant privileges. Apply missing scripts in dependency order.

| File | Expected tables |
| --- | --- |
| 202612270001_foundation.sql | fc_simulations, fc_insights, fc_limits |
| 202612270002_finance.sql | credit_reports, credit_accounts, credit_enquiries, credit_payment_history, financial_profiles, credit_score_history |
| 202612270003_decisions.sql | decision_runs, credit_findings, repayment_allocations, financial_recommendations |
| 202612270004_projections.sql | financial_scenarios |
| 202612270005_imports.sql | credit_report_imports |
| 202612270006_planning.sql | improvement_plan_versions, plan_events |
| 202612270007_guardian.sql | guardian_books, guardian_events, guardian_jobs |
| 202612270008_coach.sql | ai_conversations, ai_action_proposals, ai_usage_events |

1. Verify project URL, exposed public schema, schema USAGE and PostgREST table and RPC signatures after schema cache reload. Check pg_class.relrowsecurity, pg_policies and table grants. Keep RLS enabled.
2. Inspect pg_proc.prosecdef, proconfig and pg_get_functiondef for every definer. Require explicit trusted search_path and owner checks. Inspect PUBLIC grants and test has_function_privilege as anon, authenticated and service_role. Restrict fc_ai_write and fc_ai_usage to service_role among API roles. Keep FINCREDS_COACH_SERVICE_KEY server-only. Verify authenticated fc_ai_version and fc_ai_decide with auth.uid() and deny anonymous callers.
3. Sign in two disposable users with independent confirmed reports. Create and search a conversation, reload, resume, update the profile, check stale evidence and delete. Swap thread, report, account, dispute and proposal identifiers across sessions. Require no cross-user access. Check logout and expired sessions.
4. Verify draft, activation and payment approvals independently. Inspect previews, records and audit rows. Race two approvals and require one commit. Test changed versions, payloads, expiry, rejection and forced downstream failure. Verify rollback and replay protection. Confirm usage limits across sessions.
5. Record sanitized results before release. Local PGlite cannot establish hosted authentication, schema visibility or end-to-end behavior through PostgREST.
