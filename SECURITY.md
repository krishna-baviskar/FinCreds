# Security Policy

## Supported Versions

| Version / Branch | Supported |
| --- | --- |
| `main` (latest commit) | Yes — active fixes |
| `v1.0.0` (Android preview) | Preview only — upgrade to newer releases when published |

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Instead, please report security issues privately using GitHub's **Security → Report a vulnerability** (Private Vulnerability Reporting) feature on this repository:

- https://github.com/krishna-baviskar/FinCreds/security/advisories/new

Include:

- A concise description of the vulnerability and affected file/route
- Minimal reproduction steps using **synthetic data only**
- Potential impact (authentication, RLS isolation, XSS, CSRF, SSRF, injection, AI prompt/data exposure, or supply chain)
- Suggested remediation, if known

## What Not to Submit

- Real credit reports, bank statements, PAN/Aadhaar numbers, phone numbers, card/account numbers, or passwords
- Live tokens, cookies, API keys, or `.env.local` contents
- Denial-of-service or automated stress testing against hosted deployments without explicit permission

## Security Architecture & Known Limits

FinCreds enforces server-side auth verification, Supabase Row Level Security (RLS), CSP nonces, strict Zod input validation, bounded request bodies, and `private, no-store` responses on sensitive endpoints. See:

- [docs/SECURITY.md](docs/SECURITY.md) — release checks, headers, quotas, and AI boundaries
- [docs/DOCUMENT_SECURITY.md](docs/DOCUMENT_SECURITY.md) — document extraction safeguards
- [docs/AI_SECURITY_THREAT_MODEL.md](docs/AI_SECURITY_THREAT_MODEL.md) — AI tool and prompt safety model

## Preview APK Signing Notice

The Android `v1.0.0` preview APK is signed with a debug keystore for direct testing. Do not rely on it as a Google Play production release. Verify downloaded bytes against the SHA-256 checksum published on the release page.

## Response Expectations

Reports are reviewed by the maintainer (`@krishna-baviskar`) on a best-effort basis, with an initial acknowledgment target as soon as practical and coordinated disclosure once a fix is verified.
