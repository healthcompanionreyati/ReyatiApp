# QV-UX-04AM — pilot governance workspace consolidation

Date: 2026-09-09  
Environment: isolated `qivaya-staging` Vercel Preview project  
Production impact: none

## Scope

Nine related pilot-governance routes now use `AdminOperationsWorkspace` and the single global Qivaya administrator chrome:

- `/admin/pilot-scope`
- `/admin/pilot-cohort`
- `/admin/pilot-enrollment`
- `/admin/pilot-invitations`
- `/admin/pilot-participation`
- `/admin/pilot-learning`
- `/admin/pilot-review`
- `/admin/pilot-launch`
- `/admin/pilot-command`

The duplicate route-owned rail, top bar, logo, language control, page heading and boundary panel were removed. Each route retains its existing API endpoint, request payloads, role checks, optimistic-version controls, review actions and fail-closed activation boundary. The shared wrapper now owns page width, title/action reflow, global navigation, locale, theme and long-content containment. Existing lifecycle classes remain only as a bounded body-content bridge; they no longer own application chrome.

The hosted acceptance pass also exposed missing document-title registrations for all nine routes. English and Arabic titles are now explicitly registered, so valid pilot workspaces no longer announce themselves as a missing page.

## Safety boundary

No production or staging database fixture was created, copied or changed for this UI batch. The isolated staging runbook intentionally permits pilot-data and provider-catalogue health gates to remain data-only blockers. Production pilot seed data was not copied merely to make health reporting green.

## Verification

- Pilot and shared-UI focused contracts: 63/63 passed.
- TypeScript: passed.
- ESLint: 0 errors; four pre-existing unused-parameter warnings remain in `tests/provider-schedule-state.test.mjs`.
- Hosted Next.js production build: passed; 373/373 pages generated.
- Source contract confirms all nine routes use the shared admin workspace, preserve their route-specific APIs, retain the bounded lifecycle content bridge, and contain no duplicate route chrome or local locale setter.

Physical-device rendering, native-speaker Arabic clinical/legal review and human screen-reader acceptance are not claimed. They remain external QV-STG-01/QV-I18N-01 acceptance items.
