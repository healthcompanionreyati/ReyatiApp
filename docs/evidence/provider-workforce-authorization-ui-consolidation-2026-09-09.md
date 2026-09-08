# Provider workforce and authorization UI consolidation

Date: 2026-09-09  
Batch: QV-UX-04AG  
Release target: protected Vercel staging only

## Outcome

Eight related provider operations routes now render through `ProviderGovernanceWorkspace`, which owns their Qivaya page hierarchy, provider-home action, companion-workspace action and safety boundary. GlobalChrome remains the only owner of brand, primary navigation, account, locale and theme controls.

Migrated routes:

- `/provider/credentials`
- `/provider/organization-verification`
- `/provider/workforce-credentials`
- `/provider/clinical-privileges`
- `/provider/team-access`
- `/provider/schedule-rules`
- `/provider/leave-planning`
- `/provider/coverage-assignments`

The consolidation removes route-level branded headers, duplicate language controls, oversized dark heroes and repeated safety-banner structure. Existing responsive forms, metrics, evidence cards and review controls remain backed by the same token-only CSS modules.

## Preserved behavior

- All eight `/api/provider/*` endpoints are unchanged.
- Credential, verification, workforce, privilege, access, scheduling, leave and coverage records remain API-backed.
- Create, preview, submit, review, approve, return, suspend, revoke and rehearsal actions remain present where supported.
- No runtime role mutation, appointment reassignment, slot publication, external calendar write, registry contact or clinical-record access was enabled.
- Arabic/RTL content and light/dark rendering continue through shared application state and Qivaya tokens.

## Verification

- 83/83 focused UI, accessibility, provider-operations, coverage, verification-lifecycle and workforce-governance checks passed.
- `npm run typecheck` passed.
- `npm run lint` passed with zero errors and four pre-existing warnings in `tests/provider-schedule-state.test.mjs`.
- `npm run build:vercel` passed, including TypeScript and generation of 373 pages.
- The React quality review found no new effect, serialization, dependency, hydration or bundle-boundary concerns. The shared shell is a small presentational component and route data flows remain unchanged.

## Release boundary

The commit is intended only for the isolated `staging` branch and protected Preview project. GitHub `main`, the production Vercel project, production storage and `www.qivaya.com` are outside this batch.
