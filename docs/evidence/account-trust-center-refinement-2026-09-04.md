# QV-UX-04E account trust-center refinement

Date: 2026-09-04  
Branch: `staging`

## Completed scope

- Migrated Account security, Communication & language, Privacy Rights and Consent Center to the shared Qivaya workspace and global chrome.
- Removed four duplicate route headers and four competing route heroes.
- Added one scoped trust-center flow layer for consistent content width, spacing, surface rhythm, keyboard focus and mobile corner treatment.
- Preserved specialized security, communication, privacy and consent content rather than forcing unrelated workflows into one generic card.
- Preserved Arabic/RTL and light/dark behavior through the global locale, direction and theme contracts.

## Data and behavior boundary

- No UI library or new package was added.
- No business data or account state was hardcoded.
- Account security continues to use `/api/account/security`, including provider-managed revocation and guarded current-session behavior.
- Communication settings continue to use `/api/account/communications` and `/api/account/communications/verify`.
- Privacy Rights continues to use `/api/privacy-rights`, including identity attestations, review boundaries, supplemental information and cancellation.
- Consent Center continues to use `/api/consents`, including purpose/version acknowledgement and guarded withdrawal.

## Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed with zero errors; four existing unused-stub warnings remain in `tests/provider-schedule-state.test.mjs`.
- `node --test tests/brand-workspace.test.mjs tests/product-experience-release.test.mjs tests/arabic-critical-journeys.test.mjs` — 24/24 passed.
- `npm run build:vercel` — passed, including image-parser verification, staging-storage preflight, Next.js compilation, TypeScript and static generation of 373 pages.
- `git diff --check` — passed.
- Source scan found no patient header, duplicate communication header/hero, legacy top/hero/shell ownership, Ant Design import or dependency in the four migrated routes.

This is implementation and automated contract evidence. It does not claim a new manual device or assistive-technology acceptance pass.

## Release boundary

The changes are committed only to the local `staging` branch. Protected-staging publication remains pending because the available deployment path has not yet provided a safe, target-verifiable staging release. Production, GitHub, credentials and live business data were not changed.
