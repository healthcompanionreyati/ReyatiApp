# Staging storage and gateway credentials — 2026-08-28

Scope: QV-STG-08. The user explicitly approved creating R2 credentials restricted to `qivaya-staging-documents` and storing those plus the existing staging gateway secret in Vercel `qivaya-staging`. This is credential/configuration work, not application deployment or hosted acceptance.

## R2 creation

- Account: `ba40f172881fb7ac13d851cb9e838810`, signed-in account shown as `Healthcompanionreyati@gmail.com's Account`.
- Credential name: `Qivaya staging documents 2026-08-28`.
- Permission: **Object Read & Write**. The form's actual selected radio values were `object-write` and `some`, not an admin permission or all-bucket scope.
- Exactly one bucket selected: **qivaya-staging-documents**.
- Lifetime: **30 days**. Cloudflare creation confirmation reported active **Aug 28, 2026 – Sep 27, 2026**.
- No IP filter was added; the deployment has no approved fixed egress-IP configuration. Bucket scope remains enforced.
- The creation confirmation reported success and reiterated object access for the selected bucket. The S3 endpoint matches the recorded account endpoint.
- After closing the one-time display, the token inventory showed this credential applied only to `qivaya-staging-documents`, Object Read & Write, **Active until Sep 27, 2026**. The existing production credential remained unchanged.
- Only the S3 access key ID and secret were captured for transfer. The separately displayed Cloudflare API-token value was not copied or stored.
- No production token, bucket configuration, public access, CORS, object or lifecycle rule was changed.

## Secure transfer

- Destination project verified with the Vercel connector: `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`, name `qivaya-staging`, team `team_RQGKSQ4cp7FJekIyzWgg6l5Z`.
- Created server-only **Secret** values for `QIVAYA_STAGING_D1_TOKEN`, `CLOUDFLARE_R2_ACCESS_KEY_ID` and `CLOUDFLARE_R2_SECRET_ACCESS_KEY`.
- Scoped all three to Production/Preview **inside the separate staging project**, not live `reyati-app`. Vercel displays separate Production/Preview entries for each newly saved key.
- Added notes identifying the staging-only scope and the R2 expiry date. No existing variable was overwritten.
- Checked the actual Secret selection, three field names and in-memory equality of the form values before saving; no values were emitted.
- The existing gateway credential was read only from its known Windows Credential Manager entry. Direct helper access was denied, so an explicitly approved elevated read encrypted that single value with a temporary RSA-OAEP/SHA-256 public key. Decryption occurred only in memory for the approved form transfer. No plaintext file, shell argument, chat output or clipboard was used.
- The one-time Cloudflare credential display was closed after saving. Temporary S3/gateway/transfer references were cleared. The original gateway operator-keyring entry remains for maintenance; no new local plaintext credential file was created.

## Verification boundary and remaining work

- After reloading the Vercel settings page, its Secret view still showed the three new names in both required scopes (six entries), alongside the two protected native Clerk keys. It does not reveal saved values.
- Connector still reports staging `live=false`, no deployment and no domains. Production was not deployed or pushed.
- Runtime S3 calls, application-side gateway connectivity and actual stored Clerk test-key validation remain part of the staging deployment preflight. Configuration metadata is not a runtime pass.
- Next: establish/protect the exact staging origin, complete preflight, provision synthetic least-privilege test identities, deploy staging, then run role/lifecycle and signed-in visual acceptance.
- Rotate the R2 credential before **2026-09-27** if staging remains active. QV-STG-09 records this deadline; no scheduled automation was created.

The task-tracker contract now permits a closed batch with a clearly identified NEXT queue, instead of requiring every closed batch to claim no unblocked work remains. All **8/8** focused task-tracker/staging-configuration tests and whitespace validation passed. Runtime implementation/dependencies are unchanged, so no full application rebuild or repeated visual audit was run.

See [task tracker](../PROJECT_TASK_TRACKER.md) and [staging runbook](../runbooks/isolated-staging.md).
