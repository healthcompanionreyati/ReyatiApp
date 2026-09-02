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

Pending deployment and observed desktop/tablet/mobile/light/dark verification. This document must not be used as visual sign-off until the results below are recorded. Physical device and human screen-reader acceptance remain separate.
