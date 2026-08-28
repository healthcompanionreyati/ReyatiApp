# Staging Clerk connection and configuration — 2026-08-28

Scope: QV-STG-07, approved native Clerk connection and non-secret staging configuration. This is configuration evidence, not application deployment or hosted role acceptance.

## Approved connection

- Clerk resource `ir_BdDc2VndaxsyG1Uk`, application `app_3IYRIA2NvFv7X6IYiQpleZGWJUn`, name `qivaya-staging`, existing Hobby plan.
- Vercel project `prj_l9gKn23TQwn13JaezT4h7QzBh1u5`, name `qivaya-staging`, team `team_RQGKSQ4cp7FJekIyzWgg6l5Z`.
- The user approved the reviewed connection permissions: Read Deployments/Projects; Read & Write Deployment Checks/Project Protection Bypass/Domains.
- Selected the existing staging project, not Create Project or production `reyati-app`. Enabled Sensitive and verified the checkbox's actual checked state before submitting.
- Native resource Projects view subsequently showed one connection: `qivaya-staging`, Preview/Production. No Development mapping was added.
- Vercel's Secret filter showed exactly `CLERK_SECRET_KEY` and `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`; both link to the expected separate Clerk resource. No custom variable prefix was used.
- No secret values were revealed, copied into chat/source, or read from browser storage. No production Clerk domain was configured and no key rotation was requested.

Production/Preview are deployment-environment labels inside the isolated staging project. They do not connect this resource to the live production project. The Clerk banner says its production deployment target uses development keys; this is consistent with the intended test instance, but does not substitute for runtime key validation. Saved Secret values are not revealable in that view. The source development instance/public key are already recorded; actual stored-key validity remains pending protected runtime preflight.

## Non-secret configuration

Saved the following 17 variables as Config type, also scoped to Production/Preview within the staging project:

- `QIVAYA_ENVIRONMENT=staging`
- `VERCEL_PROJECT_ID`, `VERCEL_ORG_ID`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_D1_DATABASE_ID` matching the committed staging inventory
- `QIVAYA_STAGING_D1_URL` matching the already deployed staging gateway
- `CLOUDFLARE_R2_BUCKET=qivaya-staging-documents` and the account's R2 endpoint
- Explicit `false`: `QIVAYA_OUTBOUND_EMAIL_DELIVERY`, `QIVAYA_COMMUNICATIONS_WEBHOOKS`, `QIVAYA_EMAIL_TEST_DELIVERY`, `QIVAYA_DOCUMENT_UPLOAD_CLEANUP`, `QIVAYA_DOCUMENT_SCAN_RECOVERY`, `QIVAYA_STRIPE_PAYMENTS`, `QIVAYA_STRIPE_REFUNDS`, `QIVAYA_STRIPE_RECONCILIATION`
- `QIVAYA_STRIPE_MODE=test`

Before saving, the form's 17 key/value pairs and Config selection were inspected. After navigation/reload, all 17 Config names and both Clerk names were present, with 19 matching Production/Preview scope labels. System Environment Variables remained enabled. No existing variable was overwritten.

## Remaining boundaries

- Vercel connector reports the exact staging project/team, `live=false`, `latestDeployment=null`, no domains. No staging app was deployed.
- Gateway secret remains in the staging Worker and protected operator keyring, not Vercel. R2 credentials have not been created or transferred.
- Next explicit approval covers Object Read & Write credentials for only `qivaya-staging-documents`, plus encrypted transfer of those credentials and the existing gateway secret to the staging project's Secret settings.
- Confirm/protect the staging origin; complete configuration and live test-key checks; provision three synthetic least-privilege identities; deploy staging and run the role/lifecycle/visual acceptance batch.
- No source push, production deployment, production resource/role/data change, paid add-on, email, payment, scanner or scheduled activation occurred.

Documentation-only source change. All three task-tracker checks passed and `git diff --check` passed. No runtime source/dependency change required another application build or UI audit for this batch.

See [task tracker](../PROJECT_TASK_TRACKER.md) and [staging runbook](../runbooks/isolated-staging.md).

Follow-up: [QV-STG-08](staging-storage-credentials-2026-08-28.md) subsequently completed the approved R2 credential creation and encrypted gateway/R2 transfer. The pending-credential statements above describe the earlier Clerk batch's verification point.
