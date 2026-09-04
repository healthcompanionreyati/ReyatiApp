# QV-UX-04I — document-governance UI refinement

Date: 2026-09-04  
Branch: `staging`  
Release boundary: local protected-staging source; no production change

## Outcome

The four shared document-governance workspace families now use one complete responsive Qivaya presentation contract across 16 routes:

- legal-hold review, retention safety, runtime posture and activation preflight;
- change-window preparation, independent review, observation and rollback control;
- assurance collection/review and lifecycle acceptance submission/review;
- release preparation, monitoring, stop and review.

The shared contract uses only global Qivaya semantic tokens for color, typography, spacing, radii, controls and elevation. It replaces the fixed full-height local rail with a bounded stage navigator, removes duplicate visible logo/locale chrome, defines every selector used by all four components, and provides explicit tablet and mobile behavior for forms, cards, queues, detail panels and evidence stages. The separate incomplete legacy preflight stylesheet was removed.

No API route, business fixture, permission, evidence rule or mutation workflow changed.

## Verification

- `node --test tests/brand-workspace.test.mjs tests/product-experience-release.test.mjs tests/arabic-critical-journeys.test.mjs` — 29/29 passed.
- `npm run typecheck` — passed.
- `npm run lint` — passed with 0 errors; four unchanged unused-fixture warnings remain in `tests/provider-schedule-state.test.mjs`.
- `npm run build:vercel` — passed, including parser security verification, TypeScript and all 373 generated pages.
- `git diff --check` — passed before commit.

## Publication boundary

The exact isolated `qivaya-staging` project linkage was preserved. A read-only Vercel identity check failed before any deployment because the CLI could not reach its update endpoint (`fetch failed`), so no protected-staging alias or production deployment was changed in this batch.
