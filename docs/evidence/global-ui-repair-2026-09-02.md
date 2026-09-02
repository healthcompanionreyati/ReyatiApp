# QV-UX-03 — global UI repair

## Scope and architecture

User approved complete UI repair after the cross-role review, specifically shared UI and no page-hardcoded presentation/data. Work is isolated to the `staging` checkout/project. Production, database, authentication/role policies and lifecycle handlers are unchanged.

- `app/ui/tokens.css` owns semantic colors, paired foregrounds, typography, spacing, density and stacking tokens for light/dark themes.
- 137 existing stylesheets use the `legacy` cascade layer. Existing `!important` escalation has been removed. Literal legacy surface/color declarations are migrated to semantic tokens; migration scripts document this mechanical transformation. This is not a claim that every historic CSS dimension or product-copy string has been removed.
- `GlobalChrome` owns application header/sidebar/mobile navigation. A shared bilingual route registry drives all sizes; route links do not confer authorization. Legacy route headers remain in source but are not presented alongside the shared chrome.
- `ModalLayer` supplies native browser top-layer modality, background inertness, focus containment and restoration. Existing save/busy/close handlers remain authoritative.
- Container-aware quick-access and discovery layouts prevent character-wide columns. Mobile provider/patient/service/audit information is labeled and reflowed rather than removed.
- Provider and audit details open in dialogs; weekly availability has visible labels and explicit remove-window controls. Home greetings no longer use an email as a large display heading.
- API-driven application data remains live. No providers, appointments, roles or fake counts were added.

## Pre-publication checks

- TypeScript: passed.
- ESLint: passed.
- Grouped UI/accessibility contracts and scheduling lifecycle/state/booking regressions: **55/55 passed**.
- `git diff --check`: passed.
- Local Next preview compiled and returned HTTP 200. This checkout has no local Clerk configuration, so signed-in visual checks require configured staging. Authentication was not bypassed.

## Hosted acceptance

First candidate `64c7c5b`, deployment `dpl_DP1JMp87VbF4MTjTovEgp3oG4EvR`, passed the configured hosted Next build, TypeScript and all 373 generated pages. It was assigned to the protected staging alias for authenticated visual checks. The prior alias target `dpl_2vHKenuGEDtirmMRsVQCmNvDfPys` was recorded before assignment.

Observed improvements: readable quick-access cards at 768/1079px, 72px tablet dock, readable provider trust panel, light/dark patient pages, desktop provider/admin geometry, labeled availability editor, and native patient/provider/audit dialogs with Escape/focus return. All activity uses the existing three synthetic Clerk development identities; no bookings, availability or organization state is changed (normal read-audit events are still recorded by the application).

The visual pass found two further shared issues before sign-off: desktop sidebar offset specificity persisted on small role consoles, and legacy role-palette variables left a light card inside a dark audit dialog. These were corrected at their shared source. Final candidate verification is pending; physical-device and human screen-reader acceptance remain separate.
