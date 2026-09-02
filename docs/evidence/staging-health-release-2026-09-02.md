# Staging health and release reporting — 2026-09-02

## QV-STG-11 implementation

- Separate operational query health from pilot-data/catalogue thresholds.
- Permit a healthy minimal staging dataset only through the existing exact
  project/team/origin/development-identity guard. Mismatched configuration
  fails closed before a database connection is requested.
- Preserve the existing five-profile/five-published-provider production
  thresholds, and distinguish insufficient, absent and failed-query states.
- Preserve explicit blocked pilot readiness even when staging HTTP health is
  200. Scope is data/catalogue only, not launch approval.
- Bind CLI builds to a full source SHA; reject missing hosted-build metadata,
  malformed/short SHAs and conflicting runtime/build identities. Retain release
  metadata on failures and do not expose raw errors or configuration values.
- Keep the production verifier compatible with historical production payloads,
  but reject explicitly non-production or contradictory new readiness fields.

## Consolidated local acceptance

- **37/37** grouped health, production-verifier, auth-boundary and tracker checks
  passed, including 13 new route/build/contract regressions.
- Full `npm test`: **1,270/1,270 tests passed**, zero failed/skipped.
- Full lint passed.
- Next.js/Vercel build passed, including TypeScript and all 373 generated pages.
- Legacy Vinext/Cloudflare build passed. Existing build-tool warnings remain
  unrelated to this change; the 20-file image-parser mitigation gate still passes.
- `git diff --check` passed.

## Hosted acceptance

Pending the source commit and protected Preview deployment. Do not treat this
local evidence as deployed until exact Vercel metadata, full health SHA equality,
staging operational health, truthful pilot blockers and signed-out boundaries
have passed on both the immutable deployment and canonical staging alias.

No production deployment, GitHub push, schema migration, fixture mutation,
credential change, storage probe, scanner call, email or payment is included.
The UI and prior signed-in role acceptance are not re-certified by these API
checks. [Contract and release procedure](../runbooks/health-and-release-reporting.md).
