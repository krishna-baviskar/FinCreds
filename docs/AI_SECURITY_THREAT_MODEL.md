# Security review

Untrusted inputs include report fields, extracted text, lender names, notes, historical prompts, incoming references and any provider response. Pattern checks catch common injection and fake approval requests. The independent controls are strict schema parsing, owner-scoped retrieval, a static registry, provider isolation, a closed renderer and explicit decisions with stored arguments.

A malicious lender name cannot instruct the model because it is absent from the payload. A provider returning a fake amount, chart, system instruction or tool call fails the focus-only schema. A new prompt cannot approve a pending change. A stolen UUID alone cannot authorize reading or deciding another user's thread. No SQL, shell, arbitrary URL, payment execution, automatic filing or raw document ingestion is available from a tool.

The service client can write a conversation and reserve quota. Keep its key off the browser, review broad service privileges, and restrict the server's role before production. Session RPCs recompute the current source stamp and require the correct owner. Test concurrent changes in separate sessions. The Phase 06 direct writer accepts owner-supplied plan JSON. The new gateway does not make those old rows attested evidence. Review prior write surfaces and data retention before release.

Known residual risks include stale previously displayed results, partial pattern coverage, mistakenly entered amounts, process-local breaker scope and lost acknowledgements. Source changes prompt reload. Check real account records separately.
