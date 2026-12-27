# Repayment calculations

Use integer paise, decimal rate arithmetic and Phase 02 money rounding. Validate the report graph and ownership first. A plan covers at most 100 accounts and 36 periods. Missing coverage, ambiguous dues, unconfirmed terms and conflicting data require review. Only valid plans generate payment actions.

1. Protect essentials and the higher of the reserve floor and stated reserve contribution. Required payment equals scheduled minimum or EMI plus arrears less the amount already included. Already scheduled funds count within the first obligation. Never add them again.
2. Reject unfunded obligations. TOTAL_PAYMENT_BUDGET includes dues. ADDITIONAL_PAYMENT_BUDGET adds a discretionary ceiling after dues. Recompute room each month within protected income. Leave unallocatable funds unused.
3. Apply the selected [strategy](STRATEGY_COMPARISON.md) only to eligible balances with explicit prepayment permission. Validate account amounts, restrictions and funding. Each closing balance equals opening plus charges less required and extra payments.
4. Pay immediately against reported amounts in period one. From period two charge the prior closing balance times the applicable nominal annual percentage divided by 1200, plus the supplied monthly fee on positive balances. Stop before unknown costs. Promotional periods use the applicable rate and require subsequent terms for later periods.
5. Recompute card minimums from a supplied percentage or the initial minimum net of included arrears divided by initial balance. Cap EMI at payable balance and settle at stated maturity. Track original principal outstanding as the lesser of prior principal and remaining balance. Stop on payoff or horizon. A null duration gives no payoff date. A partial schedule ending at a funding gap is for review only.

For example, a ₹3,000 minimum containing ₹2,000 overdue still requires ₹3,000. With ₹1,000 already scheduled, ₹2,000 remains to arrange. If ₹45,000 is reduced by ₹3,000 required and ₹10,000 extra, the next opening principal is ₹32,000. At 36% nominal the next charge is ₹960 before fees.

No further purchases, missed payments, fee changes, daily accrual, lender-specific grace periods or income changes are modeled. Confirm payoff quotes and any penalties separately. No transfers are initiated.
