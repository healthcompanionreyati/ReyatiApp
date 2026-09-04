# Admin governance UI consolidation evidence

Date: 2026-09-04  
Batch: QV-UX-04Q  
Branch: `staging`  
Release scope: local source only; no hosted staging or production change

## Delivered scope

One semantic Qivaya workspace contract now owns the complete presentation for these eight high-density administration routes:

- `/admin/document-governance-setup`
- `/admin/document-launch`
- `/admin/pilot-activation`
- `/admin/pilot-participant-rehearsal`
- `/admin/patient-profiles`
- `/admin/catalogue`
- `/admin/release-controls`
- `/admin/policy-templates`

The shared `app/admin-governance.module.css` contract provides bounded page geometry, responsive grids and forms, compact actions, readable metrics and statuses, dark-theme surfaces, RTL-safe alignment, reduced-motion handling, and mobile/tablet reflow. GlobalChrome remains the sole application navigation and identity surface.

Eight route-specific legacy stylesheets were removed. Static selector coverage found 114 defined shared classes with no unresolved class reference across the migrated routes, and the removed stylesheet import scan returned zero matches.

The batch also restored `/admin/release-two-readiness` to the centralized admin navigation and retained explicit account-profile boundaries for read-only identity, unverified emergency references, emergency dispatch, and non-clinical communication support.

## Preserved behavior

- No API endpoint, database schema, durable record, permission, role check, audit event, or operational decision was changed.
- Existing loading, error, recovery, empty, approval, rehearsal and read-only states remain API-backed.
- Existing English/Arabic and LTR/RTL behavior remains route-owned.
- No UI framework or new dependency was introduced.

## Verification

- Focused regression suite: **125/125 passed**.
- TypeScript: `npm run typecheck` passed.
- ESLint: `npm run lint` passed.
- Hosted production-equivalent build: `npm run build:vercel` passed.
- Next.js generated **373/373 pages**.
- Image parser security gate verified **20** parser files with **0** patches required.
- `git diff --check` passed; reported messages were line-ending notices only.
- Removed legacy stylesheet imports: **0**.

## React quality review

The affected TSX routes retain stable keyed list rendering, explicit button types, bounded async loading/error state, semantic form controls and route-level code splitting. The change centralizes presentation without adding client dependencies, duplicate derived state, render-time side effects, or unnecessary memoization.
