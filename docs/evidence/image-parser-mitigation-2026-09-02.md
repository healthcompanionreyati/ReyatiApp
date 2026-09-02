# Image-parser mitigation and staging release — 2026-09-02

## Source batch — QV-DEP-02

Implemented a reproducible local patch for the three non-progress loops described in CVE-2025-71330 and CVE-2025-71329, retaining the existing framework versions. The proposed Vinext beta embeds the same vulnerable parser and was therefore not accepted as a security resolution. [Rationale, upstream references and maintenance procedure](../runbooks/image-parser-security.md).

- All 20 ESM/CommonJS bundled parser copies are hash-verified before patching; changed versions/content, partial coverage and unexpected Vinext resolution fail closed.
- Installation applies the patch; Vinext development/build/start and Vercel build verify it. No dependency or advisory metadata is falsified.
- ICNS entry advancement and bounds, ISO BMFF box sizes/EOF handling, JXL partial-stream headers and HEIF spatial extents are checked.
- Regression workers have a three-second hard timeout and bounded heap. Public/direct/file APIs in both module formats cover malformed sizes, zero-size cases, every truncated synthetic-image prefix and valid dimensions.
- All **18 public brand image assets** retain readable dimensions.

## Consolidated local acceptance

- Fresh `npm ci --no-audit --no-fund` succeeded and patched all 20 files through `postinstall`.
- Full lint passed.
- Full regression suite: **1,257 tests passed** (the previous 1,252 plus five parser-security tests); no failures.
- Vercel/Next.js build passed, including TypeScript and **373 generated pages**.
- Vinext/Cloudflare build passed and retained `dist/server/index.js`.
- `git diff --check` passed.
- npm audit still reports **two high affected-package entries** because the upstream release is unpatched. These remain visible; the local mitigation is not an upstream release or a full security certification. QV-DEP-04 tracks eventual replacement.

## Hosted release — QV-DEP-03

Preflight confirmed `healthcompanionreyati-9603`, the isolated `qivaya-staging` project (`prj_l9gKn23TQwn13JaezT4h7QzBh1u5`) in team `team_RQGKSQ4cp7FJekIyzWgg6l5Z`, active SSO protection, and one existing staging automation credential. Its value was not printed or changed.

- Deployment **READY**: `dpl_9YC7BHDF6AVrfX2XTSCNczA79QQp`.
- Exact source: `77a342bdbc3a7baf6a4a71ec531b4d4e6f32dab8`, branch `staging`, verified through Vercel deployment metadata.
- Target: **Preview** (`target: null`), framework `nextjs`; reported build-to-ready duration **179 seconds**.
- Immutable deployment: [qivaya-staging-46dyk1uup-reyati-app.vercel.app](https://qivaya-staging-46dyk1uup-reyati-app.vercel.app).
- Existing protected alias assigned: [qivaya-staging-preview.vercel.app](https://qivaya-staging-preview.vercel.app).
- Hosted install applied all 20 patches; prebuild independently verified all 20. The staging configuration guard passed with no issues, and all 373 pages generated.
- Immutable-URL smoke checks passed: unsigned access redirects to Vercel SSO; `/`, `/providers`, `/sign-in` return 200 through the existing automation credential; signed-out `/api/me`, `/api/provider/setup`, `/api/admin/overview` return 401.
- The same seven read-only checks and unsigned SSO boundary passed again on the canonical staging alias after assignment. No temporary application session or new bypass credential was created.
- `/api/health` confirms **application and database OK**, but returns the previously documented 503 due to missing production-pilot catalogue thresholds in minimal staging. This is not a full readiness pass; no synthetic production fixtures were inserted to change it. Environment-aware health/release reporting is the next implementation task.

No browser or signed-in role journey was repeated for this dependency-only release. Prior role acceptance remains historical evidence, not a claim of a fresh 22-check run. The full npm audit remains nonzero, as documented above.

Production/main, production credentials and resources, GitHub, the legacy Sites target, document side-effect gates, and the existing synthetic role fixture remain untouched. No storage probe, scanner call, payment, message or migration is part of this release.
