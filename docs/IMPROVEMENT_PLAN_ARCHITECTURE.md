# Improvement plans

RecordDetails embeds RecoveryPlan beside the existing diagnosis and strategy comparison. In /demo, open Explore a synthetic credit report, consent, extract the sample, confirm coverage and review, then confirm the practice import. Generate and approve a plan. Review available cash and account terms before recording a due amount. Update the balance separately, model lower income, open a review and generate a revised draft. Demo state lives in component memory. Dashboard users open a report from history, then refresh versions inside Plan history.

A plan describes a report, profile, version, parent, engine, goals, baseline, staged actions, assumptions and projected periods. A Book combines this with execution state, holds, observations, milestone states and a journal. Read models use the Book without running the solver. Diagnosis and optimization references identify calculations within generation. They do not reference independently persisted decision_runs. Existing educational exercises remain separate.

## Contract

Send same-origin JSON POST /api/credit/plans. Use a verified session. Responses contain data or error.message. All currency fields are integer paise.

- list accepts an optional offset up to 10000 and returns up to 20 owner headers, newest first.
- get requires a version UUID id. It returns one complete Book. UI pages contain 12 actions and 20 journal rows. The server returns the bounded aggregate, including its journal.
- generate takes a confirmed reportId, requestId (also the new version ID), optional parent and options. Supply days, strategy, budget, terms and one to four goals. Optional fields include incomeDate, threshold and reason. The server derives owner, dates, version and source data.
- change takes id, expected revision, unique requestId and command. A plan command requires approved true and to. An action command includes action ID, to, day, optional amount, method, note and evidence label. A goal command takes goal ID and paused. Observe takes reportId. Balance takes account, balance and day. Use lowercase kind values. Reuse the request UUID only for a retry.
- Expect 400 for invalid inputs, 401 for sign-in, 403 for origin or unavailable records, 409 for conflicts, 413 for size, 415 for media type and 429 for rate limiting. Reload after conflicts. The app shares its authenticated rate limit across requests.

Strict schemas, bounded reads, session-scoped queries and no-store replies guard the API. Notes allow limited characters and reject long digit sequences and PAN-like text. Avoid identifiers even in short notes. React escapes text. No payment execution, lender contact, AI calls, document storage or scheduled notifications occur here.
