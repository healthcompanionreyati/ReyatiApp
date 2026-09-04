# QV-UX-04C — patient utility refinement

Date: 2026-09-04

## Scope

- Rebuilt Health records, Family access, Payments and Support on the owned `Workspace` and `operations.module.css` contract.
- Removed competing patient headers and page-specific shell geometry from those routes; `GlobalChrome` remains the sole navigation owner.
- Added reusable responsive search, toolbar, field, choice-card, summary, drawer and feedback primitives without adding a UI dependency.
- Preserved real APIs, authentication redirects, delegated access boundaries, consent/revocation mutations, Stripe checkout handoff, support creation/replies, Arabic/RTL and semantic light/dark tokens.
- No provider, payment, relationship, case or other business data was hardcoded.

## Verification

- `npm run typecheck` — passed.
- `npm run lint` — passed with no errors; two existing test-stub destructuring warnings remain outside this batch.
- `node --test tests/brand-workspace.test.mjs tests/product-experience-release.test.mjs` — 16/16 passed.
- `npm run build:vercel` — passed, including image-parser verification, staging storage preflight, Next.js compilation, TypeScript and 373 generated pages.
- Source scan confirms the four migrated pages contain no `PatientHeader`, legacy page-shell hooks, `antd`, or `@ant-design` imports.

## Release boundary

The batch is committed on the local `staging` branch. Vercel CLI publication failed before upload because its package/account network lookup could not complete. The connected deployment action could not guarantee a staging-only target, so it was not used. Production, GitHub, Vercel configuration, databases and object storage were not changed.
