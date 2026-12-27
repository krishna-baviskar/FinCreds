# Calendar and events

Dates are ISO India business dates. UTC calendar arithmetic avoids host time-zone shifts. Period one uses the as-of calendar month. Later period labels use anchored monthly anniversaries. January 31, 2024 recurs on February 29 and March 31. Dates before the snapshot or beyond the final month are rejected. Every occurrence is generated from the original anchor through its inclusive end date. Disabled events have no occurrences. Recovery starts in the specified month, exclusive of that month for the temporary effect.

The strict discriminated union in lib/engines/simulation/events.ts validates IDs, assumptions, dates, amounts and account references. Edit by retaining the ID. Remove by excluding it. Unsupported types, duplicate IDs and invalid recurrence fail validation.

| Stage | Actions |
| --- | --- |
| 1 | incomeUp, incomeDown, essentialUp, essentialDown, discretionary, reserve, withdraw, unexpected, limitUp, limitDown, rate, strategy |
| Accrual | Charge prior balances using this month's rate. Skip in period one. |
| 2 | spend, delay, borrow, transfer, consolidate |
| Settlement | Required payments, then funded reserve contributions |
| 3 | pay, monthly, prepay |
| 4 | close an active account with no balance |

Stages take priority over day of month. Within a stage use date then ID. This is monthly settlement with no intraday ordering. Earlier active assumption changes apply before new changes. Percentage shocks compound. An income cut of 100% simulates interruption. Use unexpected for medical or repair bills and essentialUp for housing increases. Reserve withdrawal requires sufficient known savings. Risk mode enables deliberate delays only. It does not waive funding checks.

Monthly repetition is available for extra payments, loan prepayments, spending, limit changes, withdrawals, delays and closure attempts. Income and expense adjustments persist until recovery, so they need no recurring entry. Execution and rejection histories are checked against all scheduled occurrence IDs and dates.
