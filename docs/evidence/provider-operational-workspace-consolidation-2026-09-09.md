# Provider operational workspace consolidation — 2026-09-09

## Scope

Ten provider routes now use the shared Qivaya provider-clinical workspace:

- Shared documents
- Patients
- Facility profile
- Messages
- Referrals
- Prescription review
- Report review
- Waitlist
- Services
- Provider settings

The shared workspace owns page width, hierarchy, global navigation, locale, theme, companion actions and safety notes. Duplicate local brand headers, navigation rails, language controls, oversized route headings and the second document-access banner were removed. A scoped responsive bridge resets only the transitional content roots inside this workspace so long identifiers, tables and multi-column tools can use their actual container width. Its narrow-container heading contract keeps companion actions in normal flow above the safety note instead of allowing the two regions to touch or overlap.

## Preserved behavior

- All existing route API endpoints and request payloads remain unchanged.
- Provider, organization and role authorization remains server-enforced.
- Patient-directory access remains appointment-scoped and does not expose health records, payments, demographics or consent data.
- Shared-document delivery remains consent-scoped, short-lived and fail-closed when private delivery is unavailable.
- Messaging, referrals, waitlist decisions, provider publishing and settings actions retain their existing workflow boundaries.
- No synthetic data, permission, database, Clerk, R2, Resend or production configuration changed.

## Validation

- 109 affected automated checks passed across shared UI, safety, accessibility, document delivery, provider setup, authenticated journeys, messaging, referrals, waitlist and clinical review contracts.
- TypeScript passed with no errors.
- ESLint passed with no errors; four pre-existing unused-parameter warnings remain in `tests/provider-schedule-state.test.mjs`.
- The Vercel production-mode Next.js build completed successfully and generated all 373 pages.
- A broader legacy navigation/search test file still contains unrelated pre-existing source-contract failures; it was not changed or counted as evidence for this provider-route migration.

## Release boundary

This batch targets the protected `staging` branch and isolated `qivaya-staging` Vercel project. Deployment must carry the exact clean commit SHA in `QIVAYA_RELEASE_SHA`, pass the immutable health probe and only then replace the existing protected staging alias. It does not promote `main`, change `www.qivaya.com`, modify production data or activate disabled clinical/document side effects. Physical phone/tablet, keyboard and human screen-reader acceptance remains open under QV-UX-04 and QV-STG-01.
