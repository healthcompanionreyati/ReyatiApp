# Patient, provider and admin UI review — 2026-09-02

This is the preserved **pre-repair** review. The subsequent implementation and measured repair evidence are recorded in [QV-UX-03](global-ui-repair-2026-09-02.md); the checklist at the end distinguishes completed implementation from remaining broad acceptance.

## Outcome: visual acceptance failed

The protected staging application has reproducible navigation, contrast, responsive-data and interaction defects. Passing build, API, role-isolation or CSS-contract tests did not establish visual usability. Do not treat the earlier implementation-completion entries as visual sign-off.

This was a review, not a repair or release. Application source, care records, service availability, organization state, permissions, production and deployments were not changed. Existing synthetic patient, provider and admin accounts were used through normal sign-in. Ordinary sign-in/access audit events may be recorded by the application. No appointments were confirmed, cancelled or created; no forms were saved.

## Scope and method

- Origin: `https://qivaya-staging-preview.vercel.app`.
- Desktop: **1440 × 1000** CSS pixels.
- Tablet: **768 × 1024** CSS pixels.
- Mobile: **390 × 844** CSS pixels.
- Eleven representative routes checked at all three sizes: **33 route/viewport checks**, using live screenshots, accessibility trees and DOM geometry. Tablet screenshots cover each role's primary workspace and care discovery; the same full-height dock was measured on the remaining routes.
- Additional boundary checks: 720, 721, 940 and 941px widths.
- Dark-mode samples: patient appointment history/details; provider patient roster at desktop/mobile; admin organizations on mobile.
- Interaction samples: patient provider-profile/time-selection dialog, appointment history/details, provider request details, weekly availability editor, and admin audit row selection. Inputs were not submitted.
- Screenshots are captured in this task's browser-tool outputs. No screenshot files are claimed in the repository.
- This is browser viewport emulation, not physical iOS/Android testing. Full Arabic/RTL, screen-reader, zoom, device-keyboard, every error/empty state and all application routes remain unreviewed.

| Journey | Routes reviewed | Important observed states |
| --- | --- | --- |
| Patient | `/`, `/providers`, `/appointments`, `/wallet`, `/document-capture` | Signed-in home, one synthetic provider and bookable times, appointment history and details, empty finalized records, draft-entry form |
| Provider | `/provider`, `/provider/services`, `/provider/patients` | Existing pending request, appointment details, one published synthetic service, seven weekly windows, one appointment-linked patient |
| Admin | `/admin`, `/admin/organizations`, `/admin/audit` | Authorized overview, existing synthetic organization and provisioning form, populated audit ledger and selected event |

## Confirmed defects and repair acceptance

### UI-01 — P1: tablet navigation covers the application

At 768 × 1024 the shared `.mobile-dock` is **1024px high**, positioned at **y = -8**, with 1010px-high links. A white panel and the tall active navigation item obscure the central page. Reproduced in patient, provider and admin routes.

Boundary measurements on the audit route:

| Width | Dock display | Dock height | Top |
| --- | --- | --- | --- |
| 720 | grid | 68px | 948px |
| 721 | grid | 1024px | -8px |
| 940 | grid | 1024px | -8px |
| 941 | none | 0px | 0px |

**Confirmed source conflict:** `app/globals.css:15` sets every `nav` to `height:100%`; line 16 does the same for navigation links. `app/quality.css:57` supplies a bounded dock height only at <=720px. `app/universal-ui-completion.css:220` turns the dock back on through 940px but does not override that global height rule.

**Acceptance:** explicit content/bounded height and block-start positioning across the complete dock breakpoint; no viewport-sized overlay; all five targets visible and usable; retest 720/721/768/940/941 with every role.

### UI-02 — P1: dark mode makes important information unreadable

- Appointment history and appointment-detail patient cards retain white backgrounds while text becomes pale. Measured patient-name color: `rgb(237,247,248)`.
- The provider patient roster retains light metric/table cards with pale text, while its page heading becomes dark navy on the dark page.
- Organization administration similarly renders its heading in dark navy on a dark surface. Form surfaces and surrounding text use inconsistent theme treatments.

**Source diagnosis:** hard-coded route backgrounds/colors coexist with partial theme overrides. Examples include `app/appointments-live.css:1`, provider route styles, and the limited dark-mode selector lists at `app/ui-stability.css:201`. Changing only text or only the parent surface cannot reliably theme nested cards.

**Acceptance:** use paired foreground/background tokens for each component, including selected/disabled states, cards, nested headers, status badges and inputs. Confirm readable text in both themes on all reviewed routes, rather than testing only the theme attribute.

### UI-03 — P1: navigation and theme control appear above modal content

On the mobile provider-profile/time-selection dialog, the patient dock and theme control remain visible above the modal, intruding into the interaction area. The same dock remains above the patient appointment-details dialog and provider availability editor.

Measured at 390 × 844: provider-profile dialog occupies y=10–834; dock occupies y=768–836 with z-index 100; theme control occupies y=714–758 with z-index 120. A modal marked `aria-modal=true` should not expose background navigation as a competing interaction layer.

**Source area:** `app/components/MobileDock.tsx`, route modal layers, `app/universal-ui-completion.css:220` and theme-toggle positioning.

**Acceptance:** one shared modal/sheet layering contract above app chrome, background made non-interactive, appropriate focus entry/trapping/restoration and a reachable close control. Verify at mobile and tablet heights with an on-screen keyboard before accepting.

### UI-04 — P1: small-screen layouts remove task-critical data

- Provider patient roster loses latest/next appointment, status and total fields on mobile; the visible/accessibility representation is reduced to identity and a generic appointment-context link.
- Provider service rows lose mode, duration, price, hours and active status on mobile.
- Provider schedule rows lose the visible status badge on mobile.

**Confirmed source:** `app/provider-patients.css:7–8` hides time/status/total and then next-appointment fields; `app/ui-completion.css:329–331` hides service-table fields rather than reformatting them.

**Acceptance:** labeled mobile cards or expandable rows retain the same essential facts as desktop. Do not pass responsiveness by hiding information a user needs to choose the next action.

### UI-05 — P2: mobile audit selection does not expose useful details

At 390px, the event panel has a 271px viewport around a **760px** table. Initially only time/actor are visible; action/resource/result/risk require horizontal scrolling, and the desktop column header is hidden. The selected detail panel is placed after the entire list: approximately y=4619 in the 24-event sample. Selecting the first event left that detail panel about 3497px below the viewport origin.

**Source:** `app/ui-stability.css:124` enforces a 760px table; `app/admin-audit.css:4` stacks detail after the event list; the small-screen table-header rules remove labels. `app/admin/audit/page.tsx` changes selection without revealing the panel.

**Acceptance:** compact labeled audit rows with an explicit detail action and accessible sheet/nearby disclosure; selected event details must be immediately apparent and keyboard reachable. A contained horizontal table alone is not sufficient mobile acceptance.

### UI-06 — P2: provider request details open out of view

Selecting the pending request on mobile appends an `.appointment-drawer` below the schedule instead of showing a visible drawer. In the measured selection state, its top was y≈758 and its bottom y≈1415 in an 844px viewport; decision controls were below view. Focus remained on the appointment row. The pane had no dialog role; its close control could receive Tab focus behind the bottom dock.

**Source area:** selected-request `<aside>` near the end of `app/provider/page.tsx` and the accumulated `.appointment-drawer` rules.

**Acceptance:** choose a coherent pattern—an accessible overlay sheet or an inline panel revealed/scrolled into view with a clear heading/focus transition. Preserve confirmation/ownership/version checks; this is not permission to execute any appointment decision.

### UI-07 — P2: navigation changes between neighboring workspaces

- Provider dashboard has a long ungrouped navigation list; services has four primary items; patient directory has six. Mobile hides the sidebar and offers five dock items without a complete provider workspace menu.
- Admin overview has grouped navigation and workspace search; organizations and audit replace it with a short different sidebar. Mobile hides the grouped directory/search with no equivalent full menu in those pages.
- Patient document capture replaces the standard patient header with a different header. Related content has several labels—Health, My health, Health records and wallet—without one consistent navigation hierarchy.

**Acceptance:** shared patient/provider/admin shells, stable navigation labels and active states, role-aware workspace switcher, and an accessible mobile menu that retains the full permitted navigation. Keep authorization enforced by the server.

### UI-08 — P2: oversized identity and decoration displace the task

The home heading uses the full email fallback as a greeting. At desktop it is 78px text with a **382px-high five-line heading**, wrapping inside words. On mobile it dominates most of the first screen. Document capture repeats its title three times and places a large overview block before the form. Provider mobile quick links and four tall service metrics push the working list several screens down.

**Source:** `app/page.tsx:135–143` uses `displayName` without an email-safe greeting; global/mobile heading and metric overrides amplify this. `app/universal-ui-completion.css:324` turns every matching metric group into a one-column stack; line 336 forces all mobile h1 sizes.

**Acceptance:** friendly short greeting with full identity in the account area; compact task-first page headings and summaries; visible primary task/list without traversing repeated hero content. Do not invent a person's name from an email.

### UI-09 — P1: light-mode content still has contrast failures

The care-discovery trust checklist uses dark `rgb(16,47,55)` titles and `rgb(83,109,117)` descriptions on dark tiles, at 10px. Document capture's pale overview card contains white description text. These are present in light mode, independent of the dark-theme issues.

**Confirmed trust-panel conflict:** `app/qivaya-overhaul.css:329–331` selects `.trust-panel li b/small` with greater specificity than the later `.trust-panel :is(...)` correction in `app/ui-stability.css:72–73`. Both use `!important`, so merely loading the latter file later does not fix those descendants.

**Acceptance:** remove the competing declarations at their source; pair text/surface colors within the actual component and check computed values and screenshots. Restore readable supporting text rather than adding another broad override.

### UI-10 — P2: availability editor truncates values and mislabels actions

At 390px, weekday and time controls are only ~80px wide: names and time values truncate (`Sunda…`, `09:0…`). The day/start/end controls lack descriptive accessible labels. All seven row-removal buttons are announced as **“Dismiss message”**, not “Remove [weekday] availability window.”

**Source area:** availability editor in `app/provider/services/page.tsx`; global fallback in `app/components/AccessibilitySync.tsx:316–318` labels any bare `×` button as a message dismissal.

**Acceptance:** stack each availability window into labeled day/start/end fields at narrow widths; show complete time values; give each removal control a contextual label. Replace generic DOM-wide label inference with component-owned semantics.

### Additional screenshot finding — UI-11 — P1: Quick Access collapses into vertical text

The user's follow-up home screenshot (`codex-clipboard-ec7ec257-1ff6-4ddb-ab42-968a6d779b98.png`, supplied 2026-09-02) shows the Quick Access panel keeping two tile columns inside a narrow sidebar. Ordinary labels such as “Manage appointments” break into one-to-three-character fragments. Both tile rows grow extremely tall, and the adjacent appointment card stretches to the same height despite its short empty-state content. This is screenshot evidence with a source-level diagnosis, not an additional live viewport measurement.

**Confirmed source conflict:** `app/core-experience.css:559` allows a 280px-wide secondary column; lines 642–669 place two equal tile columns inside it, then reserve 42px for each icon, 12px for its gap and 32px for horizontal padding. The quick panel itself has 44px horizontal padding. Near its minimum width, there is effectively no useful width left for the label. `app/home-experience.css:138` attempts to stack the parent at 1050px, but its single-class selector loses to the two-class desktop rule in `core-experience.css`. The stronger parent and tile stacking rules only apply at <=820px. Global `min-width:0` and `overflow-wrap:anywhere` in `app/universal-ui-completion.css:29–37` permit the word fragmentation, while `align-items:stretch` in `app/home-experience.css:37` propagates the height to the appointment card.

**Acceptance:** make tile columns respond to their available container width, with a single-column list or stacked icon/text before labels become cramped; align adjacent panels to their content; remove the conflicting breakpoint declarations. Keep the full labels and supporting copy—do not conceal the issue with clipping, smaller type or truncated words. Verify the home section at 820/821, 940/941, 1024, 1050/1051, 1079, 1280 and 1440px, plus the existing mobile size, both themes and Arabic/RTL.

## Why repeated visual patches have not held

`app/layout.tsx` imports **80 global CSS files**. This includes base styles and repeated quality, polish, completion, premium, readability, experience, overhaul, release and stability layers. Global `header`/`nav` rules and substring selectors such as `[class*="row"]`, `[class*="actions"]` and `[class*="main"]` affect unrelated components. Numerous `!important` rules make specificity more important than intended import order.

The confirmed tablet-height and trust-text conflicts demonstrate this directly. Other theme/spacing issues need component-level cleanup rather than assuming every symptom has exactly the same selector cause.

## Repair follow-up — QV-UX-03

The fixes were implemented as one coherent shared-UI batch. No new product modules, production changes or infrastructure reconfiguration were used to resolve these defects. See the linked repair evidence for candidate/deployment identity and the actual observation limits.

- [x] Shared dock dimensions and consistent responsive header/sidebar/full mobile menu for each role.
- [x] Semantic foreground/background tokens, isolated legacy cascade, and paired light/dark surfaces for the reviewed components.
- [x] Native modal layering, focus entry/return and background inertness; provider request details appear immediately.
- [x] Labeled mobile patient/service/audit data and visibly labeled day/start/end availability controls.
- [x] Email-safe greeting, compact console headings and a single document-capture title/summary hierarchy.
- [x] Container-responsive Quick Access and independent neighboring-panel height; 14 intermediate widths checked in English/light and Arabic/dark (28 samples).
- [x] Core eleven-route/three-width layout matrix revisited, with selected screenshots, light/dark, keyboard and RTL interactions. The relevant regression batch passes 58/58; configured hosted builds include TypeScript and 373 generated pages. This is not an exhaustive 33-case interaction/state audit.
- [ ] Full application/state visual acceptance, physical devices, real on-screen keyboards, zoom and human screen-reader sign-off remain separate. Retained tool screenshots and measured geometry establish only the reviewed scope.

No production publication or full-application visual sign-off is authorized or implied by this review.
