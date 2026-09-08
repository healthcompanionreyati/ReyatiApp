# Core administrator workspace consolidation — 2026-09-09

## Scope

Eight administrator routes now use `AdminOperationsWorkspace` and the shared Qivaya workspace primitives:

- Operations health
- Organizations
- Provider verification
- Platform access
- Audit ledger
- Finance operations
- Cases and escalations
- Content moderation

The shared workspace owns page width, hierarchy, global navigation, locale, theme, companion actions and the operational boundary note. Duplicate local logo rails, route headers, language controls, account indicators, page headings and repeated boundary panels were removed. A scoped container bridge keeps heading actions in normal document flow on narrow workspaces, resets transitional content roots without a new global override sheet, and lets long identifiers wrap without collapsing their cards or tables.

## Preserved behavior

- Existing API endpoints, request bodies and response handling remain unchanged.
- Platform, reviewer, auditor and support role checks remain server-enforced and fail closed.
- Organization actions, verification decisions, access invitations, case mutations and confirmation dialogs retain their existing lifecycle rules.
- Finance remains read-only and exports the same aggregate CSV; no money-movement behavior was added.
- Moderation remains explicitly inactive and does not invent a queue or enable decisions.
- No database, synthetic record, Clerk, R2, Resend or production configuration changed.

## Validation

- 74 focused checks passed across the global UI contract, dense accessibility, administrator stability, verification, organizations, finance and integration operations.
- TypeScript passed with no errors.
- ESLint passed with no errors; four pre-existing unused-parameter warnings remain in `tests/provider-schedule-state.test.mjs`.
- The Vercel production-mode Next.js build completed successfully and generated all 373 pages.
- The administrator stability contract now follows the implemented workspace container queries and explicitly covers all eight consolidated routes.

## Release boundary

This batch targets the protected `staging` branch and isolated `qivaya-staging` Vercel project. Publication must carry the exact clean commit SHA in `QIVAYA_RELEASE_SHA`, pass the immutable health probe and only then replace the protected staging alias. It does not promote `main`, change `www.qivaya.com`, modify production data or activate disabled operational side effects. Physical phone/tablet, keyboard and human screen-reader acceptance remains open under QV-UX-04 and QV-STG-01.
