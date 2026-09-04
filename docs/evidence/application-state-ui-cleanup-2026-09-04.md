# Application-state and layout cleanup — 2026-09-04

## Outcome

Qivaya now presents loading, recoverable route errors, application-level failures, and missing-page recovery through one branded `SystemState` component and one scoped CSS module. The state contract uses semantic live regions, explicit retry and destination actions, responsive container rules, reduced-motion handling, and the existing light/dark design tokens.

The two legacy global state stylesheets were removed from the application root. Static inline layout literals were also retired from Care Plan, Saved Care, and Payment Incidents in favor of their owned CSS modules. No API, persistence, authentication, authorization, financial, clinical, or workflow behavior changed.

## Verification

- 35 shared experience and dense-layout contract checks passed.
- 2 focused rendered-source checks for recovery and loading states passed.
- TypeScript typecheck passed.
- ESLint passed with four pre-existing warnings in `tests/provider-schedule-state.test.mjs` and no errors.
- Hosted Vercel build passed, including TypeScript and all 373 application routes/pages.
- `git diff --check` passed.

The broader legacy `rendered-html.test.mjs` source-string suite still contains 12 stale expectations from earlier page-copy and component migrations; 40 of its 52 checks pass. Those unrelated historical assertions are not represented as failures of this state batch.

## Acceptance boundary

This completes the code-level shared-state and residual static-layout portion of QV-UX-04. Physical phone/tablet review, real keyboard navigation, long Arabic-content review, and human screen-reader acceptance remain open. Source is committed to the local `staging` branch only; no staging or production deployment is included.
