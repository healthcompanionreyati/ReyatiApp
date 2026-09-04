# QV-UX-04D account and document workspace refinement

Date: 2026-09-04  
Branch: `staging`

## Completed scope

- Migrated Documents, Account profile, Notification preferences and Accessibility settings to the shared Qivaya workspace and global chrome.
- Replaced route-owned headings, shells and duplicated navigation with shared page headings, surfaces, actions, feedback, status, form and responsive-list primitives.
- Added shared choice, switch, preview and history patterns to the owned UI foundation.
- Retained the specialized notification matrix only where its dense domain layout requires it.
- Preserved Arabic/RTL and light/dark behavior through the existing global theme and direction system.

## Data and behavior boundary

- No Ant Design or other UI dependency was added.
- No business fixture or synthetic record was hardcoded into the production-facing components.
- Documents continue to use `/api/patient/documents`, including upload, access grants, downloads, sharing, revocation and scan-readiness state.
- Account profile continues to use `/api/account/profile` with the existing live identity, save and history behavior.
- Notification preferences continue to use `/api/notification-preferences` with the existing matrix, delivery-readiness and history behavior.
- Accessibility settings continue to use `/api/settings/accessibility` with the existing preview, dirty-state, save and history behavior.

## Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed with zero errors; four existing unused-stub warnings remain in `tests/provider-schedule-state.test.mjs`.
- `node --test tests/brand-workspace.test.mjs tests/product-experience-release.test.mjs tests/arabic-critical-journeys.test.mjs` — 23/23 passed.
- `npm run build:vercel` — passed, including image-parser verification, staging-storage preflight, Next.js compilation, TypeScript and static generation of 373 pages.
- `git diff --check` — passed.
- Source scan found no `PatientHeader`, legacy top/hero/shell ownership, Ant Design import or dependency in the four migrated workspaces.

This batch establishes implementation and automated contract evidence. It does not claim a new manual device or assistive-technology acceptance pass.

## Release boundary

The changes are committed only to the local `staging` branch. Protected-staging publication remains pending because the available deployment path has not yet provided a safe, target-verifiable staging release. Production, GitHub, credentials and live business data were not changed.
