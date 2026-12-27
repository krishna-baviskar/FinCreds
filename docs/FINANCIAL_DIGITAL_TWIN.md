# Financial digital twin

FinancialDigitalTwin carries schema 1, engine 4.0.0, owner, evaluation date, report IDs, a source revision label and the parsed Phase 03 report, financial profile and account terms. The revision label combines report ID with update timestamps and date. It is not a content hash. Saved versions retain the exact source JSON under a separate UUID.

ACTUAL denotes the authenticated source snapshot, including self-reported records. Check provenance and verification status before using it. DEMO uses synthetic fixtures. SIMULATED denotes a projection only. No score is generated. The recovery fixture adds a hypothetical 24 remaining instalments for comparing prepayment options.

Zod parsing copies input. Each run clones the twin data before adjusting balances, rates and dues. Baseline and sibling proposals do not share mutable accounts. No simulated state is written back to a profile, bureau report or account. The saved scenario is sensitive and subject to the report's retention and deletion lifecycle.

Missing income, obligations, required rates, carried account fees, limits, liability or source coverage can prevent a complete projection. Unknown savings prevent withdrawals and reserve solving. Incomplete results may contain an earlier trace. Suppress differences and avoid treating those rows as a full projection.
