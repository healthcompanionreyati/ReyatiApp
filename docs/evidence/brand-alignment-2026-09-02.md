# Qivaya brand-led workspace batch — 2026-09-02

## Problem and direction

The user's Notifications screenshot showed an oversized decorative hero, a heavy privacy panel and a narrow, floating inbox. The existing responsive repair did not meet the requested clean, professional brand direction. This batch is a component redesign, not another global override stylesheet.

Read all 53 slides of the supplied brand guide from the retained workspace PPTX; visually inspected the palette, spacing and light/dark UI examples (28, 34, 41, 42). Applied the exact core palette, accessible action Cyan, Sora/Manrope, 8-point spacing, quieter shadows and compact working surfaces. Approved logo files were preserved.

## Implemented scope

- Global shell: underlined active navigation, consistent stroke icons, compact theme/locale/account controls, Ink role sidebar, mobile dock and RTL active indicator.
- Shared `Workspace`, `PageHeading`, `Action`, `ActionLink`, `EmptyState`, `InlineNote` and `Icon` components. Tokens are the single owner of shared palette/type/spacing values.
- Notifications: full-width responsive inbox, honest loading/error/unread/empty states, explicit keyboard-readable actions, privacy explanation in expandable details, contextual links. Controller still uses the same owned GET/POST API; stale filter reads abort, unread items disappear when read, and mark-all clears the unread pagination cursor.
- Home: compact personal workspace heading, balanced priority/quick-access areas, functional icons, quieter hub cards, plain privacy language and retained emergency guidance.
- Find care: compact search-led heading, real catalogue counts, no hardcoded city search decoration, readable trust information and existing booking flow preserved.
- Health records: shared heading/actions, bounded search toolbar, clear record states and compact privacy context; existing record detail modal/data unchanged.
- Shared provider/admin legacy heading adapters now use the same unboxed hierarchy. Their full route content is not claimed as newly migrated.

No API authorization, credentials, production configuration, database schema, provider identity, clinical data, payments or document operations changed. No fake patient/provider/business records were added to the application. Local-only component fixtures are excluded from deployment.

## Verification before publishing

- 58 existing shared-UI, dense-accessibility and scheduling checks passed.
- 43 checks in the expanded shared UI/brand/inbox/preferences batch passed, including eight new actual React-render and callback/contract tests. Overlapping checks are not counted twice as additional coverage.
- Six updated legacy product-experience contracts and two affected notification ownership/recovery tests passed. Old tests requiring page-owned navigation were updated to root-shell ownership; source contracts are not visual evidence.
- TypeScript and targeted ESLint passed.
- Local actual-component SSR visual preview: Notifications at 1440×1000 and 390×844; mobile Arabic/dark populated layout sample; Home, Find care and Health records at 1079×900. This preview uses the actual components and stylesheet cascade but does not execute authenticated API workflows, so it is layout evidence only.

First hosted build: READY, `dd81580`, `dpl_3E37aAmEttPwrJTpkSGehpsFLZgJ`; Next compile, TypeScript and 373-page generation passed. Live inbox filtering/disclosure, 320px header, 1440px inbox and 768px Arabic/dark layout passed the focused checks. Live Home at 1079px showed the real empty state and readable quick actions. The hydrated care page exposed remaining legacy interference in filter/card layout; filters/cards were then moved to scoped component styles and shared heading geometry was made explicit. The corrected release is recorded below. No production release is authorized by these results.

## Final staging release — September 3

- Source: `4a8ded1`; deployment: `dpl_9e3Dcc5Cx161yv2bgptyByBmEpGv`, READY, Preview target.
- Immutable: <https://qivaya-staging-1xewpguot-reyati-app.vercel.app>.
- Protected alias: <https://qivaya-staging-preview.vercel.app>, assigned only after READY.
- Final hosted build: compile 67s, TypeScript 54s, 373-page generation 4.8s; successful.
- All nine brand/component tests pass after the final alignment reset. This is a focused batch, not a new full-suite run.
- Live final inbox at 320px: document scroll width 305px (no horizontal overflow), heading and inbox both start at 16px, heading wrapper padding is 0. Desktop inbox is 848px at 1440px viewport, replacing the narrow floating panel.
- Final sidebar caption resolves to `rgb(196, 220, 226)` on `rgb(19, 59, 69)`, the shared inverse pair. Bounded browser error log inspection returned no entries.
- The temporary local preview server was stopped. The browser handoff uses the protected staging Notifications page, not localhost. No production or GitHub push occurred.

Follow-up on September 3: hydrated Find care at 1079px now has compact labeled filters and a readable provider identity/price card. At 390px, long identity text wraps, details reflow below it, and document scroll width stays within the viewport. The existing profile dialog opens, closes and restores focus to its trigger without a booking mutation. A final shared-heading reset removes inherited mobile padding so heading and content edges align. Sidebar footer text explicitly retains inverse contrast. Health records at 1079px, the admin shell at 1440/390px and its mobile navigation, and the provider setup-required state at 768px were visually reviewed; this is not populated provider-journey acceptance.

## Still open

Remaining route component migration; full populated/empty/error/denied state matrix; physical phones/tablets; zoom and human screen-reader/Arabic review; the user's visual acceptance. The existing 334-route compatibility layer is not a claim that all 334 screens are polished.
