# Qivaya delivery task tracker

This file is the persistent source of truth for implementation work. Every batch must update this board in the same commit as the implementation. A task is marked done only when its acceptance evidence exists in the repository or the deployed production environment.

## Status rules

- `[x] DONE` — implemented, verified, and committed.
- `[ ] IN PROGRESS` — the single batch currently being executed.
- `[ ] NEXT` — unblocked and ordered for implementation.
- `[ ] BLOCKED` — requires a named decision, credential, vendor, real-world owner, or external approval.
- `[ ] DEFERRED` — intentionally outside the current release.
- Keep no more than one implementation batch `IN PROGRESS`.
- Do not mark an external integration done from code presence alone; production evidence is required.

## Current release baseline

| Item | Current evidence |
| --- | --- |
| Production | [www.qivaya.com](https://www.qivaya.com) |
| Git branch | `main` |
| Source / deployment identity | Local scheduling implementation through `7f88be4`, staging preparation `fe4e6a4`, and the staging auth-boundary batch below are verified locally. Vercel inspection on 2026-08-28 reports production deployment `dpl_BRebB2Vpt7LMvpqe7pGkAmPbrfRW` READY at `dbcd2f2`. A branch commit is not a deployment. |
| Application pages | 334 |
| API routes | 339 |
| Automated test files | 160 |
| Expand-only migrations | 114 |
| Hosting | Vercel production |
| Database | Cloudflare D1 |
| Protected object storage | Cloudflare R2 adapter and guarded document lifecycle |
| Authentication | Clerk |
| Transactional email | Resend integration and webhook foundation |
| Production health | Previously recorded healthy; not rechecked by the local branch-completion gate |

## Active batch

DONE — QV-UX-04E account trust-center refinement. Account security, Communication & language, Privacy Rights and Consent Center now use the shared Qivaya workspace, page hierarchy, global chrome and a reusable trust-center flow layer. Duplicate headers and route heroes were removed while live APIs, session revocation, email verification, consent safeguards, privacy-request history, Arabic/RTL and light/dark behavior remain intact. Twenty-four focused contracts, typecheck, lint and the hosted Next/TypeScript/373-page build pass. Protected-staging publication remains pending; production was not changed. [Evidence](evidence/account-trust-center-refinement-2026-09-04.md).

DONE — QV-UX-04D account and document workspace refinement. Documents, Account profile, Notification preferences and Accessibility settings now use the owned Qivaya workspace, page-heading, surface, action, feedback, state, form and responsive-list primitives. Competing route headers and legacy page shells were removed while real account APIs, document lifecycle controls, communication preferences, profile history, Arabic/RTL and light/dark behavior remain intact. Twenty-three focused brand/navigation contracts, typecheck, lint and the hosted Next/TypeScript/373-page build pass. Protected-staging publication remains pending; production was not changed. [Evidence](evidence/account-document-preferences-refinement-2026-09-04.md).

DONE — QV-UX-04C patient utility refinement. Health records, family access, payments and support now use the owned Qivaya workspace, surface, action, feedback, state, form, status and responsive-row primitives. Competing page headers and legacy route shells were removed while the live account-owned APIs, delegated access, checkout, consent, case messaging, Arabic/RTL and light/dark behavior remain intact. Sixteen focused brand/navigation contracts, typecheck, lint and the hosted Next/TypeScript/373-page build pass. Protected-staging publication remains pending; production was not changed. [Evidence](evidence/patient-utility-refinement-2026-09-04.md).

DONE — QV-UX-04B shared-workspace refinement. Patient appointments, provider schedule and admin operations overview now use the owned Qivaya primitives and one route-scoped responsive layout, with the global chrome as the only navigation layer. Live APIs, role enforcement, mutation semantics, Arabic/RTL and light/dark themes are preserved; no UI dependency was added. The 83-check focused contract suite, typecheck, lint and hosted Next/TypeScript/373-page build pass. Protected-staging release is pending from this clean source commit. [Evidence](evidence/shared-workspace-refinement-2026-09-04.md).

DONE — QV-UX-04A brand-led core workspace batch, released to protected staging at `4a8ded1` / `dpl_9e3Dcc5Cx161yv2bgptyByBmEpGv` on 2026-09-03. The supplied Qivaya guide now drives shared tokens, typography, navigation, icons and workspace components, plus Notifications, Home, Find care and Health records. Nine brand/component checks, affected regressions, typecheck/lint and the hosted Next/TypeScript/373-page build passed. Live checks covered inbox states/controls, narrow/desktop layout, Arabic/dark tablet, loaded care cards and modal focus return; final 320px heading/inbox edges align at 16px and inverse sidebar text resolves correctly. The broader QV-UX-04 route migration and human/device acceptance remain NEXT, not done. No production, GitHub or business-data changes. [Scope and evidence](evidence/brand-alignment-2026-09-02.md).

DONE — QV-UX-03 shared-UI implementation and core-journey repair, released only to protected staging at `3fb9ef7` / `dpl_CaJ4xbDZoD9ZXZ7Fhp7J8GTBcQEY`. Semantic light/dark tokens, isolated legacy cascade, one global navigation shell, native dialogs, responsive cards and labeled mobile data are implemented. The 58-check regression batch, lint and hosted Next/TypeScript/373-page build pass. Core eleven-route/three-width geometry and selected interaction screenshots were revisited, plus 28 home breakpoint/theme/RTL samples. Final narrow-header, metric, toolbar and modal-clearance checks passed. Full application-state/device/screen-reader acceptance is **not complete**; QV-UX-04 below tracks it. Production and GitHub were not changed. [Implementation and measured evidence](evidence/global-ui-repair-2026-09-02.md).

**Pre-repair browser review — 2026-09-02: visual acceptance FAILED.** Eleven patient/provider/admin routes were reviewed at desktop 1440×1000, tablet 768×1024 and mobile 390×844. That review established the dock, contrast, hidden-field, modal, navigation and card-width defects subsequently repaired by QV-UX-03 above. The historical findings are retained rather than rewritten as passes. Prior automated responsive-contract results alone were not visual sign-off. [Original findings and updated repair checklist](evidence/journey-ui-review-2026-09-02.md).

**Latest hosted batch — 2026-09-02:** QV-STG-11 is READY at source `8aa5410`, deployment `dpl_2vHKenuGEDtirmMRsVQCmNvDfPys`, on [protected staging](https://qivaya-staging-preview.vercel.app). Operational health is now HTTP 200 with the full expected source SHA; pilot data is explicitly blocked, with a missing pilot fixture and insufficient (not empty) catalogue. All seven read-only response checks, security headers and unsigned SSO protection passed at the immutable URL and canonical alias. The batch passes 37 grouped checks, all 1,270 tests, lint and both builds (Next includes TypeScript/373 pages). No production, GitHub, data, credential or side-effect changes. [Evidence](evidence/staging-health-release-2026-09-02.md).

**Previous hosted batch — 2026-09-02:** source `77a342b`, deployment `dpl_9YC7BHDF6AVrfX2XTSCNczA79QQp`, delivered QV-DEP-02/03's hash-verified parser mitigation across 20 copies. Fresh install, 1,257 tests, lint and both builds passed. Its historical pilot-data health 503 is superseded by QV-STG-11 above. The two upstream npm warnings remain visible while QV-DEP-04 awaits a corrected release; the local mitigation remains enforced. [Evidence](evidence/image-parser-mitigation-2026-09-02.md).

**Latest local batch — 2026-09-02:** QV-DEP-01 updates React and the compatible build-tool dependency tree. npm's affected-package entries fell from **18 to 2**; the production-dependency-only view is **0**, but the full audit is not clean because legacy Vinext still imports unpatched `image-size`. All **1,252 tests**, lint, three Worker typechecks and both application builds passed. Changes are committed locally on `staging`, not deployed or pushed to GitHub. QV-DEP-02 tracks the remaining framework dependency migration; QV-DEP-03 tracks publishing the protected Vercel staging build. [Evidence](evidence/dependency-security-2026-09-02.md).

**Latest batch — 2026-08-29 (supersedes the historical setup snapshots below):** [protected staging](https://qivaya-staging-preview.vercel.app) is READY at `d62823e`, deployment `dpl_21ErfkhGASwZQhZWoozcc7UaKAnk`, and the canonical alias is assigned to it. QV-STG-09 replaced the bucket-restricted R2 credential in both staging-project scopes, passed full object round trips before and after exact retirement of the old key, and removed every synthetic probe object. The active credential expires 2026-09-28. This release retains the completed 22/22 role matrix, navigation/search corrections, document-lifecycle rehearsal and responsive/accessibility implementation. Every document side-effect gate remains disabled. No GitHub push or production deployment. [Credential-rotation evidence](evidence/staging-r2-credential-rotation-2026-08-29.md); [responsive/accessibility evidence](evidence/staging-responsive-accessibility-acceptance-2026-08-29.md); [release evidence](evidence/staging-release-acceptance-2026-08-29.md); [document evidence](evidence/staging-document-lifecycle-rehearsal-2026-08-29.md).

- [x] Correct Vercel account and separate staging checkout/linkage.
- [x] Exact protected Preview origin, configuration guard and hosted build.
- [x] Live D1 connection and three real Clerk development identities, linked through the application.
- [x] Atomic synthetic fixture: one clinic/facility, one practitioner, zero-fee service, seven availability windows, separate platform admin; patient has no staff role.
- [x] Patient booking → provider confirmation → patient cancellation → same-slot rebooking through the hosted UI.
- [x] Patient denied provider/admin; provider denied admin in the UI; admin totals and audit records render from staging data.
- [x] Sign-in verification headings restored and Clerk forms excluded from the application's unsaved-change warning.
- [x] Desktop containment spot checks and dark-theme audit rendering; no claim of complete visual acceptance.
- [x] Full 22-check HTTP role matrix: **22/22, all 3 roles passing** at 2026-08-28 23:00 UTC (2026-08-29 local). The official Clerk Frontend API exchanges 60-second single-use tickets for origin-bound sessions; exact `azp`, issuer, subject and expiry checks remain enforced. All three temporary sessions revoked. Patient/provider forbidden APIs return actual 403 responses. [Machine evidence](evidence/staging-role-http-origin-bound-2026-08-29.json) supersedes the earlier 10/22 attempt, which remains retained as historical evidence.
- [ ] Complete mobile, keyboard/assistive-technology and visual acceptance.
  - **Completed implementation pass:** core-workspace search, care-search submission and truthful empty/error states, route-aware mobile navigation/auth exclusions, and compact navigation containment shipped together. **55/55 grouped local checks**, targeted lint and the hosted Next.js/TypeScript build passed. Core admin search, care-search reset/submission, results focus and Arabic/dark readability passed limited hosted interaction checks. Full phone/tablet/assistive-technology acceptance remains open. [Batch evidence](evidence/navigation-search-experience-2026-08-29.md).
  - [x] Automated responsive and keyboard acceptance: the shared dock now covers the same <=940px range where primary navigation is hidden, tablet safe-area spacing and theme-toggle clearance are explicit, touch targets are at least 44px, and dense audit text is protected. Enter-key skip navigation now lands on `H1#qivaya-page-content` at 111.8px with the correct hash. Hosted light/dark and English/Arabic RTL state/title checks passed. **41/41 focused checks**, TypeScript, lint and the full 373-page build passed. [Evidence](evidence/staging-responsive-accessibility-acceptance-2026-08-29.md).
  - [ ] Human screen-reader review and physical/emulated phone/tablet visual sign-off remain separate. The automated contract and hosted interaction evidence do not claim human assistive-technology acceptance.
- [x] Private R2 object round-trip executed in the hosted Preview build using the existing staging-only sensitive credentials: absence, conditional write, metadata, downloaded bytes, ownership-checked delete and final absence all passed. The one synthetic probe object was removed; no document record or patient file was touched. [Hosted machine evidence](evidence/staging-storage-round-trip-2026-08-29.json).
- [ ] Document upload/scan/lifecycle acceptance. A successful direct object round-trip is not an application upload or scanner integration test; document-specific signing/scan configuration remains separate.
  - [x] Network-isolated application lifecycle rehearsal: owner-bound upload, checksum/private handoff, durable scan jobs, pending-to-clean release, infected/integrity/page-count quarantine, signed polling, cleanup reconciliation, timeout recovery, access-blocked deletion and verified permanent deletion all execute against the real services. **45/45 grouped checks passed** with synthetic bytes, in-memory D1-shaped state, deterministic storage/scanner adapters and no external call. [Evidence](evidence/staging-document-lifecycle-rehearsal-2026-08-29.md); [runbook](runbooks/document-lifecycle-rehearsal.md).
  - [x] Hosted patient workspace confirms the intended fail-closed posture: private R2 is connected, the commercial scanner is unconfigured, delivery is inactive, and the upload control remains disabled.
  - [ ] Hosted application upload and vendor scan acceptance remain separate and blocked on the approved private scanner contract, credentials, processing region and PDF page-count assurance. Do not enable staging or production side-effect gates to manufacture a pass.

Vercel's CLI created an existing **staging-project automation bypass credential** for protected HTTP checks. Public protection remains enabled; its value was handled only in memory/encrypted transfer and is not in source. Earlier statements below that no automation credential exists describe the pre-deployment inspection only.

**Authorization restored — 2026-08-29:** a separate local Vercel CLI profile completed official authorization. `whoami` now confirms `healthcompanionreyati-9603`, and `project inspect qivaya-staging --scope reyati-app` confirms the exact staging project `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`, owned by Reyati App. The original CLI profile and production project linkage were preserved. No application upload, deployment or cloud configuration change was made. Use the dedicated profile documented in the runbook for all subsequent staging CLI commands; do not reuse the conflicting default profile.

**Staging access check — 2026-08-29:** the signed-in dashboard confirms Require Log In / Standard Protection, no automation bypass secret and no configured protection exception. The Domains screen shows `project-rpftf.vercel.app` with **No Deployment**, assigned to Production within staging; this is not the approved protected preview origin and was not added to the runtime allowlist. No domain, protection, credential or production linkage was changed. [Next deployment steps](runbooks/isolated-staging.md#deployment-access-check--2026-08-29).

**Release handoff checked 2026-08-28:** Vercel production remains at the previously inspected `dbcd2f2`; no source was pushed or application deployed. The separate Vercel project is `qivaya-staging`, with model-training data sharing disabled and no deployments/domains. It now has 17 Config variables and five logical Secret keys: two native Clerk keys plus the gateway and two bucket-restricted R2 credentials, all scoped to Production/Preview inside staging only. Vercel displays the three newly added keys as separate Production/Preview entries. The dedicated staging D1 gateway is deployed with its actual staging-only binding verified; all 114 migrations are applied and identity/care tables remain empty. Runtime credential validation, synthetic identities and application deployment remain pending. Do not substitute the investor persona overlay or pending synthetic production provider for hosted role-isolation evidence. No production vendor, role, database or deployment was changed.

**Credential review update:** Wrangler operator credentials remain encrypted outside the application and were never copied to Vercel. The distinct gateway secret remains stored in the staging Worker, secure operator keyring and staging Vercel Secret settings. QV-STG-09 replaced the R2 credential in both scopes of the separate staging project. The active credential allows Object Read & Write only for `qivaya-staging-documents`, expires **2026-09-28**, and has no bucket-administration permissions. Its hosted pre- and post-revocation object round trips passed with complete cleanup; the old staging credential was retired. The production credential was untouched. [Rotation evidence](evidence/staging-r2-credential-rotation-2026-08-29.md); [configuration and activation sequence](runbooks/isolated-staging.md#credential-provisioning-review--2026-08-28).

## Completed implementation batches

- [x] **DONE — QV-UX-04E: account trust-center refinement** — migrated Account security, Communication & language, Privacy Rights and Consent Center to the shared global chrome, workspace and page-heading system. A scoped trust-center flow provides consistent width, spacing, focus and responsive behavior without a global override sheet or new dependency. Existing API-backed session, email-verification, consent and privacy-request safeguards remain authoritative. Twenty-four focused contracts, typecheck, lint and the hosted Next/TypeScript/373-page build passed. Local staging source only; protected staging publication is pending and production was untouched. [Evidence](evidence/account-trust-center-refinement-2026-09-04.md).

- [x] **DONE — QV-UX-04D: account and document workspace refinement** — migrated Documents, Account profile, Notification preferences and Accessibility settings to the shared Qivaya workspace and visual primitives without adding a component library or hardcoded business fixtures. Existing API-backed document, profile, preference and accessibility behavior remains authoritative. Twenty-three focused contracts, typecheck, lint and the hosted Next/TypeScript/373-page build passed. Local staging source only; protected staging publication is pending and production was untouched. [Evidence](evidence/account-document-preferences-refinement-2026-09-04.md).

- [x] **DONE — QV-UX-04A: brand-led core workspaces** — exact supplied-guide palette, Sora/Manrope, quieter surfaces and shared controls; rebuilt Notifications, Home, Find care and Health records with real API state. Removed hydrated legacy interference from care filters/cards and compact headings. Protected staging source `4a8ded1` is READY; focused regression/build and live layout/interaction checks passed. This completes the reference batch, not every legacy module. [Evidence](evidence/brand-alignment-2026-09-02.md).

- [x] **DONE — QV-UX-03: global UI and core responsive repair** — shared theme/navigation/modal ownership, 137 legacy sheets isolated in the cascade, container-aware home/discovery layouts, labeled mobile provider/audit data, and compact console/toolbar/metric layouts. Protected staging source `3fb9ef7` is READY; 58 grouped checks, lint and hosted Next/TypeScript build pass, with measured core-journey follow-up. No claim of exhaustive all-route/device acceptance. [Evidence](evidence/global-ui-repair-2026-09-02.md).

- [x] **DONE — QV-STG-11: environment-aware health and release reporting** — exact pinned staging can report operational health without production-pilot fixtures; real query/configuration failures stay 503, pilot blockers remain explicit, and CLI/Git builds report a full source SHA with conflict refusal. Production verifier still rejects incomplete/non-production evidence. All 1,270 tests, lint, both builds and protected hosted smoke checks passed; source `8aa5410` is READY on the staging alias. [Evidence](evidence/staging-health-release-2026-09-02.md).

- [x] **DONE — QV-DEP-03: protected staging dependency release** — deployed exact source `77a342b` as Preview, verified READY metadata and hosted patch/configuration gates, assigned only the existing staging alias, and passed public-page/signed-out API/SSO checks at both URLs. Application/database health checks pass; pilot-readiness 503 is recorded separately. No production, GitHub, credential or side-effect changes. [Evidence](evidence/image-parser-mitigation-2026-09-02.md).

- [x] **DONE — QV-DEP-02: bounded image-parser security mitigation** — applied hash-verified guards for ICNS/JXL/HEIF loops to all 20 ESM/CommonJS bundled copies, with install/build gates, bounded worker-thread malformed-image regressions and valid public asset coverage. Fresh install, all 1,257 tests, lint and both builds passed. Retains two upstream audit warnings honestly; not an upstream patch or a blanket security certification. [Evidence](evidence/image-parser-mitigation-2026-09-02.md).

- [x] **DONE — QV-DEP-01: compatible dependency-security remediation** — aligned React/renderers at 19.2.8; upgraded Cloudflare/Vite tooling and vulnerable transitive dependencies; narrowly replaced the deprecated loader's esbuild and verified both TypeScript module transforms. Corrected Miniflare 5 test setup and the legacy-auth guard false positive. 1,252/1,252 tests, lint, three Worker typechecks and both application builds passed. Local staging only; two related high audit entries remain tracked, with no risk suppression or forced beta migration. [Evidence](evidence/dependency-security-2026-09-02.md).

- [x] **DONE — QV-STG-09: staging credential rotation** — replaced the bucket-restricted R2 credential in Preview and Production scopes of the separate staging Vercel project, passed hosted object round trips before and after retirement of the old key, removed all synthetic probe objects, and reassigned the protected alias to READY deployment `dpl_21ErfkhGASwZQhZWoozcc7UaKAnk`. Replacement expires **2026-09-28**. Production storage, Vercel, domain and GitHub remained unchanged. [Evidence](evidence/staging-r2-credential-rotation-2026-08-29.md).

- [x] **DONE — QV-STG-08: scoped staging storage and gateway credentials** — created the approved R2 object credential for only `qivaya-staging-documents`, with 30-day expiry; securely transferred its S3 pair and the existing gateway secret into staging-only Vercel Secret settings. No plaintext secret files, account-wide D1 key, production change or application deployment. [Evidence and expiry](evidence/staging-storage-credentials-2026-08-28.md).

- [x] **DONE — QV-STG-07: approved Clerk staging connection and configuration** — submitted the reviewed native connection only to the isolated staging project, enabled Sensitive, verified both integration-managed keys are Secret type and scoped to Production/Preview in staging, and saved 17 non-secret configuration variables including all eight disabled side-effect flags. Reload verified all 19 variable names/scopes. Values remain protected; runtime key validation, gateway/R2 secrets and hosted app acceptance are pending. [Evidence](evidence/staging-clerk-connection-2026-08-28.md).

- [x] **DONE — QV-STG-06: hosted staging gateway and database activation** — successful operator authorization, secure gateway credential provisioning, isolated Worker deployment and actual binding inspection, four hosted security/read smoke checks, and 114/114 exact migration-ledger matches. Foreign-key integrity passed; users/organizations/providers/appointments remain empty. 23 focused configuration/auth/tracker tests passed. Vercel staging is not deployed or connected; no production change. [Hosted evidence](evidence/staging-gateway-activation-2026-08-28.md).

- [x] **DONE — QV-STG-05: staging identity metadata verification** — signed-in dashboard confirmed the separate development instance and public `pk_test_` key, now recorded in the inventory. Prepared official Cloudflare OAuth consent without submitting it. 23 focused configuration/auth/tracker checks passed; no runtime implementation change, secret transfer or deployment. [Follow-up evidence](evidence/staging-gateway-2026-08-28.md#follow-up-clerk-dashboard-verification).

- [x] **DONE — QV-STG-04: staging database gateway and separate Clerk resource** — created `qivaya-staging` Clerk product on Hobby without paid add-ons; implemented the sole-D1-binding Worker, typed adapter, exact configuration guard and account-token/fallback refusal. 40/40 focused checks, app/Worker typechecks, targeted lint, Worker dry-run packaging and Vercel build passed. [Evidence](evidence/staging-gateway-2026-08-28.md). Local source/resource creation only: no gateway deployment, key connection, migration or hosted acceptance.

- [x] **DONE — QV-STG-03: isolated staging resource creation** — user-approved D1 `qivaya-staging` and private Standard R2 `qivaya-staging-documents` created; returned database ID recorded; zero D1 tables and empty/private bucket verified. No production data copy, public access, plan upgrade, secrets or deployment. [Evidence](evidence/staging-resources-2026-08-28.md).

- [x] **DONE — QV-STG-02: staging authentication boundary and settings** — exact staging project/team/origin and test-identity bindings guard the proxy and server identity reader; incomplete staging returns 503/no identity instead of legacy-header fallback. Production origin rules unchanged. Recorded production D1 ID is rejected by preflight. Approved project rename/data-sharing changes verified; 24/24 focused tests, targeted lint and Vercel build (including TypeScript) passed. [Evidence](evidence/staging-auth-boundary-2026-08-28.md). No deployment or database creation.

- [x] **DONE — QV-QA-05: isolated scheduling lifecycle rehearsal** — disposable SQLite/D1-shaped fixture runs actual scheduling services with synthetic identities and all migrations. Covers availability, publication gates, booking, lifecycle, slot release, duplicate/competing requests and role/tenant boundaries. `npm run test:scheduling` passes 38/38 checks. [Evidence](evidence/scheduling-rehearsal-2026-08-28.md); [runbook](runbooks/scheduling-rehearsal.md). No live credentials, delivery, database writes or deployment.

- [x] **DONE — QV-PRO-06: provider schedule recovery states** — denied/unavailable schedules no longer show false zero counts or empty success; setup recovery is linked directly; stale patient rows and drawers clear when access is lost; appointment action errors remain distinct from read failures. Thirteen focused handler/render regressions, typecheck, targeted lint, and the Vercel build passed. [Setup and recovery evidence](evidence/provider-setup-2026-08-28.md). Local implementation only; no verification bypass or deployment.

- [x] **DONE — QV-QA-04: active-branch release-gate hardening** — authenticated API contracts and role isolation, bounded credential-safe requests, complete/fresh release evidence, and explicit migration application counts are enforced. Fixed the pre-existing rehearsal-page effect error and unused-code lint warnings. Typecheck, lint, all 1,125 tests, both application builds, and both worker typechecks passed. [Branch handoff](evidence/branch-completion-2026-08-27.md). No production permission or vendor activation changes.

- [x] **DONE — QV-UX-02: application-wide visual remediation**
  - Completed group: notification-preference governance, patient-profile governance, and provider team-access governance.
  - Completed group: health profile, facilities, complaints, accessibility settings, consents, notification preferences, privacy rights, emergency profile, account security, and health library.
  - Completed group: payment acceptance, payment go-live, payment lifecycle rehearsal, payment activation, reconciliation, disputes, receipts, finance controls, provider credentials, facility profile, organization settings, and schedule rules.
  - Completed group: document capture, record index, sharing directives, access history, data quality, patient documents, provider documents, prescription review, report review, health-wallet operations, data-quality operations, and document-operations handoff.
  - Completed group: appointments, pre-visit intake, appointment preparation, accommodations, post-visit actions, care timeline, waitlist, digital queue, virtual care, messages, referrals, and patient experience.
  - Completed group: care plans, diagnostic imaging, insurance, pharmacy, laboratory, home care, sample collection, medication reminders, immunizations, and screening history.
  - Completed group: provider care plans, diagnostic imaging, insurance, pharmacy, laboratory, encounter continuity, follow-up actions, intake review, accommodation requests, and preparation guides.
  - Completed group: ten partner onboarding/fulfilment/settlement workspaces and ten matching admin benefits, clinical-service, partner, care-plan, and appointment-journey governance workspaces.
  - Completed application-wide contract: all 334 routed workspaces now share containment, responsive navigation, mobile forms, table overflow, dialog sizing, readable dark surfaces, RTL-safe alignment, focus visibility, and reduced-motion behavior.
  - This is implementation/automated-contract completion, not final visual acceptance. Signed-in desktop/mobile, light/dark, Arabic, and assistive-technology acceptance remain separate from a passing build.

## Completed foundation

- [x] **DONE — QV-FND-01: Qivaya rebrand and domain** — Qivaya identity and `qivaya.com` production aliases are active.
- [x] **DONE — QV-FND-02: GitHub and Vercel delivery** — `healthcompanionreyati/ReyatiApp` main deploys to Vercel; GitHub quality workflow is present.
- [x] **DONE — QV-FND-03: independent authentication** — Clerk sign-in, sign-up, protected routes, and account identity are integrated.
- [x] **DONE — QV-FND-04: durable application data** — D1 schema, authorization boundaries, audit records, rate limits, and expand-only migrations are implemented.
- [x] **DONE — QV-FND-05: synthetic production baseline** — one synthetic organization, five providers, patient data, appointments, records, and safe payment states support demonstrations.
- [x] **DONE — QV-FND-06: production health and observability foundation** — health endpoint, Vercel analytics, Speed Insights, privacy-safe operational logging, and admin operational views are active.
- [x] **DONE — QV-FND-07: capability registry** — central capability ownership, dependencies, limitations, environments, roles, safety gates, and validation dates are recorded.
- [x] **DONE — QV-FND-08: light, dark, Arabic, and RTL foundations** — persistent themes, locale, logical layout behavior, focus, and reduced-motion support are implemented.

## Completed patient modules

- [x] **DONE — QV-PAT-01: patient home and navigation**
- [x] **DONE — QV-PAT-02: provider discovery, filters, profiles, and saved care**
- [x] **DONE — QV-PAT-03: appointment booking, cancellation, waitlist, preparation, accommodation, and queue journeys**
- [x] **DONE — QV-PAT-04: health wallet, record index, visit records, health profile, measurements, immunizations, and screening history**
- [x] **DONE — QV-PAT-05: documents, capture drafts, consented sharing, access history, and lifecycle states**
- [x] **DONE — QV-PAT-06: family delegation, dependent-care foundation, consent, revocation, and transition evidence**
- [x] **DONE — QV-PAT-07: notifications, preferences, secure messages, support, complaints, privacy rights, and service status**
- [x] **DONE — QV-PAT-08: pharmacy, laboratory, imaging, referrals, home care, insurance, benefits, and care plans foundations**
- [x] **DONE — QV-PAT-09: wellness, symptoms, medication reminders, post-visit actions, reviews, and experience foundations**
- [x] **DONE — QV-PAT-10: payments and receipt ledger foundation** — read-only and test-gated; no unsupported money-movement claim.

## Completed provider and partner modules

- [x] **DONE — QV-PRO-01: provider onboarding, credentials, organization membership, verification, and publication**
- [x] **DONE — QV-PRO-02: services, fees, schedule rules, coverage, availability, leave, waitlist, and queue operations**
- [x] **DONE — QV-PRO-03: patient directory, encounters, finalization, continuity, care plans, and follow-up actions**
- [x] **DONE — QV-PRO-04: provider messaging, referrals, virtual-care foundation, documents, prescriptions, and report review**
- [x] **DONE — QV-PRO-05: provider insights, experience, team access, facility profile, and organization settings**
- [x] **DONE — QV-PRT-01: partner onboarding, service fulfilment, benefits, and settlement evidence foundations**

## Completed platform and governance modules

- [x] **DONE — QV-ADM-01: platform overview, searchable navigation, access, organizations, and provider verification**
- [x] **DONE — QV-ADM-02: audit, support cases, moderation, finance oversight, communications, incidents, recovery, and observability**
- [x] **DONE — QV-ADM-03: pilot scope, cohort, enrollment, invitations, participation, learning, review, launch, command, and rehearsal**
- [x] **DONE — QV-ADM-04: retention, legal holds, deletion, security alerts, ownership, and continuity governance**
- [x] **DONE — QV-ADM-05: payment acceptance, activation, reconciliation, disputes, assurance, incidents, and lifecycle rehearsal foundations**
- [x] **DONE — QV-ADM-06: integration, interoperability, data-quality, tenant, workforce, catalogue, and policy governance foundations**
- [x] **DONE — QV-DOC-01: guarded upload sessions, protected R2 adapter, scanner dispatch/poll/recovery, quarantine, delivery grants, retention, deletion, and cleanup**
- [x] **DONE — QV-DOC-02: document activation, release, assurance, incident, change-control, preflight, and production-operations workspaces**
- [x] **DONE — QV-UX-01: shared responsive application-shell release** — patient, provider, admin, audit, operations, organizations, documents, and profile shell contracts deployed.
- [x] **DONE — QV-QA-01: production journey verification module** — six public/protected journeys, health release identity, security headers, branded-not-found detection, bounded retries, and machine-readable evidence are enforced.
- [x] **DONE — QV-QA-03: accessibility regression expansion** — automated focus order, dialog containment and return, field-error semantics, mixed direction, reflow, readable type, and reduced-motion contracts now cover shared patient, provider, and platform surfaces.
- [x] **DONE — QV-OPS-01: release evidence automation** — a fail-closed collector retains build, migration, runtime-error scan, health, release identity, security-header, and protected-route evidence without sensitive payloads.
- [x] **DONE — QV-DOCS-01: documentation reconciliation** — README and readiness reporting now describe the current Qivaya/Vercel/Clerk/D1/R2/Resend architecture and point to this tracker.

## Completed investor-demo batch

- [x] **DONE — QV-DEMO-01: validated investor-demo synchronization** — production release `dbcd2f2` was synchronized into the isolated investor application, the synthetic persona overlay and guided intelligence lab were preserved, and the private demo was deployed at [qivaya-investor-demo.amaanmalik12.chatgpt.site/demo](https://qivaya-investor-demo.amaanmalik12.chatgpt.site/demo). Production `www.qivaya.com` was not changed.

## Next unblocked implementation queue

QV-STG-11 is complete; do not repeat fixture creation, health remediation or authentication setup to resume the remaining acceptance work.

- [ ] **NEXT — QV-UX-04: remaining UI acceptance and legacy component cleanup** — extend the shared system through the remaining route/state catalogue, including loading/error/denied states and long translated content; retire remaining per-page layout literals as components are replaced. Complete zoom, physical phone/tablet, real keyboard and human screen-reader checks. The core eleven-route layout repair is done, not a claim that every state on every page is visually approved. Do not create another global polish override sheet. [UI ownership contract](ui-system.md).

- [ ] **BLOCKED — QV-DEP-04: upstream image-parser replacement** — no fixed upstream release is available. The suggested Vinext beta bundles `image-size@2.0.2` rather than removing its implementation. Keep the QV-DEP-02 mitigation and visible advisories until an actual corrected parser/framework release passes the bounded regressions and both builds.

QV-STG-01 remains open for human visual/assistive-technology acceptance and approved hosted scanning. Preserve production linkage and reuse the completed infrastructure. [Runbook and exact sequence](runbooks/isolated-staging.md).
- Next within QV-STG-01: complete mobile/keyboard/light/dark/RTL visual acceptance, then plan the separately gated document workflow. Origin-bound role transport, the 22-check HTTP matrix, private R2 round-trip and environment-aware health/release reporting now pass. Do not recreate the database, roles, OAuth grants or production pilot fixtures merely to resume.
- [ ] **NEXT — QV-STG-10: next staging credential rotation** — rotate the bucket-restricted R2 credential before **2026-09-28** if staging remains in use; replace both staging-project scopes, validate, then retire the old credential. This is a tracked deadline, not an automatically scheduled action.

External activation and final acceptance tasks below remain blocked independently. Completed configuration is not unrestricted clinical-launch approval.

## Blocked external activation work

- [ ] **BLOCKED — QV-QA-02: complete authenticated journey evidence** — the privacy-safe patient/provider/admin verifier and runbook are implemented. Prior page checks with the current account are not a complete role-isolation pass. Last observed provider schedule/patient APIs returned `403` because the account lacked organization membership and a verified provider profile. Completion requires three approved least-privilege short-lived test sessions, including a verified organization-scoped provider with no platform-admin role, followed by the 22-check verifier and signed-in interaction/visual acceptance. Do not bypass verification or publish fictional clinicians as real care.
  - **2026-08-29 isolated staging progress:** all three synthetic identities and least-privilege roles are set up; the live patient/provider scheduling cycle and **22/22 HTTP checks (3/3 roles)** pass. The initial 10/22 matrix remains historical; the supported Frontend API exchange resolves its origin-binding issue without weakening the application. Staging does not need another role grant. Production-role acceptance remains blocked on its separate approved setup; staging mobile/visual acceptance is still open in QV-STG-01.
  - **2026-08-28 setup progress:** confirmed the existing pilot organization owner's access and, after explicit approval, created one seven-day Practitioner invitation for the selected separate test identity. The UI shows pending acceptance, expiry 2026-09-04, and five existing active members unchanged. The secure link is displayed in the browser only; no token is stored in this tracker. No automatic email delivery was performed. Recipient sign-in/acceptance, provider profile setup, and role-isolation verification remain outstanding; no provider was newly verified or published.
  - **Recipient registration and acceptance confirmed:** the selected test identity signed in successfully and, after explicit approval, accepted the Practitioner invitation on 2026-08-28. The production UI confirmed “Organization invitation accepted.” Team & permissions remains organization-owner/admin-only, as expected for this role. Provider profile setup and full role-isolation evidence remain outstanding; this acceptance did not grant platform-admin access, verify a provider, or publish services.
  - **Synthetic provider application submitted:** after explicit approval, submitted reference `SYN-QV-TEST-001` for the selected Practitioner in Qivaya Pilot Medical Centre, specialty “Synthetic test only - not clinical care,” English, zero experience, gender unspecified, and a biography explicitly prohibiting real clinical use/publication. The production UI confirmed “Provider profile submitted for verification,” status `pending`, and zero services. No licence was verified, profile published, or patient booking enabled. Full authenticated journey verification remains blocked on an approved verification/test-environment arrangement; this pending application is not a completed provider acceptance pass.
  - **Restriction checks recorded:** signed-in provider schedule/patients and platform overview displayed their expected access restrictions. No full HTTP status, mutation workflow, or three-role verification pass is claimed. [Setup and recovery evidence](evidence/provider-setup-2026-08-28.md). Continue positive workflow testing only with an isolated synthetic staging environment or a legitimately verified production provider under an approved test plan.
  - **Local positive scheduling evidence complete:** QV-QA-05 now exercises the actual provider/booking services with isolated fixtures. This removes the need to activate the pending production test profile for local lifecycle checks; real hosted sessions and final browser acceptance remain outstanding.
- [ ] **BLOCKED — QV-PILOT-01: real-patient controlled pilot** — requires named clinical, privacy, security, incident, verification, and pilot-operations owners plus agreements and approval evidence.
- [ ] **BLOCKED — QV-PAY-01: live checkout, refunds, and settlement** — requires approved commercial model, Stripe mode/credentials, finance owners, and controlled acceptance evidence.
- [ ] **BLOCKED — QV-DOC-03: production malware-scanner activation** — requires approved private-processing contract, credentials, PDF assurance, security review, and named quarantine ownership.
- [ ] **BLOCKED — QV-OPS-02: external security alert delivery** — requires transport vendor, recipients, severity thresholds, and an on-call rota.
- [ ] **BLOCKED — QV-COMMS-01: SMS or WhatsApp** — provider and consent model not selected.
- [ ] **BLOCKED — QV-CLIN-01: production OCR, report interpretation, and clinical AI actions** — requires document activation, clinical ownership, evaluation data, model approval, and human-review policy.
- [ ] **BLOCKED — QV-I18N-01: human Arabic and assistive-technology acceptance** — requires native Arabic clinical/legal reviewers and representative device testing.
- [ ] **BLOCKED — QV-EXT-01: external credential, calendar, device, and record exchange activation** — authoritative partners and contracts not selected.

## Deferred product scope

- [ ] **DEFERRED — QV-FUT-01: public self-registration and multi-organization expansion** — follows controlled-pilot evaluation.
- [ ] **DEFERRED — QV-FUT-02: live video consultation media** — licensed service and clinical protocol decisions required.
- [ ] **DEFERRED — QV-FUT-03: automated care routing or diagnosis** — outside the current Qivaya safety boundary.

## Batch completion log

| Date | Batch | Result | Release |
| --- | --- | --- | --- |
| 2026-08-28 | Staging storage and gateway credentials | Approved R2 object-only token scoped to the staging bucket, expiry 2026-09-27; S3 pair and gateway secret saved in both staging Vercel scopes | Configuration only; no app deployment or production change |
| 2026-08-28 | Clerk staging connection and configuration | Approved separate native connection, two integration-managed Secret variables, 17 Config variables with eight side-effect flags disabled; reload verified all 19 names/scopes | Staging settings only; no application deployment or production change |
| 2026-08-28 | Hosted staging gateway and schema | Operator authorization, secure gateway secret, deployed staging-only binding, four hosted smoke checks, 114/114 migration ledger verification, no seeded identities/care records, 23 focused local checks | Staging Worker only; no Vercel app deployment or production change |
| 2026-08-28 | Staging D1 and private R2 creation | Approved resources created; new database ID, zero tables, empty bucket, Standard storage and disabled public access verified | Infrastructure only; not connected or deployed |
| 2026-08-28 | Staging settings and auth boundary | Project renamed, data sharing disabled, Cloudflare sign-in confirmed; exact-origin/fail-closed identity guard and production DB exclusion; 24/24 focused checks, targeted lint and Vercel build passed | Local source only; resource creation awaits confirmation |
| 2026-08-28 | Isolated staging preparation | Empty separate Vercel project, resource inventory, configuration-only preflight and runbook; 8/8 focused checks and targeted lint passed. Cloudflare sign-in and resource provisioning still required. | No deployment; production unchanged |
| 2026-08-28 | Isolated scheduling rehearsal | 18 database-backed lifecycle scenarios plus existing UI/source contracts; 38/38 checks passed | Local only; no runtime or production changes |
| 2026-08-28 | Provider test setup and schedule recovery | Approved pending synthetic profile created; UI restrictions confirmed; schedule failure/empty-state correction and 13 focused regressions validated | Local only; not deployed |
| 2026-08-25 | Core responsive layouts | Patient wallet, provider discovery/console, and audit geometry stabilized | `f9fb9a8` |
| 2026-08-25 | Admin/account UI stability | Admin, operations, organizations, account profile, dark theme, and document-family regression contracts | `420dc55` |
| 2026-08-25 | System-health title recovery | Restored the bilingual production document title after live verification | `ab1f3ad` |
| 2026-08-25 | Persistent tracker and release gate | Added the delivery source of truth, shared security headers, and six-journey fail-closed production verification | Current `main` |
| 2026-08-25 | Authenticated journey and documentation batch | Added the three-role read-only verifier, captured patient/admin evidence, verified provider fail-closed behavior, repaired wallet failure UX, and reconciled project documentation | Current `main` |
| 2026-08-25 | Accessibility, evidence, and dense-route batch | Expanded accessibility automation, added fail-closed release evidence collection, raised the shared readable type floor, repaired three responsive dark-theme governance routes, and restored the governance-setup launch step | Current `main` |
| 2026-08-26 | Ten-route patient experience batch | Added one route-scoped reflow and dark-theme contract across health profile, facilities, complaints, accessibility, consents, notification preferences, privacy rights, emergency profile, account security, and health library | Current `main` |
| 2026-08-26 | Finance and provider experience batch | Added one route-family reflow and dark-theme contract across eight payment/finance workspaces and four provider governance workspaces | Current `main` |
| 2026-08-26 | Records and document experience batch | Added one route-family reflow, dialog containment, and dark-theme contract across twelve patient, provider, and operations workspaces | Current `main` |
| 2026-08-26 | Care-journey experience batch | Added one route-family navigation, form, reflow, and dark-theme contract across twelve appointment and continuity workspaces | Current `main` |
| 2026-08-26 | Clinical-services experience batch | Added one route-family status, navigation, reflow, and dark-theme contract across ten patient clinical-service workspaces | Current `main` |
| 2026-08-26 | Provider care-delivery experience batch | Added one provider-console geometry, mobile-navigation, action-form, and dark-theme contract across ten care-delivery workspaces | Current `main` |
| 2026-08-26 | Partner and admin operations experience batch | Added one operational-console geometry, queue, form, mobile-navigation, and dark-theme contract across twenty partner and governance workspaces | Current `main` |
| 2026-08-26 | Application-wide UI completion | Added a final shared contract across all 334 patient, provider, partner, admin, authentication, and system routes; completed QV-UX-02 | Current `main` |
| 2026-08-26 | Investor demo synchronization | Mirrored verified production release `dbcd2f2` into the isolated demo, preserved synthetic personas and the guided intelligence lab, passed the production build and focused rendered suite, and deployed the private Qivaya investor-demo URL | Demo `2032fc0` |
| 2026-08-27 | Active-branch completion | Hardened both verifiers and release evidence; fixed rehearsal initial loading and lint blockers; 1,125 tests, lint/typecheck, both builds, and both worker typechecks passed. External activations remain blocked. | Local `main`; not pushed or deployed |
| 2026-08-28 | Isolated staging gateway and Clerk resource | Created separate Hobby Clerk product; implemented the bound D1 gateway, typed adapter and fail-closed runtime configuration; 40 focused checks, typechecks, lint, Worker packaging and Vercel build passed. Dashboard/CLI authorization and deployment remain blocked. | Local `main`; not pushed or deployed |
| 2026-08-28 | Staging identity verification | Confirmed Clerk development mode and public key; 23 configuration/auth/tracker checks passed. Prepared Cloudflare operator consent; no secret transfer or deployment. | Local `main`; not pushed or deployed |
| 2026-08-29 | Protected staging release and scheduling acceptance | Deployed isolated Preview, applied three synthetic roles and one zero-fee service, passed hosted booking/confirmation/cancellation/rebooking and UI role restrictions, fixed authentication handoff, and passed 71 grouped local tests. HTTP matrix remains failed on originless test tokens; mobile/document acceptance remains open. | Staging `c141a61`; production unchanged |
| 2026-08-29 | Origin-bound role acceptance, private storage and shared skip-link batch | Hosted role matrix 22/22 with all temporary sessions revoked; one private R2 synthetic object round-trip and cleanup passed; skip-link heading focus and sticky-header clearance verified via native click; 97/97 consolidated local checks and hosted build passed. Keyboard-only, full visual/mobile and document-lifecycle acceptance remain open. | Protected staging `9ec8332`, READY `dpl_8jT6vRoMoFZQ1AUbShY4YoSLCQPW`; production unchanged |
| 2026-08-29 | Navigation and care-search correction batch | Core admin search, live results count/recovery, real care-search submission, truthful catalogue states, route-aware mobile dock/auth exclusions and compact navigation/phone search layout; 55/55 grouped checks, lint and hosted build passed; desktop interactions and Arabic/dark readability spot-checked. | Protected staging `b1ff8f7`, READY `dpl_5a71wNMQ9eRPnKWYGs5ZkUspexFR`; production unchanged |
| 2026-08-29 | Document lifecycle rehearsal batch | Ten database-backed synthetic scenarios execute actual upload, scan finalization, polling, cleanup, recovery and deletion services; 45/45 grouped checks and full 373-page build passed; hosted vault remains truthfully read-only with scanner/delivery gates inactive. | Protected staging `55f801c`, READY `dpl_3v86cfKYBhdbbxAwv57hC62jMEdw`; production unchanged |
| 2026-08-29 | Responsive and accessibility acceptance batch | Closed the tablet navigation dead zone across all role shells, added explicit Enter-key skip focus, localized RTL validation, theme-toggle state, 44px targets, forced-colour focus and readable audit density; 41/41 focused checks, typecheck, lint and 373-page build passed; hosted keyboard, light/dark and Arabic RTL interactions passed. | Protected staging `d62823e`, READY `dpl_5TGVMPDgK2ZUBLnqt6VJubKepHsx`; production unchanged |
| 2026-08-29 | Staging R2 credential rotation | Replacement bucket-only credential installed in both isolated staging-project scopes; pre- and post-revocation object round trips and cleanup passed; old and non-final staging credentials retired; next expiry 2026-09-28 | Protected staging `d62823e`, READY `dpl_21ErfkhGASwZQhZWoozcc7UaKAnk`; production/GitHub unchanged |
| 2026-09-02 | Compatible dependency-security remediation | React/renderers and build-tool security updates; npm affected entries 18 to 2 with zero in omit-dev view; remaining legacy image parser tracked separately; 1,252 tests, lint, three Worker typechecks and both builds passed. | Local staging only; no push or deployment |
| 2026-09-02 | Image-parser mitigation and protected dependency release | Hash-verified local guards cover 20 parser copies; fresh install, 1,257 tests, lint and both builds passed. Hosted installation/configuration/build, SSO protection, public pages and signed-out private API denials passed. Upstream warnings remain visible; pilot-data health 503 is a separate follow-up. | Protected Preview `77a342b`, READY `dpl_9YC7BHDF6AVrfX2XTSCNczA79QQp`; production/GitHub unchanged |

## Required update sequence

1. Select the first unblocked `NEXT` item and mark it `IN PROGRESS` before editing implementation files.
2. Implement a complete batch, not a single cosmetic fragment.
3. Run one consolidated focused test gate and one production build for the batch.
4. If clean, mark the task `DONE`, select the next item, and update the completion log in the same commit.
5. For an authorized deployment batch, push once and verify the production deployment, health endpoint, and runtime errors. For branch-only work, record the local commit without claiming a deployment.
6. Leave external-intervention items `BLOCKED`; do not silently activate them.
