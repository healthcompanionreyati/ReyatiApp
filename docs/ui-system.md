# Shared Qivaya UI contract

## Ownership

1. `app/ui/tokens.css`: semantic light/dark colors, paired text, typography, spacing, control sizes and stacking. Change theme values here, not per page.
2. `app/ui/GlobalChrome.tsx` + `lib/ui-navigation*.ts`: header, sidebar, searchable full navigation and mobile dock. Add destinations to the registry; do not add another route-owned header or mobile menu. Navigation is presentation only: server authorization remains mandatory.
3. `app/ui/ModalLayer.tsx`: native modal shell. Wrap dialogs in this component, provide an accessible title, and preserve the existing close/busy handlers. Use `data-modal-close` on the explicit close button. Do not implement a second focus trap or a large z-index workaround.
4. `app/ui/system.css`: shared responsive contracts and compatibility adapters. Existing global/module styles are in `@layer legacy`; new component styles use local CSS modules and semantic tokens. Do not add `!important`.
5. `app/ui/Workspace.tsx` + `workspace.module.css`: product page width/gutters, compact headings, primary/secondary/quiet actions, empty/loading states and expandable inline notes. New product screens start here, not with a page-specific hero.
6. `app/ui/Icon.tsx`: functional 24px/2px-stroke interface icons. Keep the approved logo assets separate; do not redraw the brand mark as an interface icon.
7. `app/ui/NotificationInbox.tsx`: presentational inbox with explicit data, loading, failure, filter, pagination and mutation states. The route controller owns API reads/writes; the visual component must never invent records or counts.

## Brand direction and rollout

Source: supplied `Qivaya_Brand_Guidelines_v1.pptx`, slides 28–34, 37 and 41–42. The light application is Porcelain `#F7F9FA`, with white content surfaces and Ink `#133B45` text. Cyan `#009BB6` is a restrained directional accent; accessible Cyan `#007A8F` is used for text/actions on white. Amber `#FBAD3B` signals important moments, not a second competing CTA. Mist `#BAC9D3` is supporting color, not body text. Dark mode uses deliberate Ink-family luminance steps and paired light text. Sora owns headings; Manrope owns interface copy. Keep approved logo geometry and assets intact.

Use the guide's 8-point rhythm: 16px related controls, 24px card padding, 48px major section spacing. Functional controls remain at least 44px. Product pages use compact, unboxed headings; decorative identity patterns belong to appropriate marketing surfaces and never sit behind dense text or actions. Avoid nested floating cards, large shadows, all-purpose oversized banners and one-off viewport widths.

Rollout order:

1. Shared tokens, navigation, icons and workspace primitives.
2. Notifications, Home, Find care and Health records: establish the visual reference using real API state.
3. Move remaining patient/provider/admin route content into the same primitives in coherent journey batches. Existing compatibility rules still cover those routes; they are not equivalent to component migration or visual acceptance.
4. Complete route/state, device, zoom, keyboard, native Arabic and assistive-technology acceptance before production promotion.

The September 2 brand-alignment batch completes the first two implementation steps. It does not claim every legacy page is redesigned or accepted. See [brand-alignment evidence](evidence/brand-alignment-2026-09-02.md).

Compact mobile labels also live in the navigation registry; the complete route label remains the accessible name and appears in the full menu. Workspace-level context/refresh headers use `data-ui-toolbar`, with `data-ui-locale` on legacy locale controls so the application header remains the single locale owner. Direct dialog close controls reserve their own space, including above long IDs.

## Adding or changing a workspace

- Use real API state for loading, counts, identity, empty/error and denied states. Do not substitute fake counts or hardcoded user/provider names.
- Reuse semantic foreground/background pairs. An inverse surface must also use inverse text and muted text. A light/dark theme name alone does not establish contrast.
- Prefer container-aware grids. Do not place a two-column quick-action layout inside a narrow sidebar. Use `minmax(0, 1fr)`, normal word wrapping, and stack before content becomes unreadable.
- Keep important data on mobile. Reflow rows with visible labels (`data-cell-label`) rather than hiding price, time, status or actions.
- Do not subdivide metric-card text into columns. Icon, count, title and supporting text need an explicit card layout at its actual container width.
- Give every form control a visible label and every icon-only action a meaningful accessible name. Controls should meet the shared 44px target.
- Use logical dimensions/margins for RTL. Do not assume left/right or a fixed translated label length.
- Keep tables semantically meaningful; a horizontal scroll region is appropriate for genuinely tabular comparisons, while task rows should become labeled cards when narrow.
- Test the batch at desktop, tablet and phone sizes, light/dark, keyboard focus and at least one RTL sample. Source-contract tests are not visual acceptance.

## Maintenance

The `scripts/migrate-ui-*.mjs` scripts record the one-time legacy migration, including role-specific palette aliases. They are not a substitute for component design review. The semantic surface migration is deliberately inspectable; any unsuitable mapping should be corrected through token/context ownership rather than another override layer.

The role-palette migration resolves the first/light declaration to establish a surface role, then lets semantic tokens own the theme. It must not classify a normal card as an inverse surface merely because a later dark-mode override changes the old variable value. Historical pixel dimensions and unused legacy palette declarations still exist; this migration does not claim every literal or every old stylesheet has been deleted.

Run the grouped UI regression with `node --test tests/global-ui-system.test.mjs tests/accessibility-dense-ui-regression.test.mjs`; include affected behavior tests, typecheck/lint, and a hosted Next build before staging handoff. Keep production publication a separate decision.
