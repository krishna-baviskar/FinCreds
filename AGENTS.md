<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## FinCreds frontend development

Read docs/UI_TOOLKIT.md before visual work. Keep Phase 09 redesign work gated on explicit approval.

- Use $motionsites-web-builder to specify premium landing-page composition, art direction and motion. Use $react-bits for carefully selected animated components. Audit and refine the result with $unslop. Use local synthetic examples for visual review.
- Use Motion from motion/react for component transitions. Use GSAP for complex cinematic timelines when required. Avoid duplicate animation engines for the same effect. Preserve native scrolling.
- Design mobile-first with responsive layouts, semantic HTML, keyboard access, visible focus, accessible charts and contrast. Respect prefers-reduced-motion with an equivalent static experience. Keep controls usable during transitions.
- Reuse components/ui and consistent typography, spacing and color tokens. Avoid excessive gradients, glowing cards, unnecessary animations and generic AI-generated dashboards. Give hierarchy to decisions, amounts, dates and evidence.
- Never fabricate financial information or substitute placeholders for working financial components. Preserve the 53 tools, engine results, permissions, authentication, APIs, approvals, migrations and tests. Keep private data out of external visual services and screenshots.
- Inspect registry files, licenses and dependencies before adding components. Never overwrite shared primitives automatically. Check mobile and desktop, reduced motion, lint, types, tests and production build.
