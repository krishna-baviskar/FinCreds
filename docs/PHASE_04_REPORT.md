# Phase 04 · Advanced financial simulator

Local implementation 05b3171 on phase-04/financial-simulator from 12cd5f2. Hosted verification pending.

## Verification

| Suite | [Baseline](PHASE_04_BASELINE.md) | Final |
| --- | ---: | ---: |
| Unit | 61 | 90 |
| Integration | 7 | 9 |
| Playwright | 13 | 15 |

npm run lint and npm run typecheck passed. npm run test passed 99 tests across 13 files. A separate npm run test -- tests/integration passed nine tests including isolated PGlite migration, owner isolation, stale save rejection, version reload and unchanged source checks. npm run test:e2e passed all 15 Chrome cases in 44.4 seconds after resolving duplicate demo wording and chart labelling. npm run build passed and generated 14 pages. npm audit found zero vulnerabilities.

[Focused benchmark](SIMULATION_TEST_CASES.md) with baseline and recurring actions measured 7.75 ms for one account over six months with one proposal, 233.29 ms for 20 over 24 with two, 976.63 ms for 100 over 12 with four and 190.41 ms for three over 120 with four. Local samples do not establish hosted throughput.

## Product and design

Open /demo and choose Explore financial scenarios. The recovery household supports 12 requested templates plus a sensitivity range. The authenticated dashboard also shows the workspace when reports exist. The legacy scenario builder links to the financial workspace and the educational score exercise remains separate.

The [twin](FINANCIAL_DIGITAL_TWIN.md), [scheduler](SIMULATION_EVENT_MODEL.md), [projection and comparison](SIMULATION_CALCULATION_ASSUMPTIONS.md), loan cost analysis and [goal search](FINANCIAL_GOAL_SOLVER.md) operate independently of AI. Reused modules include calendar dates, money, interest, EMI, amortization, affordability, weighted utilisation, repayment allocation, stress testing and readiness.

Supported actions include single and recurring extra payments, spending, limit changes in either direction, income and essential changes in either direction, discretionary and reserve adjustments, withdrawals, unexpected expenses, rate changes, prepayment, borrowing, transfers, consolidation, closure, risk delays and strategy switches.

- [Prepayment](LOAN_PREPAYMENT_MODEL.md) leaves ₹56,000 from ₹80,000 after ₹4,000 due and ₹20,000 extra. Compare tenure and EMI reduction.
- [Transfer](BALANCE_TRANSFER_MODEL.md) leaves ₹6,000 after six ₹4,000 zero-rate payments on ₹30,000. The next interest charge at 32% is ₹160.
- [Consolidation](DEBT_CONSOLIDATION_MODEL.md) replaces ₹70,000 with an equal liability and charges ₹1,200 in cash. A lower monthly payment can still increase cost.

## Service, storage and limits

One authenticated POST /api/finance/simulate handles comparisons, goal solving, sensitivity, loan actions and version operations. See [request and response contracts](FINANCIAL_SIMULATOR_ARCHITECTURE.md). Migration 202612270004_projections.sql adds financial_scenarios, owner read RLS, branch and history indexes and fc_save_projection. The old score snapshot contract cannot represent financial runs. Branch saves retain exact source JSON, inputs, engine and outcome. Treat owner-supplied saved data as unverified.

The engine uses monthly stages, fixed-rate intervals, supplied costs, estimated future card minimums and externally spent new borrowing. It assumes no additional penalties or transactions beyond supplied terms. Repeated gaps can include carried arrears. Goal search is bounded and may miss better contributions. Sensitivity ranges reflect user assumptions. No real payments, credit-score forecasts or approvals are produced.

No new Supabase access or configuration was provided after PGRST205. No repeat probes or remote changes were made. Hosted login, schema visibility and signed-in persistence remain unverified. Complete [staging verification](PHASE_04_STAGING.md) before release. Phase 05 report ingestion and review is the recommended subsequent product phase. No Phase 05 implementation was started.

## Diff review

No deletions. Existing tests and migrations are unchanged. Preserved unrelated untracked 0.26.0, app/etxt, next-env.d.ts and public/. The two removed lines in the service diff are replaced by the extended operation type and request parser.

### Modified

- app/demo/page.tsx
- app/page.tsx
- components/ScenarioBuilder.tsx
- lib/security/decision-route.ts
- lib/supabase/decision.types.ts

### Created

- app/api/finance/simulate/route.ts
- components/FinancialActionBuilder.tsx
- components/ProjectionOutcomes.tsx
- components/Simulator.tsx
- docs/BALANCE_TRANSFER_MODEL.md
- docs/DEBT_CONSOLIDATION_MODEL.md
- docs/FINANCIAL_DIGITAL_TWIN.md
- docs/FINANCIAL_GOAL_SOLVER.md
- docs/FINANCIAL_SIMULATOR_ARCHITECTURE.md
- docs/LOAN_PREPAYMENT_MODEL.md
- docs/PHASE_04_BASELINE.md
- docs/PHASE_04_STAGING.md
- docs/SIMULATION_CALCULATION_ASSUMPTIONS.md
- docs/SIMULATION_EVENT_MODEL.md
- docs/SIMULATION_TEST_CASES.md
- lib/engines/goals/goal-planner.ts
- lib/engines/loan-analysis/balance-transfer.ts
- lib/engines/simulation/analysis.ts
- lib/engines/simulation/events.ts
- lib/engines/simulation/financial-simulator.ts
- lib/engines/simulation/templates.ts
- supabase/migrations/202612270004_projections.sql
- tests/e2e/projections.spec.ts
- tests/integration/projections.test.ts
- tests/unit/twin.test.ts
- docs/PHASE_04_REPORT.md
