# QV-UX-04X — provider analytics and progress consolidation

Date: 2026-09-05  
Release scope: local `staging` source only; no hosted staging or production deployment

## Outcome

- Rebuilt `/provider/insights` and `/provider/experience` on the shared Qivaya workspace, heading, state, surface, action, status and note primitives.
- Removed both routes' competing local sidebars, top bars and legacy page shells while preserving their existing API-backed ranges, exports, privacy thresholds and fail-closed access behavior.
- Added one token-owned responsive analytics layout for metrics, charts, breakdowns, privacy guardrails and experience scores across desktop, tablet and mobile.
- Added a shared semantic `ProgressMeter` based on native `<progress>` and migrated dynamic progress presentation in provider insights, provider experience, platform finance, document launch and pilot activation.
- Removed the remaining inline style objects from application page components; dynamic measurements are now expressed through the shared accessible component instead of route-owned CSS variables or width literals.

## Verification

- Local browser review of both provider routes at desktop and 390-by-844 mobile geometry: global navigation remains the only application chrome; headings, actions, report-range controls and fail-closed sign-in states remain readable and ordered without one-character collapse.
- Browser error-log review: no application errors on either reviewed route.
- `git diff --check`: pass.
- `npm run typecheck`: pass.
- `npm run lint`: pass with zero errors and four pre-existing unused-parameter warnings in `tests/provider-schedule-state.test.mjs`.
- `node --test tests/product-experience-release.test.mjs`: 28/28 pass.
- `npm run build:vercel`: pass; Next.js and TypeScript completed and 373 application pages generated.

## Unchanged boundaries

No API contract, clinical or financial record, permission, privacy threshold, export scope, operational decision or production environment was changed. Physical-device, keyboard, RTL and human assistive-technology acceptance remain in QV-UX-04/QV-STG-01.
