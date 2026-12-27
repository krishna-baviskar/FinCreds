# Payment allocation and review

PaymentRecord stores a request ID, owner, account, payment date, creation timestamp, amount, source, verification, optional reference and note, obligation splits, action links and reversal reference. Use positive integer paise. Explicit splits must be unique and on one account. The suggested split covers mandatory dues by date before extra items. The unallocated residual stays visible. For ₹5,000 recorded against ₹3,000 due and ₹2,000 extra the ledger counts ₹5,000 once.

A correction validates replacement splits after excluding the old ones. Reverse a mistaken amount and record the corrected payment. Reversals retain the original record. Do not infer the lender's allocation. Reconfirm current cash after a payment or reversal.

Plan reconciliation joins allocation IDs to linked obligations, projects the amount and user confirmation onto a copy of the plan and includes each linked split once in the review journal. A ₹1,000 payment against a ₹4,000 action displays ₹3,000 remaining. Reversal removes that effect. The SQL guard checks the Phase 06 writer against linked obligations under the same owner lock. Reopen the Guardian workspace to load this overlay. Underlying plan execution state and prerequisites are separate. Review and reconcile before generating a replacement. An unlinked duplicate entered with a new identifier cannot reliably be detected.

Reduction validates ownership, inactive items, duplicate IDs, remaining amounts and totals. A single expected revision protects the aggregate. A stale competing edit fails and requires reload. The database rejects allocation totals above a payment and commits the book, batch receipt and jobs together.
