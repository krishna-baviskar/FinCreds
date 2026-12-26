# Security and release checks

Proxy refreshes dashboard cookies and issues a CSP nonce. Protected operations independently verify the user. SSR requires browser-readable cookies. Keep untrusted output as text. The server-only maintenance module is unused by app routes. Never put privileged credentials in public variables.

AI routes check origin, content type, 32 KiB streamed size, strict schemas, ownership and a shared PostgreSQL counter. The counter denies direct user access. Quota failures block provider calls. Body reads have a five-second deadline, server Supabase fetches eight seconds and AI calls twenty seconds without retries. Add edge controls for anonymous traffic, signup abuse, request sizes and total provider spend.

Responses use data or error.message. Errors include 400, 401, 403, 408, 413, 415, 429, 502 and 503. Exclude bodies, cookies, callback query strings, prompts and provider responses from platform logs. Protected pages render dynamically. AI responses specify private no-store. Configure the HTTPS app URL for production HSTS. Inline styles support component positioning.

Explicit AI requests transmit synthetic examples to OpenAI. No automatic redaction of user-authored free text is guaranteed. Review retention, consent, deletion and incident procedures before real data use.

Two metadata-only requests returned HTTP 401 with local public configuration. Verify project URL and key pairing, inspect live policies and tables with authorized access, and rehearse on staging. Legacy tables remain untouched. Exercise confirmation, recovery, refresh, logout, live RLS and provider availability with test accounts. No production migration or paid AI call was made. npm audit is point-in-time. ESLint 9 emitted an end-of-support warning. Plan a compatible tooling update.

## Phase 01.1 follow-up

Auth settings responded successfully with the configured public key. REST root metadata requires privileged access. The public API reported PGRST205 for the three FinCreds tables. Confirm project selection and schema exposure before migration. See PHASE_01_RECOVERY_REPORT.md. Scenario labels and descriptions are stripped before provider calls. Coach questions and recent conversation are sent after validation, so provide only synthetic examples.
