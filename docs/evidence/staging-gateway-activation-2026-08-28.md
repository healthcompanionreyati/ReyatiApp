# Hosted staging gateway activation — 2026-08-28

Scope: QV-STG-06, continuation of the approved isolated staging setup after the user authorized Wrangler. This is backend staging evidence, not application deployment, three-role acceptance, or production-launch approval.

## Authorization and credential handling

- Wrangler 4.127.1 device login completed successfully. `whoami` verified `healthcompanionreyati@gmail.com`, account `ba40f172881fb7ac13d851cb9e838810`, with user/account read, Workers Scripts write, D1 write and offline access.
- Operator authorization is encrypted at rest with an encryption key in Windows Credential Manager. The CLI migrated its previous plaintext credential configuration to encrypted storage. No OAuth credentials were copied into the application or Vercel.
- Generated a separate cryptographically random 32-byte gateway credential in memory. Stored it in Windows Credential Manager under service `qivaya-staging-operator`, entry `QIVAYA_STAGING_D1_TOKEN`; sent it to the named staging Worker over stdin. No secret value was emitted or written to source or an env file. Encrypted Vercel transfer is still pending.
- New CLI/keyring tooling is outside application dependencies. No account-wide D1 API token was created for the application.

## Deployed resource verification

| Item | Observed result |
| --- | --- |
| Worker | `qivaya-staging-d1` |
| Origin | `https://qivaya-staging-d1.healthcompanionreyati.workers.dev` |
| Version | `f60f69d7-8d1a-4457-a984-f9a1bb31b4d7` |
| Created | `2026-08-28T18:45:33.333Z` |
| Actual D1 binding, inspected with `versions view` | `DB` → `75a0aa27-1c29-4e33-a481-7e42ae953675` only |
| Handler | `fetch` only |
| Compatibility | Existing reviewed `2026-05-22`, `nodejs_compat` |
| Runtime markers | `QIVAYA_ENVIRONMENT=staging`, matching staging database ID |
| Secret name | `QIVAYA_STAGING_D1_TOKEN` |
| New-CLI packaging | Dry run passed, 5.17 KiB upload / 2.28 KiB gzip |
| Deployment | Upload and trigger deployment succeeded; 17 ms reported startup |

The returned gateway origin was recorded in the non-secret resource inventory after deployment. The Worker only consumes the inventory's database ID; recording its origin does not change that deployed binding or handler.

## Hosted smoke checks

- Unauthenticated JSON POST `/query`: **401**, `Cache-Control: no-store`.
- Browser `Origin` request: **403**.
- Authenticated prepared `SELECT 1 AS ok`: **200**, expected value and staging database identity.
- Authenticated `/raw`: **200**, ordered header/value rows `[["ok"], [1]]`.
- No redirects were followed. Verification read the gateway secret directly from its secure keyring entry, without emitting it.

These checks establish the deployed gateway's basic security/read behavior. They do not replace patient/provider/admin authorization checks in the application. This is a shared database capability, not a SQL firewall.

## Migration evidence

- Before mutation, `d1 info qivaya-staging --config workers/staging-d1/wrangler.jsonc --json` confirmed the exact staging UUID, zero tables, 12,288-byte size, WEUR placement and disabled replication.
- Verified the 114 tracked SQL files matched reviewed source. The existing migrations include an empty outbound-message table rebuild and index replacement; no production table was involved and no data seed was added.
- Applied migrations using the explicit staging config, not the root production config. Command exited **0**; final ledger showed all files applied.
- Read the remote migration ledger through the deployed gateway and compared every filename against the source: **114/114 exact matches**.
- Remote schema contains **404 tables including platform/ledger tables**. `PRAGMA foreign_key_check` returned no violations.
- Confirmed **zero users, organizations, provider profiles and appointments**. No production records were read/copied or synthetic identities provisioned during this batch.

## Remaining gates

Local metadata regression batch passed **23/23** staging configuration, staging authentication and task-tracker checks. Whitespace validation passed. Runtime source/dependencies did not change, so the full application build/suite and UI audit were not repeated. New-CLI gateway packaging and hosted smoke/schema checks are recorded above.

1. Connect the already-created Clerk development resource/test keys to the separate Vercel staging project with reviewed environment mapping.
2. Transfer the gateway credential into encrypted staging-only Vercel settings and obtain R2 object credentials restricted to `qivaya-staging-documents`.
3. Establish/protect the staging application origin, complete configuration preflight, provision three synthetic least-privilege identities and scheduling fixtures, then deploy only the staging application.
4. Run the 22-check role verifier, signed-in scheduling lifecycle and desktop/mobile light/dark acceptance.

Vercel connector still reports `qivaya-staging` has no deployment or domains. Production `www.qivaya.com`, production D1/R2/Clerk, production provider verification and GitHub `main` were not changed or pushed. No paid add-on, transport, payment, scanner, clinical-AI or scheduled job was activated.

Vercel's signed-in staging settings show no environment variables and System Environment Variables enabled. Reviewed the existing Clerk product's Connect Project form and selected only `qivaya-staging`; no connection was submitted. Its additional permissions (Read Deployments/Projects; Read & Write Deployment Checks/Project Protection Bypass/Domains) require user approval. Default Production/Preview labels refer to this separate staging project. Secret entries remained masked throughout the review.

See [staging runbook](../runbooks/isolated-staging.md) and [task tracker](../PROJECT_TASK_TRACKER.md).

Subsequent approved connection: [QV-STG-07 evidence](staging-clerk-connection-2026-08-28.md) records the now-completed native Clerk connection and 17 non-secret staging configuration variables. The no-connection/no-variable statements above describe the gateway batch's earlier verification point, not current staging configuration.
