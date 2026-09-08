# Shared shell and container-resilience refinement — 2026-09-09

Status: accepted in the protected staging source branch. Production was not changed.

## Delivered scope

- The global Qivaya header now exposes the menu trigger only where the primary navigation collapses, removing the redundant desktop hamburger without removing the mobile drawer.
- The account control uses initials derived from the authenticated `/api/me` response, with a neutral fallback while identity is loading; no account name or initials are hardcoded.
- Shared page headings use semantic `header` markup, a compact brand-led hierarchy and bounded typography.
- The shared workspace establishes one named inline-size container and protects its descendants from accidental minimum-content expansion.
- Patient care, inbox, provider-directory and operations layouts now reflow according to available workspace width. This covers pages beside provider/admin rails as well as full-width patient pages.
- Email addresses, identifiers and other long unbroken values wrap safely without collapsing adjacent panels into one-character columns.
- Sign-in and sign-up fail closed to the branded recovery screen when Clerk configuration is absent; they no longer invoke Clerk hooks outside `ClerkProvider`.
- Existing light/dark tokens, Arabic RTL behavior, APIs, records, authorization boundaries and workflows are preserved. No UI framework or third-party design-system dependency was added.

## Verification

| Check | Result |
| --- | --- |
| Focused shared UI, navigation, accessibility and visual contracts | 22/22 passed |
| TypeScript | `tsc --noEmit` passed |
| Lint | Passed with zero errors; four pre-existing unused fixture-property warnings remain in `tests/provider-schedule-state.test.mjs` |
| Hosted build | `build:vercel` passed; parser preflight verified 20 files with zero patches and Next.js generated 373 pages |
| Desktop browser | Patient home and provider directory retained readable card geometry with no horizontal overflow |
| Container-constrained browser | Provider and administration workspaces retained usable columns beside their role rail with no runtime overlay |
| Theme and direction | Dark Arabic/RTL provider and administration workspaces rendered with the expected `dir`, language and theme state and no overflow |
| Identity fallback | Missing-Clerk local configuration rendered the safe recovery state instead of a runtime crash |

The browser review used local staging source so failure responses from unavailable local D1/auth services exercised the error and restricted states as well as the normal shell geometry. It does not replace physical-device, native Arabic clinical/legal or human assistive-technology acceptance; those remain open under QV-UX-04 and QV-I18N-01.

## Release boundary

This batch is limited to the `staging` branch and protected staging project. It does not authorize or modify GitHub `main`, `www.qivaya.com`, production Clerk, production D1, production R2, live provider publication or real-patient workflows.
