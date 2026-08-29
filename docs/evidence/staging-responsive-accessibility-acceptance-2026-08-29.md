# Protected staging responsive and accessibility acceptance — 2026-08-29

## Scope

This batch covers shared patient, provider, partner, and platform-operation shells. It does not enable production traffic, document upload, scanning, notification delivery, payments, or any other side-effect gate.

## Repairs completed

- Closed the 821–940px navigation dead zone by aligning the shared role dock with the breakpoint where the patient primary navigation disappears.
- Added safe-area bottom clearance and moved the theme control above the dock throughout the tablet/phone range.
- Raised shared interactive targets to at least 44px and preserved forced-colour focus/border visibility.
- Made Enter-key skip navigation explicitly focus and scroll the first page heading while preserving the route hash.
- Added explicit theme-toggle pressed state and stable loading-state metadata.
- Localized native form validation support text for Arabic RTL workspaces.
- Raised dense audit-ledger text and row sizing without widening the desktop grid or removing horizontal table containment.

## Consolidated gate

- TypeScript: passed.
- Targeted lint: passed.
- Focused responsive, accessibility, navigation, admin-shell, settings, and document-workspace checks: **41/41 passed**.
- Production-equivalent Next.js build: passed; **373/373 pages generated**.

## Hosted evidence

- Deployment: `dpl_5TGVMPDgK2ZUBLnqt6VJubKepHsx`.
- Commit: `d62823e`.
- Canonical protected staging alias: `https://qivaya-staging-preview.vercel.app`.
- Enter on the hosted skip link set `#qivaya-page-content`, focused the page `H1`, and placed it 111.8px below the viewport top.
- Dark-theme control reported `aria-pressed="true"`, `data-theme="dark"`, and `color-scheme: dark` after activation.
- Arabic dark-theme interaction produced `lang="ar"`, `dir="rtl"`, main `dir="rtl"`, and the Arabic title `الرئيسية · Qivaya`; the preview was restored to English/light afterward.
- The deployed CSSOM contains the <=940px five-column dock contract.

## Boundaries

- This is automated responsive and hosted keyboard/theme/RTL acceptance, not a claim of completed human screen-reader or physical-device testing.
- The commercial document scanner remains unconfigured and every document side-effect gate remains fail-closed.
- Production and GitHub main were not changed.
