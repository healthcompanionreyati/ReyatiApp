# QV-UX-04N — clinical-service journey UI consolidation

Date: 2026-09-04  
Branch: `staging`  
Release boundary: local staging source; no staging publication or production change

## Outcome

Diagnostic imaging, insurance, laboratory and pharmacy now use one shared Qivaya workspace contract across patient, provider, partner and admin journeys: sixteen routes in total.

The consolidated system owns bounded content geometry, inverse hero surfaces, forms, cards, metrics, statuses, feedback and responsive behavior through semantic Qivaya tokens. Global application chrome remains the sole navigation layer. Four duplicated route-family stylesheets were removed, eliminating conflicting widths, fixed columns, hardcoded colors and inconsistent dark-theme behavior.

The batch also corrected a real information-architecture gap: the existing Encounter Continuity workspace is now available from the centralized admin Care operations navigation.

All existing APIs, records, role gates, clinical-service workflows, operational decisions and safety boundaries remain unchanged. No synthetic or operational data, integration, external service or production configuration changed.

## Verification

- Focused route, integration, global-UI and accessibility suite — 76/76 passed.
- Shared CSS selector coverage — all 41 unique class references across the sixteen routes resolve.
- `npm run typecheck` — passed.
- `npm run lint` — passed with zero errors and zero warnings.
- `npm run build:vercel` — passed, including image-parser security verification, TypeScript and all 373 generated pages.
- `git diff --check` — passed before commit.

Navigation assertions were aligned with the centralized provider and admin registries that now own application navigation. No behavior assertion was removed; the missing admin Encounter Continuity destination was implemented in the registry.

## Publication boundary

This batch is committed only to the local `staging` branch. It was not published to staging, and production was not changed.
