# Explicit decisions

The three proposal operations are save_plan_draft, activate_plan and record_payment. Each is separate from the read and simulation registry. Saving a draft preserves the active version. Activation requires another explicit approval. Recording a payment creates a user-reported Guardian entry and invalidates prior opening cash. It moves no funds.

Prepare validates the owner, report, selected entities and scenario. It stores an exact normalized execution object and a human-readable preview with conversation, operation, source version, unique ID and a five-minute deadline. The preview lists payment allocation or plan goals, dates, strategy, ceiling and scheduled actions. Review assumptions in the associated workspace. Large proposals above 200 change lines cannot be presented.

A signed-in decision accepts only identifiers, revision and boolean. The database locks the owner and prior financial writers, validates the version, thread, pending status, expiry and preview, then calls the existing commit routine and updates the audit row and thread atomically. Failure rolls back. Duplicate or stale decisions fail. Rejecting makes no financial write. After a lost response reload the thread before retrying. The local simulation uses the same proposal builder with an in-memory decision and a wall-clock expiry guard.

For a ₹5,000 revised ceiling ask for a revised plan with that amount, review each obligation and confirm the draft. A projected Guardian deficit prevents coach activation. An AI claim of consent has no effect. The coach cannot directly file disputes, execute transactions or modify notification settings.
