# Accessibility Statement

FinCreds aims to make credit education and planning calm, readable, and usable across devices, keyboards, and assistive preferences.

## Current Accessibility Features

- **Semantic structure & navigation:** Landmark regions, labelled native form controls, `aria-current` active navigation state, mobile bottom dock, and focus handoff to screen headings after route changes.
- **Keyboard support:** `Ctrl+K` / `Cmd+K` search shortcut, arrow-key navigation in search results, `Enter` to open, `Escape` to close dialogs/drawers, and visible `:focus-visible` outlines.
- **Motion & sensory controls:** Honors `prefers-reduced-motion` across transitions and Finny animations. Finny onboarding provides explicit **Calm mode** (animations off) and **Text only** toggles.
- **Readable financial data:** Tabular numerals (`tabular-nums`), explicit text/numeric equivalents beside score and budget charts, and high-contrast light and dark themes.
- **Responsive layouts:** Checked across compact mobile (`360–390px`) and desktop (`1280–1440px`) viewports via Playwright regression tests.

## Known Limitations & Open Work

As documented in [docs/ACCESSIBILITY_REPORT.md](docs/ACCESSIBILITY_REPORT.md), the following items are not yet complete:

- Full screen-reader audit (NVDA, VoiceOver, TalkBack) across every dashboard and tool route
- Physical-device mobile keyboard/focus-order verification on all forms
- Automated contrast audit across every inherited child control
- Formal WCAG 2.2 AA conformance certification

## Reporting an Accessibility Barrier

If you encounter a keyboard trap, contrast problem, missing label, or screen-reader issue, please open an issue using the **Accessibility issue** template:

- https://github.com/krishna-baviskar/FinCreds/issues/new?template=accessibility.yml

Include the page/route, device or browser, assistive technology (if applicable), and steps to reproduce — using **synthetic examples only** (never personal financial data).
