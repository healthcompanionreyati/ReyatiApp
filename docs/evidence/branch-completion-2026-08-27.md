# Active-branch completion — 2026-08-27

Scope: local `main`, starting from `3fb497d`. This batch is not a production deployment or a clinical-launch approval.

## Completed

- Authenticated checks now validate the expected patient/provider/admin JSON envelopes, active patient identity, verified provider organization context, and private API caching. Empty records are allowed; empty/error envelopes cannot masquerade as success.
- All 22 role checks must pass, including three expected denials. An administrator session cannot substitute for least-privilege patient/provider evidence.
- Verification rejects unsafe origins, follows no authenticated redirects, bounds response bodies, and excludes payloads, cookies, and raw exception details from results. Public checks only follow bounded same-origin redirects.
- Release collection now requires complete, fresh public/authenticated evidence, an expected SHA match, build attestation, a clean runtime scan count, and a reported applied-migration count matching the repository. Imported authenticated payloads are summarized, not copied into artifacts.
- Rehearsal initial loading uses asynchronous response handlers and aborts on unmount. Removed unused code and kept generated vendor declarations outside lint scope without disabling application rules.
- Runbooks explain dedicated role accounts, operator attestations, GET-side identity/audit effects, and the difference between HTTP contracts and full interaction/visual acceptance.

## Consolidated local verification

| Check | Result |
| --- | --- |
| `npm run verify` | Pass: typecheck, lint, compatibility build, and 1,125 tests; zero test failures/skips |
| `npm run build:vercel` | Pass: optimized Next.js build, TypeScript, page generation, and optimization |
| `npm run typecheck:communications-worker` | Pass |
| `npm run typecheck:document-maintenance-worker` | Pass |
| Repository inventory | 334 page files, 339 route handlers, 155 test files, 114 SQL migration files |

The first gate exposed one pre-existing effect lint error and unused-code warnings; they were corrected before the successful full gate. The compatibility build emitted non-failing experimental/plugin-timing notices. Tests include controlled local HTTP fixtures; they do not prove production role setup or vendor activation.

## Not completed by this branch batch

- Live authenticated three-role evidence and signed-in interaction/visual acceptance: approved test sessions and provider organization/profile setup remain prerequisites. No permissions were granted.
- Live payments, malware scanning, clinical AI/OCR, external alerts, messaging channels, and record/device/calendar integrations: vendor configuration and accountable approval remain blocked in the tracker.
- Real-patient pilot, native-Arabic/assistive-technology acceptance, and clinical sign-off remain outstanding. Live video and other deferred scope are unchanged.
- Production migration ledger and runtime logs were not re-inspected. No database, storage, account, vendor, GitHub, Vercel, or Sites deployment was modified.

The existing user-owned `.agents/`, `.codex-package/`, `.codex_tmp/`, and `skills-lock.json` files were left untouched and excluded from the commit. The separate investor-demo checkout was not changed.

See [the task tracker](../PROJECT_TASK_TRACKER.md) for done/blocked/deferred status and [release evidence instructions](../runbooks/release-evidence.md) for the later deployment gate.
