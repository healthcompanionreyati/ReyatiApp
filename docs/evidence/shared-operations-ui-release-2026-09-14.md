# Shared operations UI release — 2026-09-14

## Scope and changes

Implementation on the existing `staging` branch, based on `4a84161`. The route inventory in `tests/operations-shell-migration-routes.json` lists all 78 administrator and partner pages consolidated in this batch.

- One shared workspace owns page hierarchy, global locale/theme, home links, optional boundaries and summary layout. Removed duplicate rails, logos, local locale controls and repeated headings.
- Five domain stylesheets now respond to their available content container, not just the viewport. The shared workspace gives nested article/section headers intrinsic height so translated card titles and status chips cannot overflow an inherited application-bar height.
- Workspace hydration completes before the legacy accessibility synchronizer mutates its DOM. The shared H1 is the keyboard skip destination.
- Added missing integration/exchange routes to searchable global navigation, without changing authorization.
- Restored family appointment and booking shortcuts only for an active relationship with a subject identifier and appointment consent. Query identifiers remain encoded. Existing server-side access checks remain authoritative.
- Replaced obsolete ChatGPT-identity copy with provider-neutral verified-identity copy. Clerk authentication is unchanged.

No database, seed, credential, authorization, payment, clinical, scanner, retention or external-delivery activation changed. No new UI package was added. Domain handlers and API paths in the migrated routes were preserved.

## Verification

| Check | Result |
| --- | --- |
| Complete top-level automated test suite | 1,337 passed; zero failures |
| Shared shell regressions | Seven tests cover route ownership, navigation, consent-gated links, Arabic partner scope, responsive contracts and CSS references |
| Responsive synthetic matrix | 188/188 passed across migrated desktop/mobile routes and representative tablet, 320px dark and Arabic RTL states |
| Final card-header regression replay | 40/40 representative route/profile combinations passed, including explicit child-containment measurements after the intrinsic-height correction |
| Keyboard, English and Arabic mobile | Skip link reaches H1; integration search finds Certificates; native modal blocks background focus; Tab returns from browser chrome into the modal; Escape from its close control closes it and restores the opener |
| TypeScript | Passed |
| Next production-mode build | Passed; 373 pages generated. The final CSS-only intrinsic-height correction was additionally compiled and verified by the local Next browser replay |
| ESLint | Zero errors; four existing unused-stub-parameter warnings in provider schedule tests |
| Git whitespace check | Passed using the checkout's normal CRLF settings |

The tests were updated to exercise current shared components instead of stale duplicated navigation, retired copy and CSS selectors. They retain domain/API/permission assertions. Passing these contracts is not proof of every real account workflow.

Browser checks intercept local API calls with explicitly synthetic responses. Unknown reads return restricted states and writes are rejected. No real patient records or hosted credentials were used. The initial full matrix and the stronger final representative replay are different runs; neither is represented as complete human visual acceptance.

Reproducible tools: `scripts/verify-responsive-operations.mjs --all` and `scripts/verify-operations-keyboard.mjs`. Supply the Playwright module location through `QIVAYA_PLAYWRIGHT_MODULE`; the responsive script rejects non-localhost targets. Local raw artifacts are in ignored `work/operations-ui-acceptance/` and `work/release-suite.xml`.

## Publication and remaining acceptance

The linked deployment target is `qivaya-staging` (`prj_l9gKn23TQwn13JaezT4h7QzBh1u5`), not the production project. Vercel CLI 59.15.1 returned `Not authorized` during the release identity check. The connected project read succeeded and still reported the prior READY deployment `dpl_8sje4EzAeWUCy9pRKpFvmEf2Qvuq` at `qivaya-staging-3vm57iklv-reyati-app.vercel.app`.

This local batch is **not yet published**. Production remains untouched. Staging deployment and authenticated hosted verification must follow renewed deployment access. Physical devices, zoom coverage, native screen readers, human Arabic review and full route/state acceptance remain open. Company registration, banking and commercial vendor activation remain intentionally deferred.
