# QV-UX-04W — partner workspace and selector resilience

Date: 2026-09-04  
Release scope: local `staging` source only; no hosted staging or production deployment

## Outcome

- Rebuilt `/partner` and `/partner/program` on the shared Qivaya `Workspace`, `PageHeading`, `WorkspaceState`, `Surface`, action, status and note primitives.
- Removed the two routes' competing sidebar, top bar, logo and locally owned shell while preserving their existing capability APIs and fail-closed authorization behavior.
- Replaced static readiness presentation with the capability response's workspace, financial-action and connected-source state.
- Added a token-only responsive partner layout for metrics, source cards, requirements, workflow and the programme boundary.
- Removed obsolete partner-specific accessibility selectors after live state semantics moved into `WorkspaceState`.

## Root-cause repair

The dense responsive styles used substring selectors such as `[class*="workspace"]`. CSS-module class names include their source filename, so every class generated from `workspace.module.css` matched those selectors. On narrow screens that applied page-level padding to headings, badges and copy, producing the large gaps and one-character text columns reported in the UI.

All seven dense route stylesheets now target explicit workspace data attributes or safe class-name suffixes. A focused regression contract rejects future substring selectors for `workspace`, `main`, `content`, `console` and `library`.

## Verification

- Local narrow browser review of `/partner` and `/partner/program`: shared navigation and state boundary render in document order; the programme eyebrow/title no longer inherit the former `96px` mobile padding.
- `git diff --check`: pass.
- `npm run typecheck`: pass.
- `node --test tests/product-experience-release.test.mjs`: 27/27 pass.
- `npm run lint`: pass with zero errors and four pre-existing unused-parameter warnings in `tests/provider-schedule-state.test.mjs`.
- `npm run build:vercel`: pass; Next.js and TypeScript completed and 373 application pages generated.

## Unchanged boundaries

No API contract, record, permission, partner capability decision, financial control or production environment was changed. Physical-device, keyboard, RTL and human assistive-technology acceptance remain in QV-UX-04/QV-STG-01.
