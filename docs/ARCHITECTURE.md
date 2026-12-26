# Architecture

The server verifies the account, retrieves the latest 50 owned simulations and filters invalid snapshots. Dashboard edits stay local until saved. Server actions validate and write through a cookie-bound client. One PostgreSQL row stores the entire snapshot atomically. Concurrent updates use last-write-wins.

lib/validation/simulation.ts accepts a fixed YYYY-MM start and up to 32 schedules. Unique action IDs, explicit frequencies and nonoverlapping executions of the same normalized label are required. Duration must fit in 24 months. Calendar months survive reload. Timestamps use Asia/Kolkata for display. Currency formatting takes bounded integer paise.

lib/engines/simulation.ts starts each point from the baseline. A one-time action fires once and its illustrative effect accrues over the duration. Monthly actions fire once per scheduled period and split the same total across executions. Contribution at period k equals impact × min(k, duration) / duration, starting at k = 1. Only the displayed sum is clamped and rounded. No account balances, interest or bureau algorithm are calculated.

The fresh migration defines fc_simulations.snapshot.baseScore as the sole baseline. Derived scores are recomputed. No score_model or parallel profile fields exist. fc_insights stores analysis, risk and plan text. The fc_record function locks the parent and compares snapshots before saving. Updates invalidate prior insights. SQL enforces shape and basic bounds. Zod validates complete schedules on application reads and writes. Type definitions are manually aligned pending schema access.

Five thin routes share lib/ai/handler.ts. Custom scenario output passes strict validation before entering the engine. Commentary renders as plain text. Chat is transient. The last four question and answer pairs provide context for a follow-up.
