# QV-UX-04Z — patient care-coordination UI consolidation

Date: 2026-09-05  
Release scope: local `staging` source only; no hosted staging or production deployment

## Outcome

- Migrated Facilities, Check-in & queue, Care plan, Home care and Service status to the shared Qivaya workspace, page-heading, note, action and state system.
- Removed five duplicate route-level logo bars, navigation groups, locale controls and oversized marketing heroes. Global chrome now owns application navigation and theme/language controls.
- Added explicit loading, error and empty states to the directory, queue and status routes; patient data and controls no longer render as empty content while requests are unresolved.
- Corrected the remaining Arabic legacy brand reference on Service status from Reyati to Qivaya.
- Preserved all existing facility search, queue check-in, care-plan acknowledgement/progress, home-care request/escalation and status APIs and authorization boundaries.

## Verification

- Local `/service-status` route compiled and returned HTTP 200 through the retained Next preview. Its unavailable D1-backed API returned the designed fail-closed 503 state; no runtime mutation was performed.
- `git diff --check`: pass.
- `npm run typecheck`: pass.
- `npm run lint`: pass with zero errors and four pre-existing unused-parameter warnings in `tests/provider-schedule-state.test.mjs`.
- `node --test tests/product-experience-release.test.mjs`: 30/30 pass.
- `npm run build:vercel`: pass; Next.js and TypeScript completed and 373 application pages generated.

## Unchanged boundaries

No API contract, appointment, queue entry, care plan, home-care request, identity record, permission or production environment was changed. Hosted authenticated-state, physical-device, keyboard-only, RTL and human assistive-technology acceptance remain in QV-UX-04/QV-STG-01.
