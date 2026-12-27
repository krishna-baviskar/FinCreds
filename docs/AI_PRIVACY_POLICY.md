# Privacy and retention

The financial coach sends no raw question, message history, document, name, note, account number, balance, dispute field or source identifier to a model. Its optional provider payload contains only language, permitted topic classes and fixed response options. Financial figures and task arguments stay inside FinCreds. The legacy educational chat still has its own disclosure and qualitative scope.

Question storage uses masking for long digit sequences, PAN-like values, email, credential markers and tokens. This is best-effort. Users should never enter credentials, OTPs or identity numbers. Never log the raw request or financial response. A private conversation can include masked account references, financial figures and a user-requested dispute draft. Edited textarea copies are not sent. The original generated draft is part of history.

Retention is 30 turns per thread and at most 2 MiB of serialized turns. Older turns roll off. Conversations remain until owner deletion or source/account deletion. Expired proposal payloads are cleared on later owner writes. Decided payloads are cleared immediately. Minimal usage reservations are pruned at the next reservation after 24 hours. No hosted cleanup scheduler is claimed. Apply approved retention and backup procedures before production.
