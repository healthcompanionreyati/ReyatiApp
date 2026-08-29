# Staging R2 credential rotation — 2026-08-29

## Outcome

QV-STG-09 is complete. The staging application now uses the replacement credential `Qivaya staging documents 2026-08-29 final`, restricted to Object Read & Write for only `qivaya-staging-documents`. It expires on **2026-09-28**.

Both `CLOUDFLARE_R2_ACCESS_KEY_ID` and `CLOUDFLARE_R2_SECRET_ACCESS_KEY` were replaced in the Preview and Production scopes of the separate `qivaya-staging` Vercel project. “Production” here is a deployment scope inside the isolated staging project, not the Qivaya production project.

The previous credential `Qivaya staging documents 2026-08-28` was retired after the replacement passed a hosted object round trip. Two non-final credentials created during a fail-closed retry were also retired immediately. No credential value appears in source, logs, this evidence, or the task tracker.

## Verification

The first transfer attempt failed safely during `preflight_head`; cleanup reported `attempted: false`, so no object was written. Deployment `dpl_8rrrMWiXZNbxPeaTtpyGp2YgYq3M` remained in ERROR and was not assigned to the canonical alias.

The corrected replacement then passed the approved synthetic round trip before retirement of the old key:

- deployment: `dpl_4mTy1QzDEcRr8KShpjv2jUWyUAaQ`
- bucket: `qivaya-staging-documents`
- checks: absent before, conditional write, metadata, downloaded bytes
- cleanup: attempted and complete
- result: READY

After the old staging credential was deleted, a second deployment proved that the replacement alone could complete the same operation:

- deployment: `dpl_21ErfkhGASwZQhZWoozcc7UaKAnk`
- immutable URL: `https://qivaya-staging-rjkfuyfa7-reyati-app.vercel.app`
- check time: `2026-08-29T07:38:05.366Z`
- probe key: `staging-verification/2bd030af-e409-49b1-92d0-a3d299fbfbdf.txt`
- checks: `absentBefore`, `put`, `metadata`, and `bytes` all passed
- cleanup: attempted and complete
- result: READY

The protected canonical alias `https://qivaya-staging-preview.vercel.app` now resolves to that post-revocation deployment. Its deployment inspection reports READY. An unsigned health request continues to encounter the expected deployment-protection boundary.

## Boundaries preserved

- The R2 bucket remained private and no bucket policy, CORS, lifecycle rule, or public access changed.
- Only the synthetic probe object was written, verified, and deleted; no patient document or application record was touched.
- The production R2 credential and bucket were not changed.
- The production Vercel project, `www.qivaya.com`, GitHub `main`, Clerk, D1, scanner, email, payment, and document side-effect gates were not changed.
- The storage proof does not claim hosted commercial-scanner or application-upload acceptance.

## Next deadline

If isolated staging remains active, rotate this credential before **2026-09-28** using the same replace → pre-revocation probe → exact old-key retirement → post-revocation probe sequence.
