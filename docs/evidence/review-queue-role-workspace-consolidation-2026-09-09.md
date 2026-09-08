# Review and queue role-workspace consolidation — 2026-09-09

Status: accepted for the protected `staging` branch. Production is unchanged.

## Delivered scope

- `/provider/reviews` and `/admin/reviews` now use the global Qivaya chrome and shared workspace, heading, surface, status, action and application-state primitives.
- `/provider/queue` and `/admin/queue` use the same shared contract, with bilingual content following the global locale instead of rendering a second route-level language switch.
- Four duplicate route-owned navigation rails and headers were removed from the rendered component trees.
- Queue status, position, delay, source and stale-threshold controls have persistent visible labels. Their responsive control group wraps by available container width and expands to full-width targets on narrow screens.
- Long identifiers, translated text, moderation notes and operational evidence inherit the shared overflow and minimum-content protections.
- Loading, unavailable, restricted and empty outcomes use semantic live regions rather than visually unrelated placeholders.
- Existing API endpoints, authentication redirects, review decisions, appeal versions, queue transitions, location configuration, rehearsal actions and role checks remain intact. No synthetic or hardcoded presentation data was introduced.

## Verification

| Check | Result |
| --- | --- |
| Focused UI, navigation, accessibility, queue, review and product-experience contracts | 66/66 passed |
| TypeScript | `tsc --noEmit` passed |
| Lint | Passed with zero errors; four pre-existing fixture warnings remain in `tests/provider-schedule-state.test.mjs` |
| Hosted build | `build:vercel` passed; parser preflight verified 20 files with zero patches and Next.js generated 373 pages |
| Regression contract | All four routes require `Workspace`, `PageHeading` and `WorkspaceState`, reject local rails/headers and local locale setters, and retain their mutation action names |

## Release boundary

This batch may be published only from the exact committed `staging` SHA to the protected Vercel Preview project and its established staging alias. It does not authorize or modify GitHub `main`, `www.qivaya.com`, production Clerk, production D1, production R2, live provider publication or real-patient workflows. Human physical-device, native Arabic clinical/legal and assistive-technology acceptance remain open under QV-UX-04 and QV-I18N-01.
