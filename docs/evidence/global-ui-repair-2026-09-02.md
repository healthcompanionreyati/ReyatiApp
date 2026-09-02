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
- Grouped UI/accessibility contracts and scheduling lifecycle/state/booking regressions: **58/58 passed** in the final grouped run (55 in the initial run, with three new regression contracts added during the visual repair).
- `git diff --check`: passed.
- Local Next preview compiled and returned HTTP 200. This checkout has no local Clerk configuration, so signed-in visual checks require configured staging. Authentication was not bypassed.

## Hosted acceptance

First candidate `64c7c5b`, deployment `dpl_DP1JMp87VbF4MTjTovEgp3oG4EvR`, passed the configured hosted Next build, TypeScript and all 373 generated pages. It was assigned to the protected staging alias for authenticated visual checks. The prior alias target `dpl_2vHKenuGEDtirmMRsVQCmNvDfPys` was recorded before assignment.

Observed improvements: readable quick-access cards at 768/1079px, 72px tablet dock, readable provider trust panel, light/dark patient pages, desktop provider/admin geometry, labeled availability editor, and native patient/provider/audit dialogs with Escape/focus return. All activity uses the existing three synthetic Clerk development identities; no bookings, availability, organization records or permissions are changed. Normal read/sign-in audit events are recorded. UI language/theme controls are exercised; locale changes also record communication-preference audit events for these synthetic accounts and are restored to English.

The visual pass found further shared issues before handoff: a desktop sidebar offset persisted on small role consoles; legacy palette aliases left a light card inside a dark audit dialog; mobile console headers inherited a column-axis flex basis; mobile audit fields were still hidden by legacy declarations; and admin metric captions inherited nested columns. Repairs address these ownership conflicts rather than concealing text. Compact registry-owned dock labels retain full accessible names. The document-operations template now uses the shared wrapping toolbar. Final targeted rechecks passed as recorded below; physical-device and human screen-reader acceptance remain separate.

### Final staged release

- Source: `3fb9ef759deb36153e64f0f7b65fb5f4fa8bde8d` (includes the final mobile-modal clearance correction).
- Deployment: `dpl_CaJ4xbDZoD9ZXZ7Fhp7J8GTBcQEY`, **READY**, Preview target; immutable URL `https://qivaya-staging-r86mpjx7a-reyati-app.vercel.app`.
- Only `https://qivaya-staging-preview.vercel.app` was assigned. Project remains `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`; production was not promoted or reconfigured and no GitHub push occurred.
- Hosted configuration gate passed, Next compiled successfully, TypeScript passed and all 373 generated pages completed. The final grouped UI/accessibility/scheduling/booking run passed 58/58; targeted final lint and `git diff --check` passed. This turn did not rerun the entire historical 1,270-test suite.
- Final admin metric recheck at 320/390/768/1440px found no character-width heading/paragraph containers and no page overflow. Main x=0 at mobile/tablet and x=272 on desktop.
- At 320px in RTL, the 305px available page/header both begin at x=0, all inspected header controls remain inside it, and dock text stays within its 58px slots. The duplicate document-toolbar locale control is hidden while Refresh remains visible and the toolbar content fits its own height.
- Final mobile audit dialog uses 60px top clearance; the event identifier starts 4px below the 44px close control's bottom, removing the observed overlap. Escape closes the native dialog and returns focus to the event action.
- The inspected error-level browser log was empty. Existing Clerk development warnings are expected for this synthetic staging environment, not production authentication evidence.
- The local dev server was stopped. The browser was restored to English/light discovery at 1079×912px; the remaining signed-in identity is the existing synthetic admin used for the final read-only checks.

## Browser observations and measured scope

- Eleven core routes covered by the original review have been revisited at 390, 768 and 1440px widths. This is layout geometry plus selected screenshots/interaction states, not exhaustive testing of every form state at each size.
- Home was additionally measured at 390, 720, 721, 768, 820, 821, 940, 941, 1024, 1050, 1051, 1079, 1280 and 1440px, first English/light and then Arabic/dark. All 28 samples had page scroll width equal to the available page width. Quick-access cards stayed 76px tall, with text columns at least 209px wide. The dock was 72px through 940px and hidden at 941px and above. The adjacent appointment panel followed its own content height (212–365px), not the quick-access panel's height.
- Provider service rows at 390px expose visit type, duration, price, availability-window count and status, each in a labeled 131px cell. Provider patient rows expose latest appointment, next appointment, status and total. Provider request status remains visible in the accessibility tree.
- Role workspace main content begins at x=0 on mobile/tablet and x=272 on desktop; heading bounds remain inside the available page.
- Audit mobile rows expose time, actor, action, resource, result and risk in labeled 125px cells. The selected event opens immediately in a native modal instead of below the list. A dark-mode sample had a 359×681px pane within a 390×844px viewport; focus entered the event heading and Escape returned it to the originating event button.
- Selected screenshots confirm readable provider discovery/trust information, document-capture summary, patient cards, organization forms, and dark audit facts. Provider Arabic/mobile and home Arabic/dark samples remained readable and within the page.
- `/admin/document-queue-watch` was additionally sampled at 768 and 390px to exercise the highly reused document-operations template. No operational action was submitted.
- Screenshots are retained in this task's browser-tool outputs. No repository screenshot files are claimed.

## Remaining acceptance boundaries

The global implementation is not a claim that every state on every application route has received manual visual sign-off. Physical devices, real on-screen keyboards, zoom, human screen-reader review, long translated content and every loading/error/empty/denied/populated state remain a separate acceptance pass. The legacy compatibility layer remains documented; new work must use the shared system rather than extend historic CSS patches. Production promotion requires a separate release decision.
