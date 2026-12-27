# Financial engine formulas

All public money inputs and outputs use integer paise. Rates are percentage numbers, so 12 means 12 percent. Use the pure modules under lib/engines directly. Monetary intermediates use Decimal.js at 64 significant digits or exact safe-integer arithmetic. Arithmetic overflow throws. Round monetary results to the nearest paise, ties away from zero. For example ₹1.25 becomes 125 paise, ₹10,000 becomes 1,000,000 and a half paise becomes one paise. Prefer decimal strings when converting rupees. paiseToRupees returns a two-place string. formatINR applies Indian grouping separately from the exact fractional digits.

## Revolving credit

For balance B, limit L and target T, utilisation is 100 × B / L. Aggregate only eligible pairs as 100 × sum(B) / sum(L). Sum positive headroom max(L − B, 0) and excess max(B − L, 0) separately. A target payment equals max(0, B − floor(L × T / 100)). Flooring the allowed balance ensures the target is met. Projected balance subtracts at most B. Individual projections assume the target payment. The combined projection uses the specified portfolio payment and does not allocate it.

₹45,000 on ₹50,000 gives 90%. ₹30,000 on ₹1,50,000 gives 20%. Together ₹75,000 / ₹2,00,000 gives **37.5%**. A ₹15,000 repayment would reach an illustrative 30%. A ₹54,000 balance on ₹50,000 gives 108% and ₹4,000 excess.

## Cash flow

For each liable account use the revolving minimum or the installment EMI plus overdue minus documented overlap. Essential spending excludes debt. Net monthly flow equals income minus essential spending, discretionary allocation, obligations and reserve contribution. Capacity is max(flow, 0). Deficit is max(−flow, 0). DTI is 100 × mandatory payments / net monthly income. A zero denominator yields null.

₹60,000 − ₹25,000 − ₹5,000 − ₹15,000 − ₹5,000 gives **₹10,000** additional capacity and 25% DTI. In fixture C, ₹15,000 minimum + ₹9,000 overdue − ₹5,000 overlap + ₹12,000 EMI gives ₹31,000 mandatory. This leaves a ₹24,000 shortfall and zero additional capacity.

## Interest

- Simple or daily estimate = principal × annual percent / 100 × days / supplied days per year.
- Periodic estimate = principal × r × periods. Monthly input uses monthlyPercent / 100 directly. Nominal annual input uses r = annual percent / (100 × periods per year).
- Compound interest = principal × ((1 + r)^periods − 1). Effective annual percent = 100 × ((1 + r)^periodsPerYear − 1). This assumes reinvestment.
- Reducing balance interest sums each opening balance × monthly r rounded to paise before subtracting the principal paid at period end. Fees are separate, with total cost equal to interest plus supplied fees.

At 36% nominal annually with 12 periods, r is 0.03. ₹50,000 outstanding for one full month gives **₹1,500** estimated interest with no fees.

## Fixed EMI and schedule

Use r = nominalAnnualPercent / 1200 and n monthly installments. EMI = P × r × (1 + r)^n / ((1 + r)^n − 1), or P / n at zero interest. ₹5,00,000 for 36 months at 12% gives **₹16,607.15** to the nearest paise. A reference rounded to two places has a one-paise comparison tolerance. The test checks exact rounded paise.

```ts
import { amortize } from '@/lib/engines/amortization'
const schedule = amortize({
  principalPaise: 50000000, nominalAnnualPercent: 12, months: 36,
  firstPaymentDate: '2027-01-31', feePaise: 0, extraPaise: 0
})
```

Each row charges rounded interest on opening principal. Scheduled principal is the payment less interest, limited to the outstanding principal. First payment here includes ₹5,000 interest and ₹11,607.15 principal. Additional principal is capped at the remaining amount. Closing balance carries forward. Final scheduled principal equals all remaining principal. Total repayment includes actual principal, interest and fees. The EMI summary uses this same schedule, so it reflects final rounding. No account optimisation is performed.

## History

Age is the difference in calendar month indices, including closed accounts. Punctuality equals 100 × on-time / (on-time + late + missed). Unknown, partially paid and unreported rows and internal month gaps are outside this denominator. The enquiry window of N days includes the as-of day and preceding N − 1 calendar days. The health view uses 90 days and permits earlier reports from the same user and bureau solely to find a dated score.
