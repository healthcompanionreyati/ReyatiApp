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

Pending deployment of this exact source batch. Preflight confirmed `healthcompanionreyati-9603`, the isolated `qivaya-staging` project (`prj_l9gKn23TQwn13JaezT4h7QzBh1u5`) in team `team_RQGKSQ4cp7FJekIyzWgg6l5Z`, active SSO protection, and one existing staging automation credential. Its value was not printed or changed.

Production/main, production credentials and resources, GitHub, the legacy Sites target, document side-effect gates, and the existing synthetic role fixture remain untouched. No storage probe, scanner call, payment, message or migration is part of this release.
