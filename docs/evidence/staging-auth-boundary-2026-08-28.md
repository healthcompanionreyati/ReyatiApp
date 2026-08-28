# Staging authentication boundary — 2026-08-28

## Completed actions

- Renamed only the empty Vercel project `prj_l9gKn23TQwn13JaezT4h7QzBh1u5` to `qivaya-staging`, after user approval. Connector response confirmed its ID/name/team, no latest deployment and no domains.
- Disabled that project's model-training data sharing after approval. Reloaded settings confirmed the checkbox unchecked and Save disabled.
- Confirmed Cloudflare dashboard access for `healthcompanionreyati@gmail.com` in account `ba40f172881fb7ac13d851cb9e838810`. Dashboard login does not provide CLI authorization.
- Inspected D1/R2 lists without reading stored application records. Existing D1 `reyati-production` (`e07e50a2-6b11-4ff9-bc7d-617fb80f3f6c`) is now an explicit preflight exclusion. Existing R2 `reyati-production-documents` remains untouched.
- Prepared, but did not submit, creation forms for empty D1 `qivaya-staging` and private R2 `qivaya-staging-documents`. Requested action-time confirmation for automatic location and Standard R2 storage; no paid upgrade or public access.

## Source boundary

`lib/staging-auth.ts` is shared by `proxy.ts` and `app/chatgpt-auth.ts`. Either the staging marker or the pinned staging project activates the boundary, preventing a missing marker from restoring compatibility mode. Exact project/team/origin and the recorded development publishable key/instance must be configured; the secret must use the test-key prefix. Actual credential validity remains Clerk's responsibility.

Valid staging uses only its recorded HTTPS Vercel origin for Clerk's `authorizedParties`, including when Vercel labels the target `production`. Request hosts and deployment aliases cannot expand this list. Existing production and non-staging development origin rules are unchanged.

Incomplete staging returns non-cacheable 503 at the proxy. Independently, the server identity reader returns no user before reading legacy authenticated headers or invoking the identity SDK. Staging sign-in/out links stay on Clerk routes even when configuration is incomplete. Existing Sites compatibility is preserved outside staging.

The inventory still has null origin and Clerk fields. Therefore the current staging configuration deliberately cannot authenticate or be declared ready. Do not replace those values with guessed hosts or production credentials.

## Validation

- `node --test tests/staging-auth.test.mjs tests/staging-configuration.test.mjs tests/clerk-auth-navigation.test.mjs tests/project-task-tracker.test.mjs`: **24/24 passed**.
- Targeted ESLint over changed source, verifier and tests: passed.
- `npm run build:vercel`: passed, including TypeScript and generation of 373 static pages.
- Whitespace check: passed.

Tests execute actual guard/proxy/identity code with transport/SDK adapters; they do not validate real JWTs, real sessions or resource permissions. They cover exact origins, missing/mismatched configuration, live-key rejection, production invariance, server-side header-fallback denial, and verified/unverified/unsigned identity branches. The database test also rejects matching inventory/environment values when both point to the known production database.

## Not completed or claimed

No D1/R2 resource creation, migrations, production data copy, user/role provisioning, Clerk-instance creation, secret transfer, repository connection, push or deployment. No hosted role acceptance, browser visual acceptance or clinical-launch approval.

The runtime guard protects the authentication boundary only. The broader preflight remains a configuration-only manual check; neither proves bucket/token isolation, database ownership, deployment protection or vendor readiness.
