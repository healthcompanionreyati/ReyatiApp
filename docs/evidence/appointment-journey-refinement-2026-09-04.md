# QV-UX-04G appointment-journey refinement

Date: 2026-09-04  
Scope: local `staging` branch only; no protected-staging or production deployment

## Completed route family

The shared `AppointmentJourneyWorkspace` now provides the owned Qivaya experience for nine routes:

- Patient: `/pre-visit-intake`, `/appointment-preparation`, `/appointment-accommodations`, `/post-visit-actions`, `/care-timeline`
- Provider: `/provider/pre-visit-intake`, `/provider/preparation-guides`, `/provider/accommodation-requests`, `/provider/follow-up-actions`

## UI and UX result

- Global Qivaya chrome is the sole navigation layer; the duplicate sticky logo/language header was removed.
- The oversized editorial hero was replaced by the shared working-surface page heading and contextual actions.
- Live API response counts drive the records and eligible-appointment summaries; no synthetic interface records were introduced.
- Patient and provider scope is explicit, while the bounded-safety message remains visible before any form or record list.
- Forms, alerts, lists, status labels and empty/loading states use one token-based responsive module.
- The two-column desktop surface collapses at 64rem, and controls/cards reflow again below 42rem without fixed narrow columns.
- Light/dark appearance and Arabic RTL inherit the global token and locale contracts.
- The remaining Arabic Reyati reference in the shared journey copy was replaced with Qivaya.

## Preserved behavior

- All existing patient and provider API endpoints remain unchanged.
- Authentication redirects, data loading, acknowledgement, completion, review, response and creation actions remain unchanged.
- No dependency, database, role, credential, deployment or production setting changed.

## Validation

- Focused brand/product/Arabic contracts: 26/26 passed
- TypeScript: passed
- Lint: passed with zero errors; four unchanged warnings remain in the provider-schedule test fixture
- Hosted Next/TypeScript build: passed; all 373 application pages generated
