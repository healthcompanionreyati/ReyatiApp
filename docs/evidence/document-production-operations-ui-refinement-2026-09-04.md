# QV-UX-04J — document-production operations UI refinement

Date: 2026-09-04  
Branch: `staging`  
Release boundary: local protected-staging source; no production change

## Outcome

The shared document-production operations workspace now provides one consistent Qivaya interface across 60 administrative routes covering live operations, continuous assurance, control assurance, resilience assurance, governance assurance and service management.

The previous fixed 304-pixel local rail was replaced by a bounded, horizontally scrollable group navigator that preserves usable content width. The workspace now uses global Qivaya semantic tokens for color, typography, spacing, radii and elevation; reflows its hero, status, metrics, signals, certificate register and evidence footer at tablet and mobile widths; and keeps long English or Arabic labels from collapsing into vertical text. Duplicate local logo and locale controls were removed because global application chrome owns those functions.

The component still renders live API evidence and preserves its existing read-only, authorization and localization boundaries. No route, API, role, business fixture or operational decision behavior changed, and no synthetic or hardcoded business data was added.

An adjacent migrated document-governance stylesheet was also cleared of remaining force-overrides so migrated component styles remain within the global cascade contract.

## Verification

- `node --test tests/document-production-operations-assurance.test.mjs tests/accessibility-dense-ui-regression.test.mjs tests/global-ui-system.test.mjs tests/ui-stability-admin.test.mjs tests/product-experience-release.test.mjs` — 44/44 passed.
- `npm run typecheck` — passed.
- `npm run lint` — passed with 0 errors; four unchanged unused-fixture warnings remain in `tests/provider-schedule-state.test.mjs`.
- `npm run build:vercel` — passed, including image-parser security verification, TypeScript and all 373 generated pages.
- `git diff --check` — passed before commit.

## Publication boundary

This batch is committed only to the local `staging` branch. The protected staging application was not published in this batch, and production was not changed.
