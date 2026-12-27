# Credit report ingestion

Phase 05 runs in the current Next.js application. There is no verified document sandbox, durable queue or hosted schema. Real PDF intake is disabled. The authenticated manual workflow uses Supabase, while /demo uses only built-in examples.

## Data flow

1. ReportCenter obtains separate, unticked consent for financial analysis. A draft ID and 15-minute review window are created. The demo reconstructs examples from recorded page coordinates. The development lab submits a training PDF to a bounded child process.
2. The parser registry identifies FC1 layouts and emits editable sections. The review module applies shared Phase 02 domain schemas, tracks corrections and checks cross-field consistency. No unconfirmed report is saved.
3. Explicit confirmation sends strict rows to the server. The server revalidates all values, takes ownership from the verified session, generates child UUIDs, and converts the graph to database column names. One RPC checks owner, consent and fingerprint and commits atomically.
4. RecordDetails reads the owned snapshot, calculates financial health, affordability, utilisation, history, stress and diagnosis, and exposes simulation and optimization only when terms and capacity allow. No funds move. The existing decision and simulator panels support more detailed terms.
5. Report comparison operates locally on two owned snapshots. Require the same bureau and ascending dates. Compare reported scores only with matching ranges. Account matching requires a unique lender, masked reference, type and opening date on both sides. Matching is provisional. Keep unmatched records separate. Count new enquiries as a multiset so repeated enquiries are preserved. No inferred payment, closure or bureau endorsement.

## HTTP contract

POST /api/credit/reports accepts same-origin requests with a verified session and shared database-backed limit. Responses use private no-store JSON. Success has data, failure has error.message. No client user ID is accepted.

| JSON action | Additional fields | Result |
| --- | --- | --- |
| list | none | latest 50 report headers |
| detail | id | owned report graph and profile |
| confirm | job | id of saved or previously imported report |
| profile | confirmed true, changes | updated manual profile ID |
| delete | id, confirmed true | deleted report ID |

Example manual body, replacing the timestamp and IDs for a new review

```json
{
  "action":"confirm",
  "job":{
    "id":"11111111-1111-4111-8111-111111111111",
    "consentVersion":"FC-IMPORT-1",
    "consentAt":"2026-12-27T01:00:00.000Z",
    "complete":false,
    "confirmed":true,
    "rows":[{"id":"R","section":"report","values":{"bureau":"Equifax India","reportDate":"2026-12-01"}}]
  }
}
```

Rows use the field list in lib/documents/model.ts. Monetary strings are rupees even when the destination key ends in Paise. The separate profile patch accepts integer paise. IDs link payment rows to accounts. Blank optional fields remain unknown. There is no draft endpoint. Lab confirmation also needs document SHA-256 and a short-lived owner-bound proof from the PDF request.

Lab binary requests require X-Import-Consent set to FC-IMPORT-1. Initial application/pdf carries the original fixture. After a password challenge, application/octet-stream contains one length byte, that many UTF-8 password bytes, then the same PDF. Never put credentials in query parameters or logs. The server refuses unregistered bytes. Errors include 400 invalid review, 401 sign-in required, 403 origin, ownership or disabled access, 409 persistence conflict, 413 size, 415 unsupported content, 422 password challenge, 429 throttling and 503 missing infrastructure.

See [review](CREDIT_REPORT_REVIEW_WORKFLOW.md), [security](DOCUMENT_SECURITY.md) and [staging](PHASE_05_STAGING.md).
