## Summary

<!-- Describe what changed and why. Link related issues if applicable. -->

## Type of Change

- [ ] Bug fix
- [ ] Feature
- [ ] Documentation / governance
- [ ] Accessibility / UI refinement
- [ ] Security hardening

## Verification

- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] `npm run e2e` *(for UI or routing changes)*

## Safety & Quality Checklist

- [ ] Uses **synthetic data only** (no real credit reports, account numbers, tokens, or `.env.local`).
- [ ] No fabricated financial outputs or unverified claims.
- [ ] Preserves auth, Supabase RLS isolation, API guards, and all 53 AI Coach tools.
- [ ] No unapproved remote database migrations.
- [ ] Accessible on mobile and desktop with visible focus and `prefers-reduced-motion` support.
