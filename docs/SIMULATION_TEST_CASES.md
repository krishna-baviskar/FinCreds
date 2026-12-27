# Simulation regression checks

Run npm run test -- tests/unit/twin.test.ts --reporter=verbose for isolated deterministic fixtures. Run npm run test -- tests/integration for migration and security checks and npm run test:e2e for the browser workflows.

| Case | Check |
| --- | --- |
| ₹20,000 extra and ₹5,000 recurring | One occurrence versus six allocations. Cap overpayment and keep input unchanged. |
| Scheduling | Reject duplicates, leap-day errors and out-of-horizon entries. Check same-day ordering and closure before later spending. |
| Income loss, risk and recovery | Show deficits, unpaid dues, withdrawal and subsequent recovery. |
| Limit increase | Change ratio without changing baseline debt. |
| Missing rates | Withhold complete estimates. |
| Loan and transfer | Compare both prepayment modes, rate reset, zero interest, fees and restricted principal. |
| Consolidation | Replace debt exactly, test reduced payments with higher cost and funding gaps. |
| Goals | Check zero budget, extra required, six-month target, reserve and bounded iterations. |
| Branches and security | Isolate duplicated plans, block mixed horizons and foreign users. Save two versions and check failed saves leave counts unchanged. |
| Mobile | Edit a copy, restore, inspect prepayments and switch chart at 360 px without API traffic. |

## Focused local measurement

Windows Vitest, one observation per case. Each includes a scheduled baseline, two recurring portfolio payments per proposal, monthly simulation, comparison and cost analysis. Timing excludes twin creation, transport, storage, chart rendering and optional goal search.

| Accounts | Months | Proposals | Milliseconds |
| ---: | ---: | ---: | ---: |
| 1 | 6 | 1 | 7.75 |
| 20 | 24 | 2 | 233.29 |
| 100 | 12 | 4 | 976.63 |
| 3 | 120 | 4 | 190.41 |

These measurements are development samples. Concurrent hosted latency is unknown. Bounds include 100 accounts, 100 actions per proposal, 1,200 occurrences per proposal, 120 months, four proposals, 6,000 combined account-months including baseline and 600 account-months per goal trial. The analyzer additionally limits portfolio allocation work to 1,200,000 summed squared starting account counts and loan schedule work to 12,000 months. The API body limit may bind first.
