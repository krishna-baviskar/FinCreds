# React Bits decisions

Checked the [registry index](https://reactbits.dev/r/registry.json), matching names, item JSON, source and declared dependency lists. Nothing installed. For either candidate retain the David Haz copyright and full [MIT plus Commons Clause notice](../../.agents/skills/react-bits/LICENSE.md) with copied source. Use inside FinCreds only and do not repackage components for distribution.

## Two candidates for prototypes

- [StatusMark](https://reactbits.dev/r/StatusMark-TS-TW.json) — @react-bits/StatusMark-TS-TW. Use in ReportCenter on /demo and / only when actual extraction or confirmation state changes (confirmed-1440). Requires motion ^12.23.12 satisfied by 12.43.0. Source exposes pending, running, done, failed and cancelled, and uses useReducedMotion. Pair with a single polite text announcement. Avoid invented percentages and avoid implying successful verification of credit accuracy. Render a static labeled icon in reduced mode. Limit to one active mark and stop on completion.
- [BlurText](https://reactbits.dev/r/BlurText-TS-TW.json) — @react-bits/BlurText-TS-TW. Optional secondary phrase on a future public introduction only. Requires motion ^12.23.12. Keep main headline and CTAs immediately visible. One semantic string plus a hidden decorative layer for assistive technology. Source did not contain an explicit useReducedMotion check in the inspected file. Supply a static branch at the parent, including no-JS. Limit to a few words, no blur on small displays and remove if paint cost or legibility worsens.

## Rejected for current needs

| Verified name under @react-bits/ | Declared dependencies | Reason |
| --- | --- | --- |
| CountUp-TS-TW | motion ^12.23.12 | Intermediate balances or score values could be read as real |
| Aurora-TS-TW | None listed | Continuous background distracts from statement evidence |
| PillNav-TS-TW | None listed | Worsens wrapping seen in calendar-360 and adds focus work |
| SpotlightCard-TS-TW | None listed | Cursor effect adds nothing to touch-first actions |
| FadeContent-TS-TW and AnimatedContent-TS-TW | gsap ^3.13.0 | No reason to introduce a second engine for disclosure |

Retain interactive Recharts and accessible tables for actual data. No verified React Bits effect provides a better financial comparison for chart-360. Recheck current source and network dependencies at implementation time.
