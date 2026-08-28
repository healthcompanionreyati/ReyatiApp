# Protected staging release and synthetic role acceptance

Date: 2026-08-29, Asia/Riyadh. **Partial acceptance; not production-launch approval.**

## Deployed scope

- URL: https://qivaya-staging-preview.vercel.app
- Vercel: `qivaya-staging`, `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`, team `team_RQGKSQ4cp7FJekIyzWgg6l5Z`.
- READY Preview deployment: `dpl_DyprYSZPvXLJrnpz5d6uLmbH3L74`, source `c141a6195c2158d4cbb1a8449ecd81bdaea80bc9`.
- Canonical alias explicitly assigned to that deployment. Unsigned requests redirect to Vercel SSO (302); signed-in authorized browser access works. No public protection exception was created.
- Source release commits: `805e24f` (origin/preflight), `57493ca` (packaging/fixture), `c141a61` (auth form handoff). Subsequent operator/evidence-only changes do not imply another app deployment.
- Separate local staging checkout retained its own Vercel linkage. Main checkout still links to production `prj_KsHN5o4Txsp9A9naf078Xk1CqHQh`; no GitHub push, production deployment, production data mutation or provider activation occurred.
- The first new-project deployment was unexpectedly assigned the staging project's Production target and correctly failed the Preview-only origin guard. The next failed because TypeScript included the Sites-only Vite config. Excluding that config and unnecessary snapshots from Vercel packaging fixed the build while preserving the original Sites files.

## Runtime and fixture evidence

- Hosted build configuration guard passed; Next.js build, TypeScript and generation of 373 static pages completed.
- `/api/health` reported `application: ok`, `database: ok`, with HTTP 503 because its five-production-pilot fixture requirement is not satisfied in minimal staging. `release: local` is the current health fallback for this CLI deployment; the exact deployed SHA is independently verified in Vercel metadata. Neither is a database outage or a full readiness pass.
- Three development-only Clerk users were created via the authorized staging dashboard after public sign-up stalled. Password/test-OTP sign-in worked. Visiting the home page called the normal identity API and provisioned each linked D1 account. No browser cookies were extracted and no production users were copied.
- `setupStagingRoles` read-only preflight confirmed three identities, no operational data and 14 planned statements. One atomic apply created one explicitly synthetic clinic/facility, practitioner membership/profile, zero-fee service, seven availability windows, one separate platform-admin role and a provenance audit event. Patient has no staff role. Foreign-key check returned zero violations.
- Staging's eight side-effect flags remain disabled. R2 keys are configured, but object read/write acceptance is not claimed.

## Hosted browser workflow

| Check | Observed result |
| --- | --- |
| Admin overview | One active organization, one verified synthetic provider, one platform role |
| Admin audit | Real identity/fixture/overview events; metadata masked |
| Patient discovery | One synthetic provider/service, 0 QAR, published availability |
| Patient booking | Aug 29, 09:00–09:30 Qatar time saved as pending |
| Provider review | Same patient booking visible in provider scope; confirmation succeeded |
| Patient refresh | Confirmed appointment visible |
| Patient cancellation | Explicit confirmation succeeded; schedule release message shown |
| Same-slot rebooking | Cancelled record's provider/service link reopened the 09:00 slot; new pending request saved |
| Patient restrictions | Provider setup required; platform administrator access required |
| Provider restriction | Platform administrator access required |

Final staging aggregate read: three users; one organization/provider/membership/platform role; one cancelled appointment and one pending appointment sharing one distinct start time; two slot-lock rows; seven in-app notifications; zero sent outbound messages; two payment-ledger records; zero checkout sessions. Zero foreign-key violations. Ledger records are not evidence of money movement; the test service is zero-fee and payment activation remains disabled.

## UX fixes and limited visual checks

- Restored Clerk's native verification headings instead of hiding them across all authentication steps.
- Excluded Clerk-owned forms from the application's unsaved-change warning so sign-in redirects are not intercepted. Normal application forms remain guarded.
- Admin overview, audit and booking dialog no longer showed the previously reported collapsed desktop geometry in these spot checks. At a 1079px viewport, document width was 1064px; the booking dialog measured 600px, within the viewport. Audit heading width was about 590px.
- Dark audit body computed `rgb(7, 25, 30)` with text `rgb(237, 247, 248)`; theme toggle worked.
- These are DOM/geometry and interaction checks, **not screenshot approval**, comprehensive contrast testing, mobile testing or screen-reader acceptance.

## HTTP matrix: intentionally not marked passed

[Machine-readable attempt](staging-role-http-2026-08-29.json): 22 checks attempted; 10 HTML checks passed, all 12 API/negative-role checks received 401, and **no role passed**. Normal signed-in UI workflows above work independently.

Using Clerk's documented development Backend API, three temporary sessions were created, 60-second tokens minted and all three sessions revoked afterward. The tokens had the correct issuer/user/session but omitted `azp`. A bounded diagnostic confirmed `token-invalid-authorized-parties` for Bearer transport; Cookie transport additionally lacked the development-browser binding. Adding the staging Origin header to the Backend API did not populate `azp`. Both additional diagnostic sessions were revoked.

No middleware origin restriction was removed, no fabricated identity/header fallback was added, and no temporary session value was written to source/evidence. The operator runner now detects the missing origin claim before application checks and fails closed while cleaning up its sessions. A supported origin-bound test-session transport is still required. Do not rerun this unchanged Backend API flow expecting a pass.

Official references: [Clerk test-session flow](https://clerk.com/docs/guides/development/testing/overview), [session-token origin claim](https://clerk.com/docs/guides/sessions/session-tokens).

## Grouped gate and remaining acceptance

The consolidated local gate passed **71/71 tests**: authentication-form boundaries, staging fixture/setup/configuration, scheduling lifecycle, task tracker, the HTTP verifier and the new operator-session guards. `git diff --check` passed. The local/hosted application builds already passed for the deployed application changes; the final operator/evidence-only changes did not trigger another deployment. No whole-suite rerun was performed after each browser action. Local tests are not a substitute for the failed hosted matrix above.

Remaining: compatible origin-bound HTTP test sessions; full 22/22 matrix; mobile/keyboard/visual acceptance; R2 object round-trip/document-specific acceptance; health/release semantics for minimal staging. Production activation prerequisites remain separately blocked in the tracker.
