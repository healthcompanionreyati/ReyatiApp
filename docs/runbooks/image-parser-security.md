# Image parser security maintenance

## Why this is a patch, not a framework upgrade

`image-size@2.0.2` is the current transitive Vinext image-dimension parser. Two advisories describe three loops that can fail to advance for malformed ICNS entries and JXL/HEIF boxes:

- [CVE-2025-71330 / GHSA-w3rx-r6r6-pgpr](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr)
- [CVE-2025-71329 / GHSA-5p2g-fcmc-qvqq](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq)

No patched upstream release was available on 2026-09-02. npm suggested Vinext `1.0.0-beta.9`, whose dependency manifest no longer lists image-size. However, the [upstream bundling change](https://github.com/cloudflare/vinext/pull/2913) embeds the same `image-size@2.0.2` implementation in Vinext's tooling. This is not a security fix. The earlier QV-DEP-01 evidence's suggestion that this migration removed the parser is superseded by this source inspection.

We retain Vinext `0.0.50` and apply a narrow, reproducible local mitigation. This avoids an unrelated beta migration and leaves the advisory visible. **npm audit still reports two high affected package entries.** Do not suppress them, rename the package to manufacture a pass, or represent this local patch as an upstream fix.

## Patch and enforcement

`scripts/image-size-security.mjs` only targets the exact installed `image-size@2.0.2` package under this checkout. It verifies SHA-256 hashes for all 20 published CommonJS/ESM copies containing the affected code before applying any edits. Unknown versions, altered code, partial patches, missing copies, linked targets, and a different parser resolved by Vinext stop the operation.

The patch:

1. Requires a complete box header and a positive forward step. ISO BMFF size-zero boxes use the remaining input length, rather than leaving the outer loop at the same offset. Unsupported extended-size headers and undersized boxes are rejected.
2. Bounds ICNS file length, remaining header bytes and entry length before appending image results or advancing.
3. Requires a full JXL partial-stream header and a complete HEIF spatial-extent record within its container.

The package's MIT licence and upstream files remain in place. The modified snippets derive from that MIT-licensed implementation; local modifications are explicitly labeled in the generated parser output. No API surface, type definitions, package version or audit metadata is rewritten.

Normal `npm ci` / `npm install` applies the patch in `postinstall`. The Vinext development, build and start commands, plus the Vercel build, verify it again. Installation with `--ignore-scripts` is not a release installation: the pre-build gate fails until the verified patch is applied. Directly invoking a framework executable bypasses npm lifecycle gates and is not an approved release workflow.

Manual commands:

```sh
node scripts/image-size-security.mjs --apply
node scripts/image-size-security.mjs --verify
node --test tests/image-parser-security.test.mjs
```

These commands contain no network call, cloud credential, document upload or application-data access. The patch command writes only the 20 verified dependency files; it first validates the complete target set. Reinstalling restores the upstream bytes and reapplies the same edits.

## Acceptance and limitations

Regression probes run in worker threads with a three-second hard timeout and a bounded heap, so a loop regression cannot hang the test runner. They cover malformed lengths, zero-size boxes, every truncated prefix of the three synthetic formats, valid dimensions, both public and direct format APIs, file-reading APIs, both module formats, patch idempotence/tamper rejection, and dimension extraction for the repository's public brand assets.

This patch addresses the described non-progress loops and validates existing image compatibility. It is not a comprehensive audit of every image format, a malware scanner, permission to accept untrusted medical images through a new path, or a claim of zero vulnerabilities. Document upload/scanning/delivery switches remain independently disabled.

QV-DEP-04 remains open for a genuinely fixed upstream release. Before retiring the patch, inspect the actual implementation (including bundled code), run these bounded malformed-image probes against the replacement, validate both application builds, and confirm hosted staging. Never remove the patch solely because the audit graph is empty.
