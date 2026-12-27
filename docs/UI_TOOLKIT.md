# FinCreds UI toolkit · Phase 09.0

Setup only. Wait for approval before redesign. Codex CLI 0.179.0 returned all three skills enabled with repo scope and no errors from skills/list with forceReload. Invoke from FinCreds on the next turn. Files matched the pinned GitHub snapshots byte for byte. Root license notices accompany the skill files. Optional capture, story and resource scripts were inspected but not executed. Keep their inputs synthetic and review external destinations first.

## Skills and attribution

### [react-bits](https://github.com/DavidHDev/react-bits/tree/7b3b7c299dcb84a213443be19245cbdf9df617a4/skills/react-bits)

Installed at `.agents/skills/react-bits/` from `7b3b7c299dcb84a213443be19245cbdf9df617a4`.

`$react-bits Recommend one accessible text reveal and inspect its dependencies.` Select, compose and debug components. David Haz, 2026, MIT with Commons Clause. Keep LICENSE.md and copyright with copied source and substantial portions. Use in the application. Do not redistribute standalone components, tools, sounds or export packs or host copies of the tools.

### [motionsites-web-builder](https://github.com/su-record/motionsites-skill/tree/9323c76d541b0426a92c39b0e34dc1eeed36c9a9/skills/motionsites-web-builder)

Installed at `.agents/skills/motionsites-web-builder/` from `9323c76d541b0426a92c39b0e34dc1eeed36c9a9`.

`$motionsites-web-builder Draft a mobile-first landing-page specification.` Plan visual hierarchy, assets, cinematic sequences and review. MIT, MotionSites and su-record, 2026. Retain LICENSE and copyright with copies or substantial portions. Check external media rights separately.

### [unslop](https://github.com/heydamir/unslop/tree/86c7e48a902b3ebab404a79489efdf16ae068773/skills/unslop)

Installed at `.agents/skills/unslop/` from `86c7e48a902b3ebab404a79489efdf16ae068773`.

`$unslop Audit the repayment comparison for typography, spacing and visual hierarchy.` Review screens and refine design details. Unslop by Damir Sokolovsky, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain credit, source and license links and indicate changes when sharing adaptations. Original skill unchanged. Reference images are for review only.

## Existing stack

| Tool | Installed | Use |
| --- | --- | --- |
| Next.js / React / React DOM | 16.5.3 / 19.3.1 / 19.3.1 | App Router and TSX |
| Motion | 12.43.0 | Import motion/react in interactive client components |
| Lucide React | 0.554.0 | Named icon imports |
| Recharts | 3.11.3 | Data charts with text and table equivalents |
| Tailwind CSS / @tailwindcss/postcss | 4.3.5 / 4.3.5 | app/globals.css and postcss.config.mjs |
| shadcn/ui | Local source, 46 TSX files | Reuse components/ui and its utils.ts helper |
| GSAP | Deferred | Add gsap for approved complex cinematic timelines and @gsap/react only if needed |
| Lenis | Deferred | Keep native scrolling unless an approved interaction requires smoothing |

No new npm dependencies. The app ESLint config excludes vendored .agents/skills scripts. Keep the existing app checks intact. Review new third-party notices before shipment.

## Registry procedure for approved work

Created components.json because none existed. It uses New York, neutral, CSS variables, existing @/ aliases and the Tailwind v4 empty config path. No initialization or theme rewrite. The file passed the published shadcn schema and the sample endpoint returned matching metadata.

1. Choose a TypeScript Tailwind variant from [the registry](https://reactbits.dev/r/registry.json). Inspect files, targets, peer versions, accessibility, license and dependencies.
2. Use the following example from the project root. Review the CLI version before running. Stop on file collisions or unrelated dependency changes.

```sh
npx shadcn@latest view @react-bits/StatusMark-TS-TW
npx shadcn@latest add @react-bits/StatusMark-TS-TW --dry-run
```

3. After review, repeat add without --dry-run. Never use --overwrite. Verify aliases, token compatibility, license notice and diff. No component was added in setup.
4. Run npm run lint, npm run typecheck, npm run test, npm run test:e2e and npm run build after UI changes.

## Module guide

| Module | Recommended treatment |
| --- | --- |
| Landing and demo | MotionSites story and one optional React Bits focal effect. Reserve GSAP for coordinated sequences |
| Authentication and onboarding | Native forms and clear, persistent errors. Avoid scroll effects |
| Dashboard, reports and diagnosis | Stable numbers, semantic tables, source dates and accessible Recharts trends |
| PDF import | Preserve review, correction, cancellation and confirmation states |
| Repayment, optimization and simulations | Compare real engine outputs with explicit assumptions and clearly labelled projections |
| Plans, goals and reviews | Motion for brief state transitions. Preserve version history |
| Guardian and disputes | Prioritize deadlines, amounts, evidence and approval status over decoration |
| AI coach | Preserve all 53 tools, claim evidence, fallback labels and exact confirmation controls |

Use Unslop for a final visual review across modules. Test narrow and wide screens, zoom, touch and keyboard navigation, visible focus, screen-reader labels and contrast. Never rely on color or motion alone. Respect prefers-reduced-motion by removing parallax, smoothing and decorative loops while keeping content available. Avoid flashing and auto-playing sound. Use transform and opacity, reserve layout space, lazy-load heavy effects, stop offscreen work and clean up timelines and listeners. Measure bundle changes and interaction latency on mobile. Never animate financial figures through invented values.
