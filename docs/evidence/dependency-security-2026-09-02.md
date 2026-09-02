# Dependency security remediation — 2026-09-02

Scope: isolated `staging` branch. No production source push, cloud permission change, database migration, patient data, or external-service activation.

## Advisory result

The npm advisory service reported 18 affected package entries before the batch (10 high, 7 moderate, 1 low). After the compatible updates it reports **2 high entries**, both caused by the same remaining `image-size` dependency through Vinext. The `--omit=dev` view reports **0 affected entries**. These are dependency-graph counts, not a claim of complete application security or zero runtime exposure: the Sites build uses Vinext even though npm classifies it as a development dependency.

## Applied updates

| Dependency | Before | After |
| --- | --- | --- |
| React / React DOM / React Server DOM Webpack | 19.2.6 | 19.2.8, aligned |
| Cloudflare Vite plugin | 1.37.1 | 1.54.3 |
| Wrangler | 4.92.0 | 4.128.0 |
| Vite | 8.0.13 | 8.2.2 |
| Babel core | 7.29.0 | 7.29.7 |
| root brace-expansion | 1.1.14 | 1.1.18 |
| Browserslist | 4.28.2 | 4.28.8 |
| fast-uri | 3.1.2 | 3.1.7 |
| js-yaml | 4.1.1 | 4.3.2 |
| root esbuild | 0.28.0 | 0.28.2 |
| ws | 8.18.0 | 8.21.0 |
| undici | 7.24.8 | 7.29.0 |

The Cloudflare plugin's declared dependency set supplies Miniflare `5.20260831.0-alpha`, workerd `1.20260831.1`, and Wrangler's esbuild `0.28.1`. The application retains Next.js `16.2.11`, Clerk `7.7.8`, Drizzle ORM `0.45.2`, Drizzle Kit `0.31.10`, and Vinext `0.0.50`.

A narrowly scoped override replaces `@esbuild-kit/core-utils`' deprecated esbuild `0.18.20` with `0.25.12`. A regression exercises its actual synchronous CommonJS and asynchronous ESM TypeScript transforms without filesystem caching. No global esbuild override, forced Drizzle downgrade, `npm audit fix --force`, or framework beta migration was used.

## Remaining issue — QV-DEP-02

`image-size@2.0.2` has no published patched version. The current Vinext release line pins it, and npm's suggested resolution is a separate migration to `vinext@1.0.0-beta.9`, which removes that dependency and also changes peer requirements. This batch does not force that framework migration or suppress the advisory.

Observed uses in the installed Vinext implementation read source-controlled image imports and filesystem metadata-image routes. No new untrusted image-ingestion path was added. This limited source inspection is not proof that every reachable path is safe. Do not call the full dependency audit green or republish the legacy Sites target until the separate migration/remediation is validated.

References: [React server-function denial-of-service patch](https://github.com/advisories/GHSA-wx67-qw84-cm4g), [unpatched image-size ICNS parser](https://github.com/advisories/GHSA-w3rx-r6r6-pgpr), [image-size JXL/HEIF parsers](https://github.com/advisories/GHSA-5p2g-fcmc-qvqq), [legacy esbuild development-server issue](https://github.com/advisories/GHSA-67mh-4wv8-2f99). Package versions and peer requirements were checked through the npm registry on the evidence date.

## Validation

- Full application lint passed; targeted lint also passed after the test-harness corrections.
- Communications, document-maintenance and staging-gateway Worker typechecks passed.
- `npm run build:vercel` passed, including TypeScript and 373 generated pages.
- `npm run build` passed for the retained Vinext/Cloudflare build path.
- Final complete `node --test` run: **1,252 tests passed, 0 failed, 0 skipped**.
- The 19 focused dependency/auth/gateway checks also passed. Miniflare 5's official option converter preserves the synthetic, nonpersistent gateway fixture. The auth regression now distinguishes the mobile dock's legacy-route suppression guard from an actual legacy sign-in link, with explicit negative cases.
- `git diff --check` passed.

The first consolidated run exposed 13 gateway setup failures caused by the Miniflare option-shape change and one pre-existing overly broad auth-source assertion. Both test-harness causes were corrected before the final passing run; application access rules were not relaxed.

Delivery scope: committed to the local isolated staging branch only. No deployment, alias change, GitHub push, production database access, or credential mutation was performed. The last recorded hosted staging release remains the 2026-08-29 release; these security updates are not yet live. Publish the validated Vercel staging build as a separate release step, retaining protection and disabled document side-effect gates. Legacy Sites publication remains pending QV-DEP-02.
