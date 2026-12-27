# FinCreds financial coach

The original educational coach, chat history, simulation explanations and five legacy AI routes remain available. The financial coach has a separate workspace on confirmed reports. The educational coach links to it. Open /demo and choose Explore financial coach for an isolated example with no services. Confirm the synthetic report to try contextual entry points in the broader workspace.

## Execution

A strict request enters lib/ai/coach/api.ts. It checks the configured origin, session, JSON type, size, body timeout and rate. The API reads owner records via the session. The orchestrator routes a bounded question, validates entity references, runs registered handlers, validates results, and optionally asks a provider to choose a presentation theme. Values come from tools. The response contains labelled panels, evidence, provenance, limitations, follow-ups, usage and an optional approval card. No generated scripts, HTML or arbitrary tool calls are interpreted.

## POST /api/ai/coach

Provide report as a UUID and action as one of the following.

- list takes optional search and offset and returns up to 15 owner headers plus provider and persistence availability. Search matches conversation titles.
- get takes id and returns the conversation. ask takes id, revision and input with matching conversation, question, language, assist and optional arguments. Start with a new UUID and revision zero. Currency arguments are integer paise.
- rename takes id, revision and title. delete takes id and revision.
- decide takes id, revision, proposal and explicit approve boolean. No body field can override the stored financial arguments.

Replies contain data or error.message and private no-store headers. Check validation and source data on 400, sign-in on 401, access on 403, stale versions on 409, body and media on 413 or 415, quota on 429 and hosted configuration on 503. Use history refresh after interrupted requests. Details are in the registry, approval, privacy and staging guides.
