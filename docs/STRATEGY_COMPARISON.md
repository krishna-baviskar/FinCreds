# Comparing repayment plans

Use identical inputs and horizon. Compare required, additional and unused funds, individual and weighted utilisation, overdue balance, interest, fees, accounts cleared, remaining debt and payoff period. Read status and warnings first. A shorter partial projection cannot establish savings. Ranking is greedy with deterministic account ID ties. There is no proof of global optimality.

| Strategy | Order after required payments | Trade-off |
| --- | --- | --- |
| Avalanche | Highest known annual rate plus 1200 times monthly fee divided by remaining balance when full payoff is affordable | Immediate cost ranking may change with promotions. Unknown rates are skipped in this step. |
| Snowball | Smallest eligible remaining balance | May leave expensive debt outstanding. |
| Utilization-first | Over-limit amounts first, then highest starting ratios toward target, then cost | Does not continuously equalise ratios. |
| Hybrid | Over-limit first, then interest, smallest, utilisation or balanced preference | Balanced uses the higher of the second band and target before cost ranking. |

Two cards have ₹50,000 limits each. A owes ₹45,000 at 36%, B owes ₹25,000 at 30%. Assume zero current dues, zero fees, confirmed eligibility, ₹10,000 extra, sufficient income and a 30% target. A larger ₹80,000 instalment loan at 15% does not enter the utilisation denominator.

Avalanche, utilisation-first and default balanced hybrid put ₹10,000 on A. Card ratios become 70% and 50%. Snowball pays B, yielding 90% and 30%. Both totals are ₹60,000 divided by ₹100,000, or 60%, down from 70%. Next card interest is ₹1,675 versus ₹1,725. With the demo's ₹3,000 and ₹2,000 card dues the combined balance instead becomes ₹55,000. The loan's ₹4,000 EMI is separate.
