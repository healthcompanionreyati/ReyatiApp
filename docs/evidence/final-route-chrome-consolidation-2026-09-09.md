# Final duplicate route-chrome consolidation — 2026-09-09

## Scope

The final source-detected route-owned application chrome was removed from two live workspaces:

- Provider encounter
- Administrator communications

Provider encounter now uses `ProviderClinicalWorkspace` for its role context, page hierarchy, boundary note, companion route and application states. A route-owned CSS module controls only the encounter's clinical content grid and reflows it from three columns to two and then one without horizontal overflow.

Administrator communications now uses `AdminOperationsWorkspace` for its operational context, page hierarchy, boundary note and actions. Its delivery status, activation control, due-queue action, filters and results remain inside the existing feature workspace.

The route catalogue no longer contains the detected duplicate encounter or communications logo, top bar, local account control or language-control patterns. Global navigation, locale and theme ownership remain in the application shell.

## Preserved behavior

- Encounter loading and failure states remain fail closed and are now presented through the shared semantic state component.
- Patient context, encounter note editing, save, finalization and continuity audit behavior are unchanged.
- Communications delivery-status loading, email activation, due-queue execution and history filtering are unchanged.
- Existing API endpoints, request bodies, server role checks and audit behavior remain unchanged.
- No database, synthetic record, Clerk, R2, Resend or production configuration changed.

## Validation

- 54 focused checks passed across administrator stability, global UI, provider operations, encounter continuity, dense accessibility and email delivery.
- TypeScript passed with no errors.
- ESLint passed with no errors; four pre-existing unused-parameter warnings remain in `tests/provider-schedule-state.test.mjs`.
- The Vercel production-mode Next.js build completed successfully and generated all 373 pages.
- Source scanning found no remaining encounter or communications duplicate-chrome identifiers in the migrated routes.

## Release boundary

This batch targets the protected `staging` branch and isolated `qivaya-staging` Vercel project. Publication must carry the exact clean commit SHA in `QIVAYA_RELEASE_SHA`, pass the immutable health probe and only then replace the protected staging alias. It does not promote `main`, change `www.qivaya.com`, modify production data or activate disabled clinical, document or communications side effects. Physical phone/tablet, keyboard, native Arabic and human screen-reader acceptance remains open under QV-UX-04, QV-STG-01 and QV-I18N-01.
