# Clerk entry-page theme repair — 2026-09-14

## Observed failure

The user's staging screenshot showed pale text on a white Clerk card, dark fields on that card, an unreadable primary logo and a foreground decorative circle covering the footer. Read-only inspection of the existing browser tab confirmed the card background was `rgb(255,255,255)` while card and title text resolved to `rgb(237,246,248)`; inputs resolved to the dark surface `rgb(19,59,69)`.

Both page files hardcoded a white Clerk background but left text colors to the shared dark theme. Three legacy stylesheets also owned the old auth shell. The pseudo-element circle was painted in front of the card.

## Repair

- A shared `AuthEntry` and CSS module replace the two legacy entry shells.
- Clerk's supported [appearance variables](https://clerk.com/docs/js-frontend/guides/customizing-clerk/appearance-prop/variables) map foreground, muted text, card, field, primary-button and feedback colors to the existing Qivaya semantic tokens. No new palette or UI dependency.
- The shell selects the existing reversed logo in dark mode. Neither logo file was edited.
- Card headings grow naturally; inputs, social buttons and footers have explicit readable surfaces. The decorative pseudo-elements are no longer mounted.
- The existing global theme control is positioned above entry-page content, not fixed over its form/footer. Other routes retain their existing placement.
- Routing, redirect fallback, Clerk native instructions, development badge, account-creation behavior and missing-key recovery remain intact. No authentication or permission relaxation.

## Evidence

- TypeScript passed; scoped ESLint passed.
- 18 focused authentication, navigation and theme regression tests passed.
- Real Clerk sign-in and sign-up components rendered locally using only the public staging development key observed on the hosted script tag. No secret key was copied, no account credentials entered, no form submitted and no OTP sent.
- 16 browser combinations passed: two routes × light/dark × 1440/768/390/320px. No horizontal overflow or framework error; headings, descriptions, labels, fields, Google-button text, footer actions and primary-button text all measured at least 4.5:1 contrast (minimum measured 5.023:1).
- Desktop dark sign-in and 320px light sign-up screenshots were visually inspected. A compact replay follows the theme-control placement change.
- Local artifacts: `work/auth-entry-ui/`; reusable verifier: `scripts/verify-auth-entry-ui.mjs` (requires local dev server and `QIVAYA_PLAYWRIGHT_MODULE`).

This verifies the rendered entry screens, not password/OTP submission or all subsequent identity steps. Clerk's native widgets and security behavior remain unchanged. Human accessibility and full authentication acceptance are still separate checks.

## Release state

Committed locally on `staging`. Not pushed or deployed: the preceding release is still waiting for Vercel deployment authorization. The user's currently open hosted tab therefore remains on the old design until publication. Production is unchanged.
