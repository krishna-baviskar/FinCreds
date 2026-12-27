# Credit diagnosis v3.0.0

Each finding links the report and applicable account to observations with source ID, field, value, unit, observation date, verification status, calculation method and assumptions. Use the evaluation date to reproduce a run. A missing value is evidence of a gap only.

| Rule IDs | Evidence and interpretation |
| --- | --- |
| FLOW, NO_ROOM, UNFUNDED | Compare protected cash flow, remaining capacity and required payments to income after essentials. Check shortfalls before discretionary payments. |
| BURDEN, BORROWING, SHOCK | Compare debt service to the selected income threshold, inspect reported dependence on borrowing and isolate adverse cash scenarios. |
| INPUTS, CONFLICT | Review missing or inconsistent income, expenses and obligations. |
| CARD_USE, TOTAL_USE | Compare eligible individual ratios and the ratio of summed balances to summed limits with configurable bands (30, 50 and 75 percent by default). Above 100 percent means over limit. |
| ARREARS, DUE | Use current overdue balances and due dates relative to the evaluation day. The default planning window is 14 days. |
| HISTORY_ plus payment status, GAPS, THIN | Inspect recorded months, repeated delays and history coverage. A past delay alone cannot establish current arrears. |
| FIELDS, STATUS, OWNER, SIMILAR, REVIEW | Check missing fields, account state, liability, similar references and inconsistent records with the provider before acting. Similarity alone cannot establish duplication. |
| NEW, COST | Check recent openings and known positive rates on active debt. |
| SCORE_MISSING, ENQUIRIES | Flag unavailable reported scores and review recent enquiry types within 90 days. No score is inferred. |

Priority 1 is most urgent. Protect essentials and address immediate payment problems before ratio or cost goals. Lower urgency items include record maintenance. Within a priority, levels 1 and 2 sort by due date (absent dates first), then the interest preference sorts higher rates first, then the stable finding ID breaks ties. Each finding carries its reason and suggested verification or action. Bands are planning choices without bureau endorsement.
