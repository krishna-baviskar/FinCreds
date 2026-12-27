# Payment Guardian

Open a confirmed report in the dashboard or complete the synthetic import in /demo. Choose Open Payment Guardian and disputes below the plan builder. Demo state lasts for the mounted report. It uses no account, notification credentials, storage or AI. The signed-in workspace is scoped to the selected source report. It does not merge overlapping snapshots.

## Contract

POST /api/finance/guardian with same-origin JSON and a verified session. Use { "action":"load", "report":"<report UUID>" } to get the current aggregate. A change also takes a request UUID, the expected integer revision and a strict command object. Use action "change". The server derives the user, account scope, source, timestamp and financial state. The command union in lib/guardian/state.ts defines the following operations.

- add and edit manage obligations. pay, correct and reverse manage self-reported payments.
- cash, flow and remove maintain dated cash inputs.
- preferences and read control the inbox.
- open, evidence, letter, transition, follow and verify manage disputes.

Success returns data. Errors return error.message. Expect 400 for bad commands, 401 or 403 for access checks, 409 for conflicts, 413 for size, 415 for media type, 429 for shared quota and 503 for unavailable configuration. Reload after conflicts. Preserve the original request UUID on retries. The page creates a new UUID per submission. If an acknowledgement is lost, refresh before re-entering a transaction.

## Trust boundary

The existing session reads fc_decision_input and owner records under RLS. Guardian writes use a separate server-only client with FINCREDS_GUARDIAN_SERVICE_KEY. Leave unset until staging is approved. No client-provided owner or unrestricted RPC name passes through. Strict request schemas, shared rate limiting, bounded streaming body with timeout, owner checks, escaped text and private no-store responses apply. Neither raw report files nor credentials belong in this aggregate.

Migration 007 adds guardian_books, guardian_events and guardian_jobs. Each commit locks the owner, checks the revision, validates allocations and appends the event batch with reminder scheduling in one transaction. Report deletion cascades. The plan view derives linked payment progress from current allocations. The existing definition, payment history and reported balances remain untouched. Use explicit Phase 06 draft and approval controls to change commitments. There is no automatic budget transfer from a daily projection.

Bounds per report include 200 occurrences, 200 cash events, 300 payments, 30 cases, 500 revisions and 8 MiB of stored state. Calendar, ledger, inbox and journal show ten rows per page. API reads return one bounded aggregate. Large histories, stale tabs and the shared quota require staging load tests.
