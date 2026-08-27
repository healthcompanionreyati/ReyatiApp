# Production release evidence

Every production release must retain one machine-readable evidence record after the Vercel deployment is ready. The collector fails closed unless all of these inputs are present and healthy:

- the exact expected release SHA;
- a successful production build;
- at least one SQL migration in the repository and a matching explicitly reported applied-migration count;
- an explicit privacy-safe runtime-error scan count;
- the complete, fresh six-route production-readiness result, including health, security headers, brand identity, and the protected-route boundary;
- complete schema-v2 authenticated evidence for all three roles and 22 checks, from the same origin and no more than one hour old.

Run after deployment and the runtime-log scan:

```powershell
$env:QIVAYA_EXPECTED_RELEASE = "<git-sha>"
$env:QIVAYA_BUILD_VERIFIED = "true"
$env:QIVAYA_RUNTIME_ERROR_COUNT = "0"
$env:QIVAYA_APPLIED_MIGRATION_COUNT = "<verified-applied-count>"
$env:QIVAYA_AUTHENTICATED_EVIDENCE_FILE = "docs/evidence/releases/<git-sha>-authenticated.json"
$env:QIVAYA_EVIDENCE_FILE = "docs/evidence/releases/<git-sha>.json"
npm run verify:authenticated
npm run evidence:release
```

Supply the three approved short-lived role sessions as described in [authenticated journey verification](authenticated-journey-verification.md), not in the commands above. Use a new artifact filename for each run. The collector exits non-zero if evidence is missing, partial, stale, or failed; a `passed` flag alone is insufficient. Artifacts contain no session tokens, response bodies, patient data, or log payloads. Arbitrary fields from the authenticated input file are not retained.

The runtime error count must come from the bounded Vercel runtime-log scan for the same release; do not infer zero from a healthy HTTP response. The applied-migration count must come from the target database's migration ledger, not a count of local files. Count equality does not prove migration identity, checksums, expand-only safety, or backup readiness: review those separately before deploying. Build verification and the migration/runtime counts are operator attestations, not independently fetched by this collector.

The expected release must be a Git SHA (7–40 hexadecimal characters); the actual health SHA must match it or begin with the expected abbreviated SHA. Run both suites against the same stable deployment with no release change between runs. Authenticated evidence is origin/time-bound, not cryptographically release-bound. Timestamps over one minute in the future are rejected.

Schema v2 deliberately reports `visualAcceptanceVerified: false`. Technical release evidence is not clinical approval, native-Arabic acceptance, visual UX approval, or permission to activate blocked vendors. Keep those items separate on the project tracker.
