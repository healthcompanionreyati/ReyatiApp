# ADR-033 — External activation decision baseline

- Status: Accepted product and technical baseline; third-party contracts and named-human acceptance remain pending
- Decision date: 2026-09-11
- Applies to: controlled staging, investor demonstrations, and the future bounded pilot

## Context

Qivaya has working fail-closed foundations for identity, email, storage, document scanning, payments, alerting, bilingual presentation, clinical-assistance boundaries, and partner exchange. The remaining uncertainty was not primarily code: it was a set of vendor, commercial, consent, ownership, and activation decisions.

As of 2026-09-11, **Qivaya is the product and working brand, not a registered legal entity**. No commercial registration or business bank account is yet available. Company formation, merchant onboarding and production vendor contracts are intentionally sequenced after the application is completed and passes synthetic production-readiness testing.

This record resolves those product and technical choices without claiming that a contract has been signed, an account has been approved, a human reviewer has accepted a release, or a production feature has been switched on. No secret, personal address, patient record, or provider credential belongs in this record.

## Decisions

### 1. Release and pilot posture

- Qivaya remains **synthetic-demo and controlled-technical-evaluation only** until the real-patient pilot gate is independently approved.
- The proposed first real-patient pilot is one Qatar facility, a small explicitly consented adult cohort, and a small set of legitimately licensed and verified providers.
- The pilot includes account access, provider discovery, booking, appointment management, privacy-safe transactional updates, finalized visit-record access, support, and audited administration.
- It excludes emergency care, minors/dependants, remote diagnosis, automated care routing, medication decisions, clinical AI, live document ingestion until scanner acceptance, marketplace settlement, and every unapproved external record or device connection.
- Any authorization bypass, incorrect account ownership, clinical-safety event, confirmed data exposure, failed rollback, or unresolved critical/high defect stops enrollment and new activity.
- Named primary and backup owners, agreements, consent/terms, support hours, incident communications, exclusions, and go/no-go reviewers remain mandatory before a real person is enrolled.

### 2. Commercial and payment model

- Qivaya's initial commercial model is **B2B software and implementation services for provider organizations**. Patient care charges remain the participating facility/provider's commercial responsibility.
- Qivaya will not hold patient funds, calculate provider payables, split settlements, or act as a marketplace merchant of record in the first pilot.
- Stripe remains a test/reference adapter only. It must not be activated for a Qatar-based Qivaya entity because Qatar is not on Stripe's current supported-business-country list.
- **Tap Payments is the selected Qatar production candidate**, subject to merchant onboarding and contract approval. The target design is Tap-hosted checkout with QAR, NAPS/QPay and supported cards, 3DS, signed server notifications, idempotent charge handling, full refunds with maker-checker review, and read-only reconciliation.
- No live payment flag changes until a Tap adapter and webhook verifier pass the existing synthetic, test-mode, refund, reconciliation, incident, and rollback evidence gates. Existing Stripe code and evidence remain isolated and fail closed during migration.
- Tax treatment, healthcare-payment permissibility, facility agreements, pricing, and invoicing require finance/legal approval; this ADR is not tax or legal advice.
- Tap merchant onboarding cannot start until the intended legal entity, commercial registration and business bank account exist. Until then, payment work is limited to vendor-neutral code, synthetic fixtures and sandbox-compatible acceptance contracts; no application screen may imply that live payment is available.

Primary sources: [Stripe global availability](https://stripe.com/global), [Tap Qatar licensing](https://www.tap.company/en-qa/regulatory-licenses), [Tap NAPS/QPay integration](https://developers.tap.company/docs/qpay), and [Tap refund lifecycle](https://developers.tap.company/reference/refunds).

### 3. Medical-document scanning

- The selected scanner remains **OPSWAT MetaDefender Cloud Commercial/Enterprise** through the existing regional, server-to-server adapter.
- Production use requires private scanning and private processing, sample sharing disabled, the approved EU Central endpoint, UUID-only filenames, aggregate verdict storage, checksum verification, and fail-closed quarantine.
- The contract and DPA must explicitly permit the intended medical-document workload and cross-border processing. If they do not, activation is rejected and the replacement must provide an approved in-region or customer-controlled deployment.
- Uploads remain disabled until the commercial agreement, production credential, PDF page-count assurance, security review, clean/infected/failure rehearsals, and named quarantine primary/backup are complete.
- OPSWAT commercial onboarding is postponed until after application completion and synthetic production-readiness testing. Scanner development and rehearsal remain synthetic and fail closed in the meantime.

Primary sources: [OPSWAT confidentiality](https://www.opswat.com/docs/mdcloud/compliance/confidentiality), [OPSWAT privacy terms](https://www.opswat.com/legal/privacy-policy), and [OPSWAT customer DPA](https://www.opswat.com/legal/data-processing).

### 4. Operational alerting

- The existing durable in-app alert and incident ledgers remain authoritative.
- **Resend transactional email is the selected first external alert transport**. It is already integrated and supports signed delivery events. Pager/SMS transports are not part of the first controlled pilot.
- External destinations use role aliases only: `security@qivaya.com`, `incident@qivaya.com`, and `support@qivaya.com`. They may route to the existing managed mailbox, but must not be replaced in code by a personal address.
- Critical alerts: in-app plus email, 15-minute acknowledgement, immediate escalation to backup when missed.
- High alerts: in-app plus email, 60-minute acknowledgement, 4-hour containment target.
- Medium/low alerts: in-app; daily operational review, with email only when a route owner explicitly approves it.
- External delivery remains disabled until aliases are verified, a primary and backup rota is named, delivery/bounce/retry behavior passes a synthetic drill, and the communication owner approves the change window.

Primary sources: [Resend webhook creation](https://resend.com/docs/api-reference/webhooks/create-webhook), [Resend delivery events](https://resend.com/docs/webhooks/event-types), and [Resend domain authentication](https://resend.com/docs/dashboard/domains/introduction).

### 5. Patient communications and consent

- The controlled pilot uses **in-app notifications plus opt-in transactional email only**.
- SMS, WhatsApp, marketing messages, and promotional broadcasts are excluded. Their absence is a deliberate pilot decision, not an unfinished activation dependency.
- Email requires an independently verified primary contact, the account email master switch, and the relevant category opt-in. Withdrawal takes effect for new queued messages; essential account-security and service-recovery notices remain in-app.
- Non-urgent email follows Qatar quiet hours of 21:00–08:00. The in-app record remains available when email is delayed, suppressed, bounced, or disabled.

### 6. Clinical AI and OCR

- Production clinical AI, patient-facing report interpretation, diagnosis, autonomous routing, and medication actions are **out of scope for the controlled pilot**.
- User-uploaded OCR is also excluded until the document scanner is accepted.
- A later evaluation may use synthetic or properly approved de-identified material for draft extraction only. Any extracted field must be source-linked and reviewed by an authorized clinician before it can become a clinical record or patient-visible instruction.
- A model/provider will be selected only after an allowed-use policy, representative evaluation set, acceptance thresholds, named clinical reviewers, rollback ownership, and monitoring plan exist.

### 7. External exchange

- No production calendar, wearable/device, payer, pharmacy, laboratory, imaging, identity-credential, or health-record exchange is required for the first controlled pilot.
- Qivaya's audited internal record remains authoritative during the pilot; providers enter schedules and finalized information through protected workspaces.
- The first future exchange candidate is a read-only, sandboxed **HL7 FHIR R4** connection with explicit resource allowlists, consent, provenance, reconciliation, outage behavior, and key rotation. Every other integration is separately approved after pilot learning.

### 8. Arabic and accessibility acceptance

- The acceptance target is **WCAG 2.2 Level AA**, English and Arabic, LTR and RTL, light and dark themes.
- Automated checks remain supporting evidence. Release acceptance requires a native-Arabic clinical/content reviewer and an independent accessibility tester covering physical phones/tablets, desktop keyboard, Windows/NVDA, and Apple/VoiceOver against one unchanged staging deployment.
- No unresolved critical or high defect may enter the real-patient pilot.

Primary source: [W3C WCAG 2.2 overview](https://www.w3.org/WAI/standards-guidelines/wcag/).

### 9. Upstream image parser

- Keep the existing bounded mitigation and visible advisory.
- Do not replace the framework or remove safeguards merely to silence the advisory. Re-evaluate only when a corrected upstream parser/framework release passes the bounded regressions and both builds.

## Consequences

- QV-COMMS-01 is resolved for the controlled pilot: neither SMS nor WhatsApp will be activated.
- QV-CLIN-01 and QV-EXT-01 move from launch blockers to explicitly deferred post-pilot scope.
- QV-PAY-01 becomes a Tap onboarding and adapter programme; live Stripe activation for the Qatar entity is rejected.
- QV-PILOT-01, QV-DOC-03, QV-OPS-02 and QV-I18N-01 remain blocked only on named people, contracts, credentials, or human acceptance evidence.
- Every external side-effect gate remains fail closed until its runbook and independent acceptance requirements pass.
- The next delivery phase is application completion and synthetic testing. It does not require company registration, a business bank account, Tap onboarding, OPSWAT onboarding or real-patient data.
