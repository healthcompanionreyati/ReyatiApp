# QV-UX-04AL — hosted role, responsive and locale acceptance

Date: 2026-09-09  
Environment: protected `qivaya-staging` Vercel Preview project  
Production impact: none

## Acceptance coverage

The protected staging application was authenticated with the three established synthetic identities. No real patient, provider, administrator or production record was used or changed.

| Journey | Routes | Phone | Tablet dark | Desktop Arabic RTL |
| --- | ---: | ---: | ---: | ---: |
| Patient | `/`, `/providers`, `/appointments`, `/wallet`, `/document-capture` | 390 × 844 | 820 × 1180 | 1440 × 1000 |
| Provider | `/provider`, `/provider/services`, `/provider/patients`, `/provider/queue`, `/provider/team-access`, `/provider/encounter` | 390 × 844 | 820 × 1180 | 1440 × 1000 |
| Administrator | `/admin`, `/admin/organizations`, `/admin/audit`, `/admin/communications`, `/admin/access` | 390 × 844 | 820 × 1180 | 1440 × 1000 |

All 48 route-state combinations reported:

- document width at or below the viewport width;
- a meaningful page H1 and route-specific title;
- the expected light/dark theme and LTR/RTL direction;
- non-empty application content;
- no Next.js development error overlay or captured page error.

The administrator phone pass also exercised the first keyboard target. The skip link received a visible solid 3px focus outline; activating it set `#qivaya-page-content` and moved focus to the H1.

## Defects found and repaired

The matrix exposed a genuine cross-role collision on reusable PageHeading instances. A legacy, layered global rule assigns all `header` elements a fixed height (78px and 68px on narrow screens). The shared PageHeading declared its layout and minimum height but did not neutralize that inherited fixed height. Its children therefore rendered beyond the header's box and overlapped the following module on patient, provider and administrator pages.

`app/ui/workspace.module.css` now makes the shared primitive the explicit height owner with `height: auto`. This is one global component fix; no route-specific override or new polish sheet was added.

The Arabic route registry also lacked `/provider/encounter`, causing a correct Arabic H1 to receive a “page not found” browser title. The missing `مساحة الزيارة` title is now registered alongside the English title.

## Verification

- focused shared-height, bilingual metadata and skip-link regressions: 3/3 passed;
- TypeScript: passed;
- ESLint: 0 errors, 4 pre-existing test-fixture warnings;
- hosted Next.js production build: passed, 373/373 pages generated.

Physical-device rendering, native-speaker Arabic clinical/legal review and human screen-reader acceptance are intentionally not claimed by this automated evidence. They remain external QV-STG-01/QV-I18N-01 items. Document scanner activation remains a separate gated workflow.
