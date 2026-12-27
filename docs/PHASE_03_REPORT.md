# FinCreds Phase 03 verification

Branch phase-03/decision-intelligence from 3874509. Implementation d973b28. Local verification passed. Hosted release is blocked pending [staging checks](PHASE_03_STAGING.md).

## Results

| Check | Baseline | Final |
| --- | ---: | ---: |
| Unit | 44 | 61 |
| Integration | 5 | 7 |
| Playwright | 11 | 13 |

[Baseline record](PHASE_03_BASELINE.md). npm run lint and npm run typecheck passed. npm run test passed 68 cases in 11 files. The separate tests/integration run passed seven cases across six files including isolated PGlite migration, owner isolation, atomic rollback and output replay. npm run test:e2e passed in 1.3 minutes. npm run build generated 13 pages successfully. npm audit reported zero vulnerabilities.

[Measurements](OPTIMIZATION_TEST_CASES.md) for 1, 5, 20 and 100 accounts were 22.36, 113.99, 377.73 and 2109.82 ms respectively over four strategies with a 12-period horizon.

## Walkthrough and assumptions

Open /demo for synthetic data or use the dashboard with an owned report and financial profile. Review the [diagnosis rules](CREDIT_DIAGNOSIS_RULES.md) for arrears, payment history, utilisation, cash flow, cost, enquiries and data quality. Inspect evidence, compare [stress scenarios](FINANCIAL_STRESS_MODEL.md) and check [proposed EMI fit](LOAN_READINESS_MODEL.md). Recommendations include dependencies, assumptions and verification steps.

[Allocation and projection](REPAYMENT_OPTIMIZATION_ALGORITHMS.md) use capped paise amounts. [Avalanche, snowball, utilization-first and hybrid](STRATEGY_COMPARISON.md) can produce different card ratios even when ₹10,000 extra reduces weighted utilisation from 70% to 60% in the zero-dues example. Missing costs can truncate forecasts. These estimates cannot guarantee savings, credit scores or approval.

## Authenticated JSON POST contracts

- /api/credit/diagnosis returns findings, history, usage, cash and stress.
- /api/finance/stress-test includes scenarios in diagnosis.stress.
- /api/finance/loan-readiness requires settings.proposed and returns loan.
- /api/finance/repayment/optimize returns one plan.
- /api/finance/repayment/compare returns all four plans.

Send reportId, settings and optional persist (default false). Example comparison body with unknown prepayment terms for initial review

```json
{
  "reportId": "00000000-0000-4000-8000-000000000001",
  "settings": {
    "asOf": "2026-12-27",
    "budgetPaise": 1000000,
    "budgetMode": "ADDITIONAL_PAYMENT_BUDGET",
    "strategy": "hybrid",
    "horizon": 12,
    "targetPercent": 30,
    "preference": "balanced",
    "interestBasis": "nominal-monthly",
    "terms": {}
  }
}
```

Use the owner's actual report UUID and terms keyed by account UUID. Confirm prepayment and monthlyFeePaise before relying on forecasts. See lib/domain/decisions.ts for shock, reserve, promotion and loan fields. Results include version, report dates, account summaries, diagnosis, loan, plans and recommendations. Successful persistence adds runId. Check individual plan status even on HTTP 200.

Requests use origin checks, verified session, bounded JSON, shared rate limiting and owner checks on server-loaded data. Responses use no-store. Handle validation errors (400/422), authentication and access errors (401/403), time or size limits (408/413), save conflict (409), throttling (429) and unavailable records (503).

## Persistence and limitations

202612270003_decisions.sql adds decision_runs with complete results and three child tables for findings, allocations and recommendations. Comparisons share a run so their settings and results stay together. fc_decision_input reads an owner snapshot. fc_save_decision checks the snapshot and writes atomically. RLS limits reads and direct table writes are denied. Authenticated clients can call the save function for their own data, so saved JSON is user-controlled and cannot serve as an attestation. Recalculate using source records before relying on a decision.

Hosted authentication settings were reachable but sampled REST tables returned PGRST205. No management token or direct database URL was available. No remote migration, signed-in hosted workflow or persistence test was performed. Verify staging before considering Phase 04 interactive scenario modeling. Phase 04 was not started.

## File review

No files deleted. The AI handler now imports its existing bounded body reader from a shared module. The dashboard and demo add a panel and the database type registry extends its existing tables. Existing tests and migrations are unchanged. Pre-existing untracked files remain outside these commits.

### Modified

- app/demo/page.tsx
- app/page.tsx
- lib/ai/handler.ts
- lib/supabase/database.types.ts

### Created

- app/api/credit/diagnosis/route.ts
- app/api/finance/loan-readiness/route.ts
- app/api/finance/repayment/compare/route.ts
- app/api/finance/repayment/optimize/route.ts
- app/api/finance/stress-test/route.ts
- components/DecisionPanel.tsx
- docs/CREDIT_DIAGNOSIS_RULES.md
- docs/FINANCIAL_STRESS_MODEL.md
- docs/LOAN_READINESS_MODEL.md
- docs/OPTIMIZATION_TEST_CASES.md
- docs/PHASE_03_BASELINE.md
- docs/PHASE_03_STAGING.md
- docs/REPAYMENT_OPTIMIZATION_ALGORITHMS.md
- docs/STRATEGY_COMPARISON.md
- lib/domain/decision-examples.ts
- lib/domain/decisions.ts
- lib/engines/diagnosis/credit-diagnosis.ts
- lib/engines/financial-stress/stress-detector.ts
- lib/engines/loan-readiness.ts
- lib/engines/optimization/allocation.ts
- lib/engines/optimization/repayment.ts
- lib/engines/recommendations.ts
- lib/security/decision-route.ts
- lib/security/request-body.ts
- lib/supabase/decision.types.ts
- supabase/migrations/202612270003_decisions.sql
- tests/e2e/decisions.spec.ts
- tests/integration/decisions.test.ts
- tests/unit/decisions.test.ts
- tests/unit/optimization.test.ts
- docs/PHASE_03_REPORT.md
