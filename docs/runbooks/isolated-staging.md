# Isolated hosted staging

Purpose: complete QV-QA-02 with real Clerk patient/provider/admin sessions and synthetic application data. The existing investor-demo persona overlay does not replace authentication testing.

## Provisioning status — 2026-08-28

- [x] Empty Vercel project created in the existing Reyati App team: `project-rpftf`, ID `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`. It has no Git connection or deployments. Requested final name: `qivaya-staging`; rename not yet submitted.
- [x] Non-secret resource inventory saved in `config/staging-resources.json`; absent resources are explicitly null/not-created.
- [x] Configuration-only preflight available as `npm run verify:staging-config`. It never creates resources, reads cloud data, changes roles, or prints credentials.
- [x] Local validation: five staging-preflight tests plus three tracker checks passed (8/8); targeted lint and whitespace checks passed. Application source and dependencies are unchanged, so the application build was not repeated.
- [ ] Cloudflare authenticated access: dashboard is signed out and Wrangler's previous login cannot refresh. The user must complete sign-in; do not copy browser cookies.
- [ ] Create a new D1 database named `qivaya-staging` and private R2 bucket `qivaya-staging-documents`. Record the newly returned database ID; never select the production database or export its contents. Do not enable public bucket access.
- [ ] Provision an isolated Clerk development instance and record its instance ID and test publishable key. Do not reuse production Clerk keys or users. Provisioning or access changes through browser forms need action-time confirmation.
- [ ] Store new credentials in the staging project's encrypted environment settings only. Review any inherited team/integration variables before connecting resources. Keep `.vercel/project.json` in the production checkout unchanged.
- [ ] Before attaching source, obtain confirmation to disable the new project's currently checked “Improve models with this project's data” setting. No code has been uploaded or Git repository connected. Do not activate a paid plan, add-on or trial during this setup without approval.
- [ ] Confirm a staging-only Vercel origin and record it. No `qivaya.com` DNS or alias changes. Protect the deployment for authorized testers; an obscure URL and `noindex` are not access control.
- [ ] Prepare source for the staging origin, migrate the empty staging database, provision dedicated roles, then deploy and verify as described below.

Production `reyati-app` (`prj_KsHN5o4Txsp9A9naf078Xk1CqHQh`) and `www.qivaya.com` are not deployment targets for this batch.

## Environment contract

Supply values through approved encrypted configuration, not chat or shell history. The inventory contains only resource IDs and the public Clerk publishable key, never secret keys.

| Keys | Staging values |
| --- | --- |
| `QIVAYA_ENVIRONMENT` | `staging` (preflight marker; not an authentication bypass) |
| `VERCEL_PROJECT_ID`, `VERCEL_ORG_ID` | Exact staging project and team IDs from the inventory |
| `REYATI_APP_URL` | Confirmed staging-only HTTPS Vercel origin |
| `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | New matching `sk_test_` / `pk_test_` pair from the isolated development instance |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID`, `CLOUDFLARE_D1_API_TOKEN` | New staging database; smallest supported token scope. Verify permissions independently in Cloudflare. |
| `CLOUDFLARE_R2_ENDPOINT`, `CLOUDFLARE_R2_BUCKET`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | Dedicated private staging bucket and bucket-scoped object credentials |
| `QIVAYA_OUTBOUND_EMAIL_DELIVERY`, `QIVAYA_COMMUNICATIONS_WEBHOOKS`, `QIVAYA_EMAIL_TEST_DELIVERY` | Explicit `false` |
| `QIVAYA_DOCUMENT_UPLOAD_CLEANUP`, `QIVAYA_DOCUMENT_SCAN_RECOVERY` | Explicit `false` |
| `QIVAYA_STRIPE_PAYMENTS`, `QIVAYA_STRIPE_REFUNDS`, `QIVAYA_STRIPE_RECONCILIATION` | Explicit `false` |
| `QIVAYA_STRIPE_MODE` | `test`; no Stripe key in this phase |

Leave `PLATFORM_BOOTSTRAP_EMAIL`, Resend keys, Stripe keys, cron secrets and scan-provider settings absent in this first scheduling/role-testing phase. Do not connect production maintenance workers, queues, webhooks or notification transports. Any later document/invitation tests need separately generated staging signing secrets and their own bounded plan.

The preflight validates inventory/env agreement, not resource ownership, key validity, isolation of token scopes, deployment protection, database migration state or runtime behavior. It is not automatically wired into application startup or CI; run it explicitly before provisioning data or deploying. Do not claim a passing configuration check as hosted acceptance.

## Source and deployment sequence

1. Work from the completed local source, not the older GitHub `main`. Use a separate checkout/linkage for staging, retaining the production checkout's `.vercel/project.json` and `.openai/hosting.json`. Do not push `main` just to publish staging; that triggers the production Git integration.
2. Resolve the existing `proxy.ts` origin rule before deployment: `VERCEL_ENV=production` currently accepts only the Qivaya production origins. A dedicated staging project's default deployment can still carry that Vercel target value. Add a narrowly scoped staging-project + exact-origin rule with regression coverage; do not add a wildcard, trust arbitrary request hosts, disable Clerk, or relax production's allowlist. This source change is **pending**, not implemented by the preflight.
3. Verify staging linkage and all environment keys. Run the configuration check. Read the new D1 resource identity and empty-table state before applying the repository's existing 114 migrations; retain the applied migration ledger. Never apply the production pilot seed.
4. Create three separate synthetic users in the development identity instance. Map their verified Clerk subjects through the existing identity/linking workflow in the staging database. Patient gets no organization/platform privileges; provider gets one practitioner membership and a staging-only verified profile; administrator gets only the required platform role. Never modify production `SYN-QV-TEST-001`.
5. Populate only a clearly labeled synthetic clinic/facility, provider service and availability required for scheduling. No copied patient records, real clinical claims, charges or external notifications. Record the setup provenance in staging. Do not use an administrator account as the provider.
6. Run the source build and deploy only the recorded staging project. Inspect its build, resolved aliases, resource configuration and health release identity. Do not promote it to the production project/domain.
7. Execute the existing 22-check role verifier with short-lived sessions supplied through an approved encrypted secret manager. Then run signed-in booking, confirmation, cancellation, released-slot rebooking and cross-role denial interactions, plus desktop/mobile light/dark acceptance. Record API and visual results separately.

See [authenticated journey verification](authenticated-journey-verification.md) for session handling and [the local scheduling rehearsal](scheduling-rehearsal.md) for already-passing local lifecycle coverage. Staging acceptance does not authorize real-patient launch or activate blocked vendors.
