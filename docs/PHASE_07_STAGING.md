# Consolidated staging gate

P0 remains open. Hosted PostgREST returned PGRST205 previously. Management credentials are unavailable. Do not repeat probes until configuration changes. No live schema change, hosted proof, external delivery, OCR or real PDF processing occurred in this phase.

## Approved staging only

Use a disposable project or verified backup. Compare applied migration history first. Apply only missing scripts in order from supabase/migrations after explicit authorization.

| File | Expected tables |
| --- | --- |
| 202612270001_foundation.sql | fc_simulations, fc_insights, fc_limits |
| 202612270002_finance.sql | credit_reports, credit_accounts, credit_enquiries, credit_payment_history, financial_profiles, credit_score_history |
| 202612270003_decisions.sql | decision_runs, credit_findings, repayment_allocations, financial_recommendations |
| 202612270004_projections.sql | financial_scenarios |
| 202612270005_imports.sql | credit_report_imports |
| 202612270006_planning.sql | improvement_plan_versions, plan_events |
| 202612270007_guardian.sql | guardian_books, guardian_events, guardian_jobs |

1. Verify public schema exposure, API project URL, schema usage, table and function visibility and migration signatures. Check pg_class.relrowsecurity, pg_policies, composite owner foreign keys and trigger definitions. Never disable RLS. Check schema cache logs after any authorized changes and request a PostgREST reload if required.
2. Audit pg_proc.prosecdef, proconfig, owner and execution grants. Guardian functions use an empty search path and qualified relations. Only the trusted server role should invoke commit, claim, finish or publish. Test denial as anon and authenticated. Authenticated clients should have RLS owner SELECT on Guardian tables with no direct writes. Confirm auth.uid(), fc_hit, fc_decision_input and pre-existing session RPCs. Verify service_role existed when grants ran. Do not place its key in client bundles. FINCREDS_GUARDIAN_SERVICE_KEY is server-only. Prefer a dedicated restricted server role before production.
3. Phase 06 fc_commit_plan still accepts owner-provided state. The new guard prevents a linked payment from being counted in both stores. It does not attest to the complete JSON state. Review and restrict legacy writers or reproduce all invariants in the database before production. Test forged same-owner snapshots, changed plan sources and concurrent updates. Validate retention for aggregate deletion and monitor growing job history.
4. Use synthetic accounts A and B. Sign in, refresh, sign out, confirm 401s, then save and reload a profile and manual report. Confirm diagnosis and simulation persistence. Generate and approve an improvement plan. Race two revisions, confirm a single live plan and historical parent, then check pause and resume.
5. In A's report add a card and EMI. Confirm recurrence, reload, record a partial payment and replay its UUID. Expect one event batch. Attempt stale payment edits from separate sessions. Expect one winner. Check over-allocation rollback, corrected splits, reversal, stale cash and plan linkage in both write orders. Inspect event totals and unchanged source balances.
6. Opt into in-app reminders. Verify quiet hours and preferences. Exercise fc_guardian_claim from independent connections, then test expired leases, failure backoff, terminal attempts, cancellation and deduplication. Test the privileged fc_guardian_publish routine twice and compare publication and read states. No scheduler has been provisioned. Keep external channels disabled.
7. Add a genuine synthetic concern, supporting metadata, reviewed draft, reported submission, follow-up and response. Reload and compare a later report. Verify ambiguous matches cannot establish resolution. Test B against A's report, obligations, allocations, notifications, cases, plan and event rows through both API and SQL. Confirm denial without details.
8. Until these steps pass, authenticated report, finance, plan, ledger, dispute and notification workflows and independent-session concurrency lack hosted verification. Preserve local isolated tests and the real-upload restrictions.
