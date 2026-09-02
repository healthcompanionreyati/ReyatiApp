# Environment-aware health and release identity

`GET /api/health` is a read-only, non-cacheable diagnostic. It exposes fixed
status labels and the source commit, never user records, credentials, database
identifiers, or raw errors. It does not activate a capability or seed any data.

## Reading the response

- `operational.status` reports whether configuration and all three database /
  catalogue probes succeeded. Missing fixtures are not a query failure.
- `pilotReadiness` reports **only** the existing five-synthetic-profile and
  five-published-provider data thresholds. This is not clinical, legal, vendor,
  security or launch certification.
- `checks.pilotData` and `checks.providerCatalog` remain present for existing
  release tooling. They distinguish missing/empty, insufficient, unavailable,
  not-checked and OK states.
- `environment: staging` requires the existing exact project, team, origin and
  development Clerk bindings. Neither the request host nor `VERCEL_ENV` alone
  enables this exception. Incomplete staging configuration returns 503 without
  querying a fallback database.
- Pinned staging may return **200 / OK with `pilotReadiness.status: blocked`**
  when its minimal fixture is intentional. Real query failures, invalid
  configuration, and unidentifiable releases still return 503.
- Non-staging deployments retain the five-provider thresholds for HTTP 200.
  `verify:production` additionally rejects an explicitly non-production
  environment and contradictory readiness, even when HTTP status is 200. Old
  production health payloads remain supported; expected-SHA checks still apply.

## Source identity

Next's build configuration embeds exactly one public value:
`QIVAYA_BUILD_RELEASE`. This is a full 40-character Git SHA, not a secret.
Git-linked builds obtain it from `VERCEL_GIT_COMMIT_SHA`. CLI builds must pass
`--build-env QIVAYA_RELEASE_SHA=<verified clean HEAD>` because the runtime may
not receive Git metadata. Never save a fixed SHA as a persistent project
environment variable; it becomes stale on the next release.

Hosted builds fail on missing, malformed or conflicting source identities.
Runtime conflicts report `release: unknown` and fail HTTP health; they are not
silently resolved by choosing one value. Unhosted development without source
metadata reports `local`, not a fabricated version. Error responses retain
the same release/environment fields for diagnosis.

For each CLI release:

1. Finish the batch, run its grouped checks, and commit the exact source on
   `staging`. Recheck the worktree is clean, branch is `staging`, and
   `.vercel/project.json` pins the recorded staging project/team.
2. Resolve `git rev-parse HEAD` in the **same foreground shell** as deployment.
   Abort on command failure or anything other than a full 40-character SHA.
3. Use the dedicated staging CLI profile, `--target preview`, and the
   `--build-env QIVAYA_RELEASE_SHA=...` stamp. Do not use `--prod`, push GitHub,
   enable storage probes, or copy production fixtures for this workflow.
4. Require READY metadata for the exact staging project, expected source/ref,
   and full `/api/health.release` equality. Check the explicit environment,
   operational health, truthful pilot blockers, security headers and signed-out
   API denials using the existing scoped automation credential in memory.
5. Reassign only `qivaya-staging-preview.vercel.app` after the immutable URL
   passes. Check the alias again and verify unsigned access remains protected.

No authentication guard, database isolation rule, clinical decision gate,
document scanner, cleanup, email or payment activation changes with this fix.

Implementation references: [Next build-time env substitution](https://nextjs.org/docs/app/api-reference/config/next-config-js/env)
and [Vercel deployment build-env option](https://vercel.com/docs/cli/deploy).
