# Provider clinical workspace consolidation — 2026-09-09

## Scope

Seven provider care-delivery routes now use one shared Qivaya clinical workspace:

- Diagnostic imaging
- Laboratory
- Pharmacy
- Insurance authorization
- Care plans
- Encounter continuity
- Virtual care

The shared boundary owns the page hierarchy, provider-workspace return path, optional companion action and safety note. Route-level logos, navigation rails, oversized headings and duplicated locale controls were removed. Existing API endpoints, provider decisions, immutable care-plan versions, external-side-effect gates and fail-closed clinical boundaries are unchanged.

The partner entry workspace also restores direct links to the four existing pharmacy, laboratory, sample-collection and home-care operations routes.

## Validation

- 121 affected automated contracts passed.
- TypeScript passed with no errors.
- ESLint passed with no errors; four pre-existing unused-parameter warnings remain in `tests/provider-schedule-state.test.mjs`.
- The Vercel production-mode Next.js build completed successfully and generated all 373 pages.

## Release boundary

This batch is for the protected `staging` branch and isolated Vercel staging project only. It does not change `main`, `www.qivaya.com`, production data, production roles or any disabled document/clinical side-effect gate. Human phone/tablet, screen-reader and full visual acceptance remain tracked under QV-UX-04 and QV-STG-01.
