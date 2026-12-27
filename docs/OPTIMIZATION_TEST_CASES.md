# Regression and performance

Run npm run test -- tests/unit/decisions.test.ts tests/unit/optimization.test.ts --reporter=verbose. Inspect zero and excess budgets, negative cash flow, unavailable income and rates, restricted accounts, arrears overlap, weighted utilisation, deterministic ties, reserve protection, duplicate IDs, simulated charge changes and growing balances. Generated portfolios check the strategies against reconciliation invariants.

Run npm run test -- tests/integration for API and database isolation, replay and rollback. Run npm run test:e2e for the mobile synthetic walkthrough, anonymous route checks and existing simulator workflows.

Local Windows Vitest measurement of four strategies with a 12-period horizon in one focused run, excluding transport, rendering and database operations.

| Synthetic accounts | Elapsed ms |
| ---: | ---: |
| 1 | 22.36 |
| 5 | 113.99 |
| 20 | 377.73 |
| 100 | 2109.82 |

Single observations vary with machine load. Cost ranking may repeatedly sort eligible balances and the validator searches rows by identifier. Large portfolios can occupy the executing thread for seconds. The 36-period maximum and concurrent hosted load have no measured latency guarantee.
