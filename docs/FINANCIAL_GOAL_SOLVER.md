# Bounded contribution search

Solve from the starting snapshot independently of the proposed actions. Separately test goal completion along every proposal. Supported objectives are combined utilisation, account payoff, debt reduction, debt freedom, increased monthly cash and total emergency savings. Monetary targets are paise. The cash target is an increase above starting cash after commitments. Stop extras before the final cash measurement where possible.

Test zero, requested budget, capacity boundaries, direct utilisation or reserve estimates and two 16-step grids across budget and a wider ceiling. Every candidate goes through the same simulator. A wider trial can identify a funding gap. The fixed-budget extension adds at most 24 months within 120 periods and 600 account-months. At most 38 trials including extension. Money precision is one paise. Within-budget grid spacing is ceil(budget / 16) paise. This resolution is not a guarantee of optimality. No monotonicity assumption is required.

The first successful tested ceiling, first completion month, maximum observed debt reduction, budget difference and alternative date are estimates. Incomplete data or excessive work can be unsupported. No tested solution may simply reflect grid resolution. Interest, mandatory payments and timing matter.

For ₹85,000 on ₹1 lakh at zero cost and zero minimum, reaching 30% requires ₹55,000. A ₹10,000 monthly ceiling reaches it during month six. In Recovery the first ₹5,000 card minimums leave ₹65,000 on ₹1 lakh. The one-month 30% goal requires ₹35,000 extra.
