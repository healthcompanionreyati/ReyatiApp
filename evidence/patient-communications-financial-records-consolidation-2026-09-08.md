# Patient communications and financial records consolidation

Date: 2026-09-08
Scope: protected staging source and branch preview only

## Delivered

Secure messages, Virtual care, Payment support and Payment receipts now render inside the shared Qivaya `Workspace` with the global page-heading, safety-note and application-state system.

Duplicate route-owned logo/navigation bars, local locale controls and oversized heroes were removed. Existing responsive route containers remain in place for the dense messaging, readiness, finance-case and receipt-register content, while the global shell owns navigation and language selection.

Appointment-bound messaging, emergency diversion, virtual-care readiness, finance maker-checker boundaries, signed receipt evidence, private R2 PDF access and all API/authentication behavior are unchanged.

## Verification

- 75/75 focused messaging, virtual-care, finance, receipt, global-UI and product-experience checks passed.
- TypeScript check passed.
- ESLint passed with zero errors; four existing unused-variable warnings remain in the provider scheduling test fixture.
- Hosted Next.js/Vercel build passed, including image-parser security verification and 373/373 generated pages.
- `git diff --check` passed; line-ending notices are informational.

## Acceptance boundary

This evidence validates source ownership, behavior-preserving regressions and the deployable build. It does not claim authenticated visual acceptance on physical devices or human Arabic, keyboard or screen-reader sign-off; those remain part of QV-UX-04/QV-STG-01.
