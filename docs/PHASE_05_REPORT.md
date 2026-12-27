# Phase 05 · Credit report ingestion

Branch phase-05/report-ingestion at implementation 6f9ca0f, based on 4b5f725. Local synthetic and manual import verification passed. Production PDF intake remains disabled.

## Verification record

| Suite | [Baseline](PHASE_05_BASELINE.md) | Final |
| --- | ---: | ---: |
| Unit | 90 | 110 |
| Integration | 9 | 12 |
| Playwright | 15 | 18 |

npm run lint and npm run typecheck passed. npm run test passed 122 tests in 18 files. A separate npm run test -- tests/integration passed 12 in nine files, including isolated PGlite with all five migrations. npm run test:e2e passed 18 Chrome cases in 47.7 seconds. npm run build generated 15 pages and included the new route. npm audit reported zero vulnerabilities for the npm dependency tree. Python dependency advisories were not separately audited.

Focused document tests exercised live pypdf extraction, cancellation, timeout, wrong and correct password handling, malformed data, image-only and excess pages, active actions, external links, attachments and owner-bound confirmation. The signed-in route tests mock authentication. The production password workflow and live signed-in persistence have not been exercised.

## What works locally

On /demo open Explore a synthetic credit report. Select an original two-page example, inspect its PDF, correct extracted fields and explicitly confirm a local practice import. The demo uses pre-extracted coordinates from the same worker and never sends entries to the server. Existing educational, credit, simulator and AI tests passed.

Authenticated manual entry captures a score, range, report date, account terms, arrears, repayment periods and enquiries. Optional financial inputs can be completed separately. Field-level review, status and source pages distinguish unknowns, conflicts and user corrections. History and earlier-report comparison preserve snapshots and avoid summing across bureaus. [Workflow](CREDIT_REPORT_REVIEW_WORKFLOW.md) and [provenance](FIELD_PROVENANCE_MODEL.md).

The bounded development lab accepts only registered synthetic PDF bytes. Adapters cover FC1 test headings for TransUnion CIBIL, Experian India, Equifax India, CRIF High Mark and a generic reviewer. All real formats remain unverified. [Matrix](BUREAU_PARSER_COMPATIBILITY.md) and [PDF model](PDF_EXTRACTION_MODEL.md).

[Measured extraction](EXTRACTION_BENCHMARKS.md) matched 387/387 expected fields on seven synthetic examples with zero incorrect emissions, including 70 monetary fields and 63 calendar fields. No defaults counted for missing fields. The shared layouts are unsuitable for estimating performance on actual bureau reports.

## Persistence and integration

POST /api/credit/reports handles lab upload, confirmation, list, detail, profile completion and deletion. Review drafts and comparison stay in memory. Migration 202612270005_imports.sql adds credit_report_imports and fc_confirm_report. Confirmation uses a per-owner transaction lock, fingerprint uniqueness, owner checks, existing financial tables and minimal audit metadata. Existing monthly profiles are retained. Tests verified retries, ownership isolation, historical preservation, rollback and cascading deletion.

Confirmed data flows to financial health, utilisation, diagnosis, affordability, stress, the repayment strategies and the financial digital twin. Incomplete coverage or missing terms limit forecasts. A user-confirmed entry is not independently verified. Authenticated users can submit their own data through existing database permissions. Never treat client-originated records as bureau attestations.

[Architecture and API](CREDIT_REPORT_INGESTION_ARCHITECTURE.md) · [Security](DOCUMENT_SECURITY.md) · [Retention](DATA_RETENTION_POLICY.md)

## Outstanding release conditions

The previous Supabase PGRST205 issue remains unresolved. No changed credentials or deployment permissions were supplied. No remote requests or migrations were made. Complete [staging verification](PHASE_05_STAGING.md), provide independent worker isolation and privacy review, and validate authorized samples before enabling real uploads. OCR and durable background processing are unavailable. The local password tests used synthetic encryption. No claim of regulatory compliance, bureau partnership or real-world accuracy is made.

Phase 06 could build persistent action plans and progress tracking after those checks. It was not started.

## File review

No files deleted. Existing tests, financial models, components and prior migrations remain in place. The two removed lines in the security diff were replaced with exported declarations so the new route can reuse the existing database decoding helpers. Unrelated 0.26.0, app/etxt, next-env.d.ts and public/ remain untracked.

### Modified

- app/demo/page.tsx
- app/page.tsx
- lib/security/decision-route.ts
- lib/supabase/database.types.ts

### Created

- app/api/credit/reports/route.ts
- components/RecordDetails.tsx
- components/ReportCenter.tsx
- docs/BUREAU_PARSER_COMPATIBILITY.md
- docs/CREDIT_REPORT_INGESTION_ARCHITECTURE.md
- docs/CREDIT_REPORT_REVIEW_WORKFLOW.md
- docs/DATA_RETENTION_POLICY.md
- docs/DOCUMENT_SECURITY.md
- docs/EXTRACTION_BENCHMARKS.md
- docs/FIELD_PROVENANCE_MODEL.md
- docs/PDF_EXTRACTION_MODEL.md
- docs/PHASE_05_BASELINE.md
- docs/PHASE_05_STAGING.md
- lib/documents/analysis.ts
- lib/documents/confirmation.ts
- lib/documents/model.ts
- lib/documents/normalize.ts
- lib/documents/review.ts
- lib/engines/report-comparison.ts
- lib/parsers/bureau-detector.ts
- lib/parsers/pdf-extractor.ts
- lib/parsers/registry.ts
- lib/security/import-route.ts
- supabase/migrations/202612270005_imports.sql
- tests/e2e/import.spec.ts
- tests/fixtures/reports/.gitignore
- tests/fixtures/reports/generate.py
- tests/fixtures/reports/locked.json
- tests/fixtures/reports/preview5-0.png
- tests/fixtures/reports/preview5-1.png
- tests/fixtures/reports/samples.json
- tests/integration/import-route.test.ts
- tests/integration/import.test.ts
- tests/unit/import.test.ts
- tests/unit/pdf.test.ts
- tests/unit/report-quality.test.ts
- workers/extract.py
- workers/requirements.txt
- docs/PHASE_05_REPORT.md
