# Changelog

All notable changes to FinCreds are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Root open-source and governance documentation: `LICENSE` (MIT), `THIRD_PARTY_NOTICES.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `ACCESSIBILITY.md`, `CONTRIBUTING.md`, `SUPPORT.md`, and `CHANGELOG.md`.
- GitHub Issue templates (bug report, feature request, accessibility report, template chooser) and Pull Request template.

## [1.0.0] - 2026-12-30

### Added

- **Download portal Releases section (`/download`):** Added `Releases · v1.0.0` with a direct public Android APK download link (`https://github.com/krishna-baviskar/FinCreds/releases/download/v1.0.0/FinCreds-v1.0.0-android.apk`), SHA-256 checksum, supported ABIs (`arm64-v8a`, `armeabi-v7a`, `x86_64`), and honest iOS status (macOS/Xcode required).
- **Local/self-hosted APK route (`/download/android-release`):** Added authenticated download handler with `Content-Disposition: attachment` and `Cache-Control: private, no-store`, while keeping `FINCREDS_ANDROID_RELEASE_URL` available as an override.
- **Release URL validation:** Added strict HTTPS-only `releaseUrl()` helper in `lib/download.ts` with unit tests in `tests/unit/download.test.ts`.
- **Android Preview Release (`v1.0.0` prerelease):** Published universal preview APK (`57.4 MB`, debug-keystore signed for direct testing; production upload keystore required before Google Play).

### Security & Notes

- Earlier phases established authentication, Supabase RLS isolation, AI validation/rate limits, Payment Guardian, planning engine, Finny onboarding, and Playwright regression suites; see `docs/` phase reports for full inventories.
