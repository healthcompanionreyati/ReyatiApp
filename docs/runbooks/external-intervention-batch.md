# External intervention and acceptance batch

Status date: 2026-09-09

Environment boundary: isolated staging unless a later, independently approved production window explicitly says otherwise.

This is the single operating plan for the remaining work that code alone cannot complete. It consolidates the required human acceptance, owners, vendors, commercial decisions and protected credentials without weakening any existing fail-closed control.

## Rules for every intervention

- Record names, decisions and coded evidence references here or in the linked system. Never record passwords, session cookies, OTPs, API keys, webhook secrets, patient data or raw vendor payloads.
- Keep the production domain, production D1/R2, GitHub `main` and all external side-effect flags unchanged until their own reviewed activation window.
- Use separate preparer and reviewer identities where the existing workflow requires maker-checker separation.
- A configured integration is not accepted until its synthetic failure, retry, idempotency, privacy and rollback evidence passes.
- Stop on a target mismatch, unexpected existing data, failed cleanup, uncertain credential scope or missing owner. Do not broaden access to make a check pass.

## 1. Staging R2 credential rotation — QV-STG-10

Status: complete. The bounded replacement credential is active through 2026-10-08, the exact prior staging credential is retired, and READY deployments passed before and after retirement with exact probe cleanup. The canonical protected staging alias points to the post-retirement deployment. See [acceptance evidence](../evidence/staging-r2-credential-rotation-2026-09-09.md).

Pinned targets:

| Target | Required value |
| --- | --- |
| Cloudflare account | `ba40f172881fb7ac13d851cb9e838810` / `healthcompanionreyati@gmail.com` |
| R2 bucket | `qivaya-staging-documents` |
| Bucket posture | Private, Standard, EEUR; no public URL or custom domain |
| Vercel team/project | `team_RQGKSQ4cp7FJekIyzWgg6l5Z` / `prj_l9gKn23TQwn13JaezT4h7QzBh1u5` (`qivaya-staging`) |
| Runtime keys | `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY` |
| Existing credential deadline | Rotate before 2026-09-28 |

Controlled sequence:

1. Sign in to the Cloudflare account above and open R2 API tokens.
2. Create one credential named `Qivaya staging documents 2026-09-08` with **Object Read & Write**, **specific bucket only**, `qivaya-staging-documents`, and a bounded expiry.
3. Store the new access-key pair only in Preview and Production scopes of the isolated `qivaya-staging` Vercel project. These scope labels belong to the staging project and do not authorize the production application.
4. Redeploy the isolated Preview with the one-time `QIVAYA_STAGING_STORAGE_PROBE=true` build override. Require absent-before, conditional write, metadata, byte-integrity and exact probe-owned cleanup to pass.
5. Identify the previous credential by its exact name and key ID. Retire only that credential after step 4 passes.
6. Complete the post-retirement synthetic object probes by running the same one-time probe again. Require complete cleanup and a READY deployment, then restore the probe to false and assign the protected canonical staging alias.
7. Record key names/IDs, expiry, deployment IDs, probe results and cleanup result without any secret value.

Rollback: before old-key retirement, restore the previous Vercel pair and redeploy. After retirement, disable staging document operations and create a new bucket-restricted replacement; never restore access with an account-wide token.

## 2. Human device, Arabic and assistive-technology acceptance — QV-UX-04 / QV-I18N-01

Complete [the physical acceptance sheet](physical-device-accessibility-acceptance.md) against one unchanged protected-staging release. Required people are a native-Arabic clinical/content reviewer and an accessibility tester familiar with keyboard, NVDA and VoiceOver. Automated viewport checks are supporting evidence, not substitutes.

Acceptance is complete only when:

- every required patient, provider and admin surface has a recorded device/browser result;
- English/Arabic, LTR/RTL and light/dark states are readable with no clipped, overlapping or one-character-wide content;
- keyboard focus, skip navigation, dialogs, errors and recovery paths work without a pointer;
- NVDA and VoiceOver expose meaningful names, roles, states and validation messages;
- every observed defect is linked to a fixed release and retested, with no unresolved critical or high-severity issue.

## 3. Controlled real-patient pilot — QV-PILOT-01

Supply named primary and backup owners plus a coded approval/evidence reference. Blank roles block launch.

| Role | Primary | Backup | Approval/evidence reference |
| --- | --- | --- | --- |
| Product |  |  |  |
| Engineering/release |  |  |  |
| Security |  |  |  |
| Privacy/data protection |  |  |  |
| Clinical safety |  |  |  |
| Support |  |  |  |
| Provider operations/verification |  |  |  |
| Database/restore operations |  |  |  |
| Communications |  |  |  |
| Incident command |  |  |  |

Required decisions: pilot population and exclusions, participating providers/facilities, hours and support SLA, stop conditions, incident communications, consent/terms, data retention, clinical escalation and final go/no-go reviewers. Follow [pilot operations](pilot-operations.md) and the existing admin pilot-governance workflow.

## 4. Payments — QV-PAY-01

Required external inputs:

- approved commercial model, currency/tax treatment and merchant-of-record decision;
- owned Stripe account, test/live credential custodians and signed-webhook owner;
- two distinct finance/platform operators for refund maker-checker review;
- reconciliation owner, exception SLA and bank/settlement boundary;
- controlled test-mode acceptance and independently reviewed go/no-go evidence.

Keep `QIVAYA_STRIPE_PAYMENTS`, `QIVAYA_STRIPE_REFUNDS` and `QIVAYA_STRIPE_RECONCILIATION` false until [the Stripe activation runbook](stripe-payments-activation.md) is complete.

## 5. Medical-document scanning — QV-DOC-03

Required external inputs:

- commercial OPSWAT MetaDefender agreement permitting private medical-document processing;
- approved processing region and written retention/deletion terms;
- production API-key custodian and a separately owned polling-signing secret;
- validated PDF page-count evidence, security approval and named quarantine primary/backup;
- monitored activation window plus clean, infected, malformed, timeout, checksum and recovery-race evidence.

Keep uploads, dispatch and polling false until [scanner activation](document-scanner-activation.md) and [production acceptance](document-production-acceptance-workflow.md) are complete.

## 6. External alerting and communications — QV-OPS-02 / QV-COMMS-01

Choose and document:

| Decision | Required answer |
| --- | --- |
| Security-alert transport | Vendor/channel and contract owner |
| Verified destinations | Role aliases only; do not put personal addresses in this file |
| Severity thresholds | Which coded severities leave the in-app channel |
| Response targets | Acknowledgement and escalation time per severity |
| On-call coverage | Named primary/backup rota and handoff process |
| Patient messaging | SMS, WhatsApp or neither for the controlled pilot |
| Consent model | Opt-in source, evidence, withdrawal and quiet-hours behavior |
| Delivery handling | Retry, bounce/failure, suppression and incident ownership |

Run a synthetic drill with privacy-safe content before any external delivery flag changes. The existing in-app route remains the authoritative fallback.

## 7. Clinical AI and external exchange — QV-CLIN-01 / QV-EXT-01

Clinical AI requires an approved allowed-use statement, prohibited-use statement, model/version owner, representative evaluation dataset, acceptance thresholds, clinical reviewers, human-review workflow, incident/rollback owner and monitoring plan. Diagnosis, autonomous routing and unsupervised patient-facing interpretation remain prohibited.

External exchange requires named authoritative partners and contracts for each selected capability: health-record/FHIR exchange, payer/eligibility, pharmacy/laboratory/imaging, calendar, device/wearable and identity/credential verification. Each connection needs data minimization, consent/legal basis, sandbox credentials, conformance evidence, reconciliation, outage behavior, support and key rotation before production activation.

## Required activation order

1. QV-STG-10 credential rotation is complete.
2. Complete the human/device acceptance sheet and close all critical/high defects.
3. Name pilot owners and approve the controlled scope.
4. Select vendors/contracts and complete one integration at a time in staging.
5. Collect independent approval and rollback evidence.
6. Schedule a production window; never convert a staging pass directly into an unrestricted launch.
