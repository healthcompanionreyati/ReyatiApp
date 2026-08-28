# Isolated staging gateway and Clerk resource — 2026-08-28

Scope: QV-STG-04, following the user's explicit approval to create the separate Clerk product on Hobby without paid add-ons and implement an authenticated Worker bound only to staging D1. This records local implementation and resource creation, not hosted acceptance or launch approval.

## Clerk creation observed

- Submitted `qivaya-staging` with an empty production domain and all paid add-ons unchecked. Vercel confirmed “The authentication product qivaya-staging has been successfully created.”
- Reloaded integration inventory contained both the new `qivaya-staging` resource and unchanged `clerk-camel-village`, which remains connected to production `reyati-app` only.
- New product: `ir_BdDc2VndaxsyG1Uk`, Clerk app `app_3IYRIA2NvFv7X6IYiQpleZGWJUn`, status Available, plan Hobby, no connected project.
- Skipped the project-connection wizard instead of granting its additional project permissions or accepting default Production/Preview key mapping. No secret was shown or copied.
- “Open in Clerk” reached a sign-in page with a return URL for this app and `ins_3IYRI7bmyV7od1wyo0sf3K8Hn6C`. Development mode and matching test keys still need dashboard verification, so runtime inventory instance/key fields remain null.

## Implementation

- `workers/staging-d1/wrangler.jsonc` declares one D1 binding: `qivaya-staging`, ID `75a0aa27-1c29-4e33-a481-7e42ae953675`. No production binding, R2, cron, route alias or account API token.
- Worker authenticates server-only JSON requests, validates statement/batch shape and body limits, and executes atomic D1 batches. Ordered raw rows preserve duplicate SQL column aliases for Drizzle. Errors omit SQL, parameters and credentials; built-in invocation logging is disabled.
- Typed app adapter supplies D1 prepared statement/result semantics without a new double-cast. The existing app's placeholder D1 bridge now declares the SQL-only contract, without importing Worker DOM globals. Non-staging runtime selection is unchanged.
- Staging database state is checked before either native-binding or legacy REST fallback. Exact project/team/account/database/gateway configuration is required, and account-wide Cloudflare credentials cause refusal. Client responses must identify the expected database; redirects and client write retries are disabled, and response bytes/deadline are bounded.
- Gateway secret is a new random 32-byte value encoded in lowercase hex. No real secret has been generated or stored in this batch. Tests use an explicitly public synthetic fixture.
- Gateway origin remains null until deployment is actually observed. Incomplete staging remains blocked rather than using production.

## Validation

| Check | Result |
| --- | --- |
| Focused gateway, staging config/auth, legacy D1 adapter, Clerk navigation and tracker tests | **40/40 passed** |
| Actual local Workerd + D1 synthetic database | Prepared insert/read, boolean conversion, ordered raw values, Drizzle integration and atomic batch rollback passed |
| Unauthorized/malformed requests and configuration | Wrong/missing secret, browser Origin, bad method/path/type, excess body/statement/parameters/batch, mismatched database and production marker denied |
| Client isolation | Foreign-client statements, wrong response identity, malformed envelopes, redirects, transport failures, unsupported operations and fallback denied |
| `npm run typecheck` | Passed |
| `npm run typecheck:staging-worker` | Passed |
| Targeted ESLint on changed source and tests | Passed |
| Wrangler types and local-only Worker packaging | Passed; only the staging D1 binding and non-secret staging markers listed; 5.08 KiB bundle |
| `npm run build:vercel` | Passed, including TypeScript and 373 generated static entries |
| Read-only Wrangler authorization check | **Blocked**: expired-token response / “Not logged in” |

Focused command:

```text
node --test tests/staging-gateway.test.mjs tests/staging-configuration.test.mjs tests/staging-auth.test.mjs tests/d1-rest.test.mjs tests/clerk-auth-navigation.test.mjs tests/project-task-tracker.test.mjs
```

The initial current-date Worker setting exceeded the installed runtime's supported compatibility date. Config and generated types were pinned together to `2026-05-22` (Wrangler 4.92.0 / Workerd 1.20260515.1), then all checks passed. A Windows Workerd socket-shutdown diagnostic (`WSARecv #64`) appeared during fixture disposal; no test failed or was skipped. This is not proof of deployed runtime health. The full application regression suite and visual acceptance were not repeated for this isolated infrastructure batch.

## Remaining activation gates

1. Sign into the new Clerk app, verify development mode/test key pairing and connect keys only to the separate staging project with reviewed environment mapping.
2. Renew Cloudflare operator authorization. Create the gateway secret through an approved secret-handling path, deploy only the reviewed staging Worker and inspect its actual binding. A declared ID alone does not prove deployed binding isolation.
3. Record the observed gateway origin; put only its shared secret, matching Clerk test keys and bucket-scoped R2 object credentials into staging encrypted settings. Do not copy operator or account-wide D1 credentials into Vercel.
4. Verify empty staging database identity, apply the 114 tracked migrations, provision separate synthetic patient/provider/admin users, deploy staging with tester access protection, then collect real three-role interaction and visual evidence.

The gateway is a scoped database capability, not a SQL firewall: possession of its secret permits SQL operations on staging. Authorization remains in application services. No production data was copied, role changed, provider verified, source pushed, deployment promoted, key exposed or paid add-on activated. Production `www.qivaya.com`, production project linkage and existing authentication were left unchanged.

See the [isolated staging runbook](../runbooks/isolated-staging.md) and [task tracker](../PROJECT_TASK_TRACKER.md).

## Follow-up: Clerk dashboard verification

After the user's sign-in confirmation, the dashboard listed both apps in the Reyati App organization. Selected `qivaya-staging`, switched to **development**, and verified the instance `ins_3IYRI7bmyV7od1wyo0sf3K8Hn6C` and visible public `pk_test_` key at its API keys page. Its Frontend API URL is `https://safe-pipefish-8973.clerk.accounts.dev`; both displayed key entries were marked Never used. The public key and instance ID are now recorded in the inventory. Secret keys remained masked; no users, authentication settings, permissions, production resources or environment variables were changed.

The official Wrangler login flow is prepared for the expected Cloudflare account with User Read, Background Access, Account Read, Workers Scripts Write and D1 Write permissions. These operator permissions are account-wide and require user consent; they will not be stored in the staging app. Authorization, gateway deployment, matching Clerk secret transfer and all hosted acceptance remain pending. This follow-up only changes resource metadata and documentation, not application behavior.
