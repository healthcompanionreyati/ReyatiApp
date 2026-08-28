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
- [x] Created the approved separate Clerk product `qivaya-staging` on Hobby without a production domain or paid add-ons. Vercel confirmed success and the resource is Available. Resource `ir_BdDc2VndaxsyG1Uk`, application `app_3IYRIA2NvFv7X6IYiQpleZGWJUn`; production `clerk-camel-village` remains unchanged.
- [x] After user sign-in, verified the `qivaya-staging` development instance `ins_3IYRI7bmyV7od1wyo0sf3K8Hn6C` and its visible `pk_test_` public key. Recorded both in the non-secret inventory. Frontend API is `safe-pipefish-8973.clerk.accounts.dev`. No secret was revealed or transferred; project connection and matching secret verification remain pending.
- [ ] Store new credentials in the staging project's encrypted environment settings only. Review any inherited team/integration variables before connecting resources. Keep `.vercel/project.json` in the production checkout unchanged.
- [x] D1/R2 creation used automatic location and Standard R2 storage. The subsequent approved Clerk creation used Hobby with no paid add-ons. No public access, credential transfer, migration or deployment was performed.
- [ ] Confirm a staging-only Vercel origin and record it. No `qivaya.com` DNS or alias changes. Protect the deployment for authorized testers; an obscure URL and `noindex` are not access control.
- [x] Implemented the staging authentication boundary in `lib/staging-auth.ts`, `proxy.ts` and the server identity reader. Requires exact recorded project/team/origin and development identity configuration; incomplete staging returns 503 at the proxy and no identity from the server reader. It cannot fall back to Sites authenticated headers. Production origin rules remain unchanged.
- [x] Implemented the approved staging-only D1 gateway and application adapter. The reviewed Worker config binds only the recorded staging database; runtime staging connection checks run before native-binding or REST fallback and reject account-wide Cloudflare credentials. Forty focused checks, both typechecks, targeted lint and local Worker packaging passed. [Gateway evidence and limits](../evidence/staging-gateway-2026-08-28.md).
- [ ] Migrate the empty staging database, provision dedicated roles, then deploy and verify as described below. Do not activate a paid plan, add-on or trial without approval.

Production `reyati-app` (`prj_KsHN5o4Txsp9A9naf078Xk1CqHQh`) and `www.qivaya.com` are not deployment targets for this batch.

## Credential provisioning review — 2026-08-28

- Clerk: the user approved creation, and the separate product is now created and Available on Hobby. The existing `clerk-camel-village` product connected to production was not changed. The connection wizard was skipped, so no production/preview environment mapping or new project permissions were granted. Dashboard sign-in, development mode and public test key are now verified; matching secret transfer and staging-only environment mapping still require completion.
- R2: the account-token form supports Object Read & Write with “Apply to specific buckets only.” Use only `qivaya-staging-documents`, not all buckets or bucket administration. The review form was cancelled; no token was created or transferred.
- D1: the inspected account-token policy editor offers Entire Account, domain scopes, Flagship app scopes and R2 bucket scopes, **but no individual D1 database scope**. A new D1 Edit token for this shared account would not be isolated from production D1. The form was cancelled without selecting permissions or creating a token. Do not call a differently named token “staging-only” or store an account-wide D1 token in staging under the current isolation requirement.
- The user selected and approved the authenticated staging-only Worker gateway. The adapter, Worker binding configuration, generated types and regression tests are now implemented locally using the [authenticated Worker + D1 binding pattern](https://developers.cloudflare.com/d1/tutorials/build-an-api-to-access-d1/). No gateway has been deployed; its origin remains null. Wrangler's read-only authorization check still returns an expired-token error and “Not logged in.” Browser login does not authorize the CLI.
- No keys were revealed, copied or stored. No migration, deployment, production resource change or paid plan change occurred. The environment contract below now uses the gateway instead of direct D1 REST credentials.

### Authorization follow-up — 2026-08-28

The user completed Clerk sign-in, allowing development-instance/public-key verification. Only the public `pk_test_` key was recorded; secret keys stayed masked. The new app also has an incomplete production instance; it was not configured or selected for staging.

Started a standard Wrangler OAuth renewal requesting `account:read`, `user:read`, `workers_scripts:write` and `d1:write`; Wrangler automatically adds `offline_access`. The consent page shows the expected `healthcompanionreyati@gmail.com` account. These are operator account-level permissions, not database-scoped credentials. The agent has not clicked Authorize. User consent and successful CLI completion are required before any deployment or migration. No OAuth URL, code or token is stored here. If the local callback expires, restart the official login flow; do not reuse stale consent links or copy browser credentials.

## Environment contract

Supply values through approved encrypted configuration, not chat or shell history. The inventory contains only resource IDs and the public Clerk publishable key, never secret keys.

| Keys | Staging values |
| --- | --- |
| `QIVAYA_ENVIRONMENT` | `staging` (preflight marker; not an authentication bypass) |
| `VERCEL_PROJECT_ID`, `VERCEL_ORG_ID` | Exact staging project and team IDs from the inventory |
| `REYATI_APP_URL` | Confirmed staging-only HTTPS Vercel origin |
| `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | New matching `sk_test_` / `pk_test_` pair from the isolated development instance |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID` | Exact non-secret account and staging database IDs from the inventory |
| `QIVAYA_STAGING_D1_URL` | Exact observed origin of `qivaya-staging-d1.<account-subdomain>.workers.dev`, matching the committed inventory; no path, alternate port or alias |
| `QIVAYA_STAGING_D1_TOKEN` | Newly generated random 32-byte secret encoded as 64 lowercase hex characters; store the same value only as the staging Worker secret and encrypted staging Vercel environment value |
| `CLOUDFLARE_R2_ENDPOINT`, `CLOUDFLARE_R2_BUCKET`, `CLOUDFLARE_R2_ACCESS_KEY_ID`, `CLOUDFLARE_R2_SECRET_ACCESS_KEY` | Dedicated private staging bucket and bucket-scoped object credentials |
| `QIVAYA_OUTBOUND_EMAIL_DELIVERY`, `QIVAYA_COMMUNICATIONS_WEBHOOKS`, `QIVAYA_EMAIL_TEST_DELIVERY` | Explicit `false` |
| `QIVAYA_DOCUMENT_UPLOAD_CLEANUP`, `QIVAYA_DOCUMENT_SCAN_RECOVERY` | Explicit `false` |
| `QIVAYA_STRIPE_PAYMENTS`, `QIVAYA_STRIPE_REFUNDS`, `QIVAYA_STRIPE_RECONCILIATION` | Explicit `false` |
| `QIVAYA_STRIPE_MODE` | `test`; no Stripe key in this phase |

Leave `PLATFORM_BOOTSTRAP_EMAIL`, Resend keys, Stripe keys, cron secrets and scan-provider settings absent in this first scheduling/role-testing phase. Do not connect production maintenance workers, queues, webhooks or notification transports. Any later document/invitation tests need separately generated staging signing secrets and their own bounded plan.

Never put `CLOUDFLARE_D1_API_TOKEN`, `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_API_KEY` in the staging application. Their presence blocks the staging database connection. Operator deployment/migration authorization belongs outside the application runtime, and must not be copied into it.

The preflight validates inventory/env agreement, forbidden credentials and disabled switches, not resource ownership, live key validity, R2 token scopes, deployment protection or migration state. Run it explicitly before provisioning data or deploying. Runtime authentication and database guards separately prevent fallback on incomplete staging configuration. A declared database ID cannot prove that a deployed binding points to that database: inspect the actual Worker bindings before enabling the application. Neither configuration checks nor local tests are hosted acceptance.

## Gateway operation and boundaries

- Source/config: `workers/staging-d1/index.ts` and `workers/staging-d1/wrangler.jsonc`. One D1 binding, no R2, scheduled triggers, account API credential or outbound fetch. Worker preview URLs are disabled.
- Authenticated server-to-server JSON POST `/query` or `/raw` only; exact bearer-token validation and timing-safe comparison, no CORS grants, browser Origin requests denied, no redirects followed by the client. Responses are non-cacheable and errors omit SQL/values/secrets.
- Supports prepared SQL, ordered raw projections and atomic D1 batches (up to 50 statements); requests capped at 256 KiB, 100 parameters and 32,768 SQL characters per statement. Application response reading is capped at 8 MiB with a 30-second fetch deadline. The client does not retry writes. Unsupported session/export/exec methods fail explicitly.
- This is a database capability boundary, **not a SQL firewall**. A holder of the gateway secret can read and mutate the staging database, including SQL accepted by D1; role and tenant authorization must still be enforced by application services. Keep the secret server-only and use synthetic data exclusively. Do not expose it to the browser or log request/response payloads.
- Built-in invocation logging is disabled; explicit failure events contain only a fixed event name. Monitor availability after deployment without recording SQL or authorization headers. Rotate the shared secret if exposed.
- Compatibility date is pinned to `2026-05-22`, the latest supported by the installed Wrangler 4.92.0 local runtime. The initial current-date setting could not start that runtime; both config and generated types were aligned before the passing tests. Upgrade tooling and revalidate together before advancing the date.
- No migrations run through the app adapter. After renewed operator authorization and verification of the exact empty staging resource, use the staging Worker config's migration directory (`../../drizzle`) for the existing tracked migrations. Never run an unqualified command against the production config.

## Source and deployment sequence

1. Work from the completed local source, not the older GitHub `main`. Use a separate checkout/linkage for staging, retaining the production checkout's `.vercel/project.json` and `.openai/hosting.json`. Do not push `main` just to publish staging; that triggers the production Git integration.
2. Fill the currently null origin/Clerk fields only after verifying the actual staging resources. The implemented runtime guard uses the committed inventory: a staging project's default target can still be `VERCEL_ENV=production`, but only its exact recorded staging origin is accepted. Either a staging marker or the pinned staging project ID activates the guard; missing/mismatched configuration fails closed. No wildcard, request-host trust, production allowlist relaxation, or bypass of Clerk verification. Keep Vercel system environment variables enabled and explicitly set the documented project/team IDs if unavailable. [Clerk origin-validation reference](https://clerk.com/docs/reference/nextjs/clerk-middleware).
3. Renew operator Cloudflare authorization; deploy only the reviewed `qivaya-staging-d1` Worker with its staging binding and freshly generated secret. Inspect the actual deployed binding and record the returned origin; test unauthenticated denial and an authenticated harmless query. Keep operator credentials out of Vercel. Confirm the new Clerk instance/test keys and staging R2 bucket-scoped credentials in encrypted settings, then verify staging linkage and run the configuration check. Read the new D1 resource identity and empty-table state before applying the repository's existing 114 migrations using the explicit staging config; retain the applied migration ledger. Never apply the production pilot seed.
4. Create three separate synthetic users in the development identity instance. Map their verified Clerk subjects through the existing identity/linking workflow in the staging database. Patient gets no organization/platform privileges; provider gets one practitioner membership and a staging-only verified profile; administrator gets only the required platform role. Never modify production `SYN-QV-TEST-001`.
5. Populate only a clearly labeled synthetic clinic/facility, provider service and availability required for scheduling. No copied patient records, real clinical claims, charges or external notifications. Record the setup provenance in staging. Do not use an administrator account as the provider.
6. Run the source build and deploy only the recorded staging project. Inspect its build, resolved aliases, resource configuration and health release identity. Do not promote it to the production project/domain.
7. Execute the existing 22-check role verifier with short-lived sessions supplied through an approved encrypted secret manager. Then run signed-in booking, confirmation, cancellation, released-slot rebooking and cross-role denial interactions, plus desktop/mobile light/dark acceptance. Record API and visual results separately.

See [authenticated journey verification](authenticated-journey-verification.md) for session handling and [the local scheduling rehearsal](scheduling-rehearsal.md) for already-passing local lifecycle coverage. Staging acceptance does not authorize real-patient launch or activate blocked vendors.
