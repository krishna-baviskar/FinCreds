# Financial simulator architecture

Open the first panel on /demo for synthetic examples. On /, the workspace appears for an authenticated user with an owned credit report. The previous scenario builder links to it. The score exercise and its saved history remain separate.

## Engine

The React layer composes FinancialActionBuilder, Simulator and ProjectionOutcomes. The simulation directory owns validated actions, schedules, isolated state, comparison, template selection and analysis. Goal search and contract comparisons are in goals and loan-analysis. No React, network, AI or database client is needed for a projection.

1. Build a [validated twin](FINANCIAL_DIGITAL_TWIN.md) with Phase 03 decision validation, protected cash, stress tests and Phase 02 affordability.
2. Expand [events](SIMULATION_EVENT_MODEL.md), settle [monthly state](SIMULATION_CALCULATION_ASSUMPTIONS.md) and verify debt, payments and event identities. Reuse calendar, money, utilisation, interest, amortization, EMI, readiness and repayment allocation functions.
3. Simulate a no-action scheduled baseline and one to four proposals from the same source. Compare costs, delays, obligations, repayment, utilisation, closures and cash. Contract views cover [prepayment](LOAN_PREPAYMENT_MODEL.md), [transfers](BALANCE_TRANSFER_MODEL.md) and [consolidation](DEBT_CONSOLIDATION_MODEL.md).
4. Optional [goal search](FINANCIAL_GOAL_SOLVER.md) tests separate monthly ceilings. The proposal table also evaluates the selected goal along each existing run.
5. Store a new immutable version only on explicit save. Demo saves use session component state, limited to 20, and clear on profile switch or refresh.

## API contract

POST /api/finance/simulate handles a single plan, comparisons, goal search, loan analysis and sensitivity through one authenticated route. The caller sends JSON with reportId, Phase 03 settings, plans, optional goal, persist, parent and load. Example with illustrative IDs and date

```json
{
  "reportId":"00000000-0000-4000-8000-000000000001",
  "settings":{
    "asOf":"2026-12-31","budgetPaise":0,"budgetMode":"ADDITIONAL_PAYMENT_BUDGET",
    "strategy":"hybrid","horizon":6,"targetPercent":30,"preference":"balanced",
    "interestBasis":"nominal-monthly",
    "terms":{"00000000-0000-4000-8000-000000000011":{"prepayment":"allowed","monthlyFeePaise":0,"minimumPercent":5}}
  },
  "plans":[{"name":"Extra 5000","horizon":6,"strategy":"avalanche","actions":[
    {"id":"extra","date":"2026-12-31","type":"monthly","frequency":"monthly","amount":500000}
  ]}],
  "goal":{"type":"utilization","target":30,"budget":500000,"horizon":6},
  "persist":false
}
```

Use actual owned IDs. The shared settings define source assumptions. Projection horizon, initial strategy and extra amounts come from each plan and its actions. Shared settings.horizon retains its Phase 03 maximum of 36. Proposals allow 120. Use identical proposal horizons. Risk mode defaults off. All money fields are integer paise.

The success envelope contains data with actual, projection and optional saved id. Inspect baseline and results for valid, review, incomplete or shortfall status. The projection includes assumptions, event traces, warnings, monthly account results, deltas, contract analysis, ranges and optional solver results. To reload, include load with the saved UUID and a valid request envelope. Response data includes the saved inputs, outcome, revision and engine version. A subsequent save with parent retains the old result.

The handler checks origin, verified session, JSON content type, size, timeout, quota and strict schema. It loads owned financial data through fc_decision_input and checks child references. Safe failures include 400 invalid input, 401 missing session, 403 origin or ownership, 408 timeout, 409 save conflict, 413 oversized, 415 content type, 422 unsupported calculation, 429 rate limit and 503 unavailable source. Responses are private and no-store.

## Storage and trust

Migration 202612270004_projections.sql adds financial_scenarios and fc_save_projection. The existing fc_simulations check requires an educational score. Decision runs have distinct rule and operation constraints. The new relation stores exactly one comparison bundle per version without duplicating financial accounts or changing either existing schema. Composite foreign keys scope parent and report to the owner. A database function compares the expected source, resolves the parent, increments branch depth and inserts once. Sibling branches can have the same revision and distinct UUIDs.

Only owner reads are granted on the table. Authenticated clients can invoke the save function for their own data, so historical output remains user-controlled. It must never be treated as verified source material. The UI shows the current snapshot alongside restored historical results. Re-running uses the current source. Review the as-of date and changed terms before comparing versions. [Staging procedure](PHASE_04_STAGING.md).
