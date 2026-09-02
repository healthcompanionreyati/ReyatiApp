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

- Deployment **READY**: `dpl_2vHKenuGEDtirmMRsVQCmNvDfPys`.
- Exact source: `8aa54103d246dabfa461c8c1bcf38b621408660f`, branch `staging`,
  verified independently in Vercel deployment metadata and `/api/health`.
- Target **Preview** (`target: null`); framework `nextjs`; build-to-ready
  **177.375 seconds**. Exact staging project/team and SSO protection were
  confirmed before deployment. The committed worktree was clean at upload.
- Immutable release: [qivaya-staging-75jm6mzcm-reyati-app.vercel.app](https://qivaya-staging-75jm6mzcm-reyati-app.vercel.app).
- Canonical alias: [qivaya-staging-preview.vercel.app](https://qivaya-staging-preview.vercel.app),
  assigned only after the immutable deployment passed.
- Hosted configuration guard passed with no issues; the image-parser gate
  verified all 20 files; TypeScript and all 373 generated pages passed.
- Both URLs passed all seven read-only checks: home, providers, sign-in and
  health **200**; signed-out identity, provider setup and admin overview **401**.
- Both URLs still redirect unsigned access to Vercel SSO. The existing scoped
  automation credential was used only in memory; none was created or modified.
- Health reports `environment: staging`, operational/application/database/
  configuration/release **OK**, and the full expected SHA. `no-store`, `nosniff`
  and frame-denial headers passed.
- Pilot readiness remains **blocked**, scope `data-and-catalogue-only`, with
  `pilot_data_missing` and `provider_catalog_insufficient`. It is explicitly
  not required for staging operational HTTP health; production requirements
  and the independent launch gates remain unchanged.

The first smoke expectation reused the old endpoint's `empty` catalogue label.
The new response correctly identifies a nonempty but insufficient catalogue.
After inspecting the fixed, whitelisted status fields, the expectation was
corrected to the observed `insufficient` label; the complete check passed before
alias assignment and again afterwards. No fixture or threshold was changed to
obtain that result.

No production deployment, GitHub push, schema migration, fixture mutation,
credential change, storage probe, scanner call, email or payment is included.
The UI and prior signed-in role acceptance are not re-certified by these API
checks. [Contract and release procedure](../runbooks/health-and-release-reporting.md).
