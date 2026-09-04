# QV-UX-04O — care-operations UI consolidation

Date: 2026-09-04  
Branch: `staging`  
Release boundary: local staging source; no staging publication or production change

## Outcome

Thirty routed surfaces now use one shared Qivaya workspace across eleven functional areas: benefits, care plans, complaints, encounter continuity, facilities, home care, queues, reviews, sample collection, saved care and service status.

The shared contract owns page geometry, inverse heroes, content bounds, cards, metrics, forms, tables, queues, status feedback, bilingual reflow and light/dark behavior. Global application chrome is the sole navigation layer. Eleven legacy CSS modules were removed, eliminating fixed role rails, duplicate local navigation, hardcoded palette values and conflicting mobile breakpoints.

The consolidation also restored Admin Saved Care to the centralized Experience navigation. Provider Reviews was confirmed in the centralized provider registry, and affected integration assertions now verify those authoritative registries rather than stale presentation components.

All APIs, database records, role gates, care workflows, human decisions and fail-closed safety boundaries remain unchanged. No fixtures, operational data, external services or production configuration changed.

## React quality review

The thirty TSX routes changed only at their stylesheet import boundary. Existing hooks, fetch lifecycles, event handlers, component ownership and bundle dependencies were not expanded. No new client dependency, inline component, effect, global listener or rendering waterfall was introduced.

## Verification

- Consolidated functional, integration, global-UI and accessibility suite — 143/143 passed.
- Shared selector coverage — all 116 route-referenced UI classes resolve.
- Legacy import scan — no route imports any of the eleven retired stylesheets.
- `npm run typecheck` — passed.
- `npm run lint` — passed with zero errors and zero warnings.
- `npm run build:vercel` — passed, including image-parser security verification, TypeScript and all 373 generated pages.
- `git diff --check` — passed before commit.

## Publication boundary

This batch is committed only to the local `staging` branch. It was not published to staging, and production was not changed.
