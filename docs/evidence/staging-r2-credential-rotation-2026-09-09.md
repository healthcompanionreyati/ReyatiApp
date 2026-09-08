# Staging R2 credential rotation — 2026-09-09

Status: accepted in isolated protected staging. Production was not changed.

## Pinned boundary

| Control | Accepted value |
| --- | --- |
| Cloudflare account | `ba40f172881fb7ac13d851cb9e838810` (`healthcompanionreyati@gmail.com`) |
| Private R2 bucket | `qivaya-staging-documents`; Standard; EEUR; no public URL or custom domain |
| Vercel staging project | `reyati-app/qivaya-staging` (`prj_l9gKn23TQwn13JaezT4h7QzBh1u5`) |
| Source identity | `21ef3948ec22ae588b4d378a3aa8cb7bddf29b34` on branch `staging` with a clean worktree |
| Replacement credential | `Qivaya staging documents 2026-09-08`; Object Read & Write; specific bucket only; expires 2026-10-08 |
| Retired credential | `Qivaya staging documents 2026-08-29 final`; permanently deleted after the replacement passed |

The replacement S3 access-key pair is stored only in the Preview and Production scopes of the isolated `qivaya-staging` Vercel project. Those labels are scopes within the staging project and do not grant access to the Qivaya production application. Credential values and access-key identifiers are deliberately excluded from source control.

`QIVAYA_STAGING_STORAGE_PROBE` remains `false` in the project environment. The accepted deployments used a one-time CLI build override so ordinary builds do not perform storage mutations.

## Acceptance evidence

| Stage | Deployment | Result |
| --- | --- | --- |
| Initial dashboard rehearsal | `4TCsujm85Q61NxD4ompKJWdQrYQZ` / `qivaya-staging-41tr1kric-reyati-app.vercel.app` | R2 absent-before, conditional write, metadata, byte integrity and exact cleanup passed. The deployment itself failed closed because the dashboard redeploy did not supply the required full source SHA. No probe object remained. This attempt is not the accepted release. |
| Pre-retirement acceptance | `dpl_DF793EDWw6VFiFmYrzsbdApk2o5C` / `qivaya-staging-62ying761-reyati-app.vercel.app` | READY. Probe `staging-verification/79715377-2c11-4701-881d-02ab7f79ea8a.txt` passed absent-before, write, metadata and byte checks; cleanup was attempted and complete. |
| Post-retirement acceptance | `dpl_Dm18CKBjdpWXNQ3z9VT98EZo4cUN` / `qivaya-staging-a2jtmgdem-reyati-app.vercel.app` | READY after the old credential was deleted. Probe `staging-verification/064199c6-264e-4560-a303-c7151576579d.txt` passed absent-before, write, metadata and byte checks; cleanup was attempted and complete. |
| Canonical protected staging alias | `qivaya-staging-preview.vercel.app` | Explicitly assigned to `dpl_Dm18CKBjdpWXNQ3z9VT98EZo4cUN`; Vercel inspection resolves the alias to the same READY Preview deployment. |

Both accepted builds used the same full source SHA. The build-time configuration preflight passed, Next.js compiled successfully, TypeScript completed, and all 373 static pages were generated.

## Retirement verification

After the post-replacement pre-retirement deployment reached READY, the Cloudflare R2 token list was checked against exact names. Only `Qivaya staging documents 2026-08-29 final` was deleted. The replacement staging credential remained active and `Reyati Vercel production documents` remained present and unchanged.

The second READY deployment proves that the replacement works independently after retirement of the previous staging credential. No production alias, production bucket, production credential, D1 database, Clerk configuration, GitHub `main`, scanner flag or document side-effect gate changed in this batch.

## Rollback posture

The previous credential cannot be restored. If the replacement later fails, disable staging document operations and issue another bucket-restricted, bounded-expiry credential; do not use an account-wide token and do not reuse production storage credentials.
