# QV-UX-04L — provider verification, workforce and coverage UI refinement

Date: 2026-09-04  
Branch: `staging`  
Release boundary: local protected-staging source; no production change

## Outcome

One shared Qivaya layout now serves nine provider and platform workspaces: provider credentials, organization verification, workforce credentials, clinical privileges, leave planning, coverage assignments, verification lifecycle, workforce governance and coverage governance.

The legacy page-level header, logo and locale treatment is retired beneath the global application chrome. The shared layout now provides a bounded hero and content column, semantic theme surfaces, consistent notices and boundaries, resilient forms, actions, metrics, card grids and split workspaces. Desktop, tablet, mobile and narrow-phone rules prevent controls and long English or Arabic content from collapsing into vertical text or overlapping adjacent panels.

API calls, verification evidence, maker-checker rules, role gates, leave and coverage constraints, publication behavior and other business logic are unchanged. No fixture, provider record, credential, privilege, schedule, coverage assignment or production configuration changed.

## Verification

- `node --test tests/verification-lifecycle.test.mjs tests/workforce-governance.test.mjs tests/provider-coverage.test.mjs tests/global-ui-system.test.mjs tests/product-experience-release.test.mjs tests/accessibility-dense-ui-regression.test.mjs` — 80/80 passed.
- Shared CSS selector coverage — all 23 route class references resolve.
- `npm run typecheck` — passed.
- `npm run lint` — passed with 0 errors; four pre-existing warnings remain in `tests/provider-schedule-state.test.mjs`.
- `npm run build:vercel` — passed, including image-parser security verification, TypeScript and all 373 generated pages.
- `git diff --check` — passed before commit.

## Publication boundary

This batch is committed only to the local `staging` branch. The protected staging application was not published in this batch, and production was not changed.
