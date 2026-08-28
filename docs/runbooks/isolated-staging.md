# Isolated hosted staging

Purpose: complete QV-QA-02 with real Clerk patient/provider/admin sessions and synthetic application data. The existing investor-demo persona overlay does not replace authentication testing.

## Provisioning status — 2026-08-28

- [x] Empty Vercel project created in the existing Reyati App team and renamed with approval to `qivaya-staging`, ID `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`. It has no Git connection or deployments. Project identity/name confirmed through the Vercel connector after saving.
- [x] Disabled the new project's “Improve models with this project's data” setting with approval; unchecked state and disabled Save button confirmed after reloading. No source has been uploaded or Git repository connected.
- [x] Non-secret resource inventory saved in `config/staging-resources.json`; absent resources are explicitly null/not-created.
- [x] Configuration-only preflight available as `npm run verify:staging-config`. It never creates resources, reads cloud data, changes roles, or prints credentials.
- [x] Initial preparation validation: five staging-preflight tests plus three tracker checks passed (8/8); targeted lint and whitespace checks passed. That initial batch did not change application source or dependencies.
- [x] Subsequent auth-boundary validation: 24/24 focused tests, targeted lint and Vercel build including TypeScript passed. [Detailed scope and limitations](../evidence/staging-auth-boundary-2026-08-28.md).
- [x] Cloudflare dashboard sign-in confirmed for `healthcompanionreyati@gmail.com` and the recorded account. Pre-creation D1/R2 lists contained only existing production resources; the approved staging resources below have now been added. CLI authorization remains unavailable; browser login does not renew Wrangler credentials. Do not copy browser cookies.
- [x] Recorded the observed production D1 ID as an explicit preflight exclusion. An inventory/env pair pointing at that database is rejected even when the two values agree.
- [x] Created D1 `qivaya-staging`, ID `75a0aa27-1c29-4e33-a481-7e42ae953675`, and private R2 `qivaya-staging-documents` after the user confirmed “create.” D1 showed zero tables; R2 showed 0 B, Standard storage, location EEUR, public access disabled and no custom domain. [Creation evidence](../evidence/staging-resources-2026-08-28.md). No production data was read, exported or copied.
- [ ] Provision an isolated Clerk development instance and record its instance ID and test publishable key. Do not reuse production Clerk keys or users. Provisioning or access changes through browser forms need action-time confirmation.
- [ ] Store new credentials in the staging project's encrypted environment settings only. Review any inherited team/integration variables before connecting resources. Keep `.vercel/project.json` in the production checkout unchanged.
- [x] Submitted only the two approved resource-creation forms with automatic location and Standard R2 storage. No plan upgrade, public access, credential creation, migration or deployment was performed.
- [ ] Confirm a staging-only Vercel origin and record it. No `qivaya.com` DNS or alias changes. Protect the deployment for authorized testers; an obscure URL and `noindex` are not access control.
- [x] Implemented the staging authentication boundary in `lib/staging-auth.ts`, `proxy.ts` and the server identity reader. Requires exact recorded project/team/origin and development identity configuration; incomplete staging returns 503 at the proxy and no identity from the server reader. It cannot fall back to Sites authenticated headers. Production origin rules remain unchanged.
- [ ] Migrate the empty staging database, provision dedicated roles, then deploy and verify as described below. Do not activate a paid plan, add-on or trial without approval.

Production `reyati-app` (`prj_KsHN5o4Txsp9A9naf078Xk1CqHQh`) and `www.qivaya.com` are not deployment targets for this batch.

## Credential provisioning review — 2026-08-28

- Clerk: the existing Vercel integration offers a separate Authentication product on its current Hobby plan. The final confirmation form is prepared with resource name `qivaya-staging`, an empty production-domain field, and all paid add-ons unchecked. **Create has not been submitted**; action-time confirmation is pending. The existing `clerk-camel-village` product connected to production was not changed. After creation, verify that only the new development instance and test keys are connected to the staging project; the form alone does not prove that mapping.
- R2: the account-token form supports Object Read & Write with “Apply to specific buckets only.” Use only `qivaya-staging-documents`, not all buckets or bucket administration. The review form was cancelled; no token was created or transferred.
- D1: the inspected account-token policy editor offers Entire Account, domain scopes, Flagship app scopes and R2 bucket scopes, **but no individual D1 database scope**. A new D1 Edit token for this shared account would not be isolated from production D1. The form was cancelled without selecting permissions or creating a token. Do not call a differently named token “staging-only” or store an account-wide D1 token in staging under the current isolation requirement.
- Database isolation needs a decision before credential provisioning: either use a separate Cloudflare account for staging D1, or add an authenticated staging-only Worker gateway with a binding exclusively to the existing staging database. The latter preserves the created database but requires a reviewed adapter/gateway implementation and deployment. Cloudflare documents the [authenticated Worker + D1 binding pattern](https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/); this is a proposed solution, not an implemented control. Neither option has been selected or provisioned.
- No keys were revealed, copied or stored. No migration, deployment, production resource change or plan change occurred in this credential review. The environment contract below describes the original direct-D1 connection; it must be revised if the Worker gateway is selected.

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

The preflight validates inventory/env agreement and rejects the recorded production database, not resource ownership, key validity, isolation of token scopes, deployment protection, database migration state or runtime behavior. It is not automatically wired into application startup or CI; run it explicitly before provisioning data or deploying. The separate runtime authentication guard enforces only the staging auth boundary, not database/storage/vendor isolation. Do not claim either check as hosted acceptance.

## Source and deployment sequence

1. Work from the completed local source, not the older GitHub `main`. Use a separate checkout/linkage for staging, retaining the production checkout's `.vercel/project.json` and `.openai/hosting.json`. Do not push `main` just to publish staging; that triggers the production Git integration.
2. Fill the currently null origin/Clerk fields only after verifying the actual staging resources. The implemented runtime guard uses the committed inventory: a staging project's default target can still be `VERCEL_ENV=production`, but only its exact recorded staging origin is accepted. Either a staging marker or the pinned staging project ID activates the guard; missing/mismatched configuration fails closed. No wildcard, request-host trust, production allowlist relaxation, or bypass of Clerk verification. Keep Vercel system environment variables enabled and explicitly set the documented project/team IDs if unavailable. [Clerk origin-validation reference](https://clerk.com/docs/reference/nextjs/clerk-middleware).
3. Verify staging linkage and all environment keys. Run the configuration check. Read the new D1 resource identity and empty-table state before applying the repository's existing 114 migrations; retain the applied migration ledger. Never apply the production pilot seed.
4. Create three separate synthetic users in the development identity instance. Map their verified Clerk subjects through the existing identity/linking workflow in the staging database. Patient gets no organization/platform privileges; provider gets one practitioner membership and a staging-only verified profile; administrator gets only the required platform role. Never modify production `SYN-QV-TEST-001`.
5. Populate only a clearly labeled synthetic clinic/facility, provider service and availability required for scheduling. No copied patient records, real clinical claims, charges or external notifications. Record the setup provenance in staging. Do not use an administrator account as the provider.
6. Run the source build and deploy only the recorded staging project. Inspect its build, resolved aliases, resource configuration and health release identity. Do not promote it to the production project/domain.
7. Execute the existing 22-check role verifier with short-lived sessions supplied through an approved encrypted secret manager. Then run signed-in booking, confirmation, cancellation, released-slot rebooking and cross-role denial interactions, plus desktop/mobile light/dark acceptance. Record API and visual results separately.

See [authenticated journey verification](authenticated-journey-verification.md) for session handling and [the local scheduling rehearsal](scheduling-rehearsal.md) for already-passing local lifecycle coverage. Staging acceptance does not authorize real-patient launch or activate blocked vendors.
