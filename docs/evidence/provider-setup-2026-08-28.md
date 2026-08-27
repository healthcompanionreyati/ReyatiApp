# Provider setup and schedule recovery — 2026-08-28

## Production setup evidence

The separately approved test identity accepted a Practitioner invitation in Qivaya Pilot Medical Centre and submitted the explicitly synthetic application reference `SYN-QV-TEST-001`. The UI confirmed submission and `pending` status with zero services. No verification, publication, patient booking, or platform-admin grant was performed.

Read-only signed-in page checks subsequently showed:

| Surface | Observed result |
| --- | --- |
| Account | Correct separately approved test identity signed in |
| Provider services | Practitioner organization membership; pending synthetic profile; zero services |
| Provider schedule | Verified-provider restriction; also displayed a misleading successful empty state |
| Provider patients | Verified provider access required; no patient directory displayed |
| Platform overview | Platform administrator access required; no operational totals displayed |

These are UI observations, not captured HTTP status evidence or a complete role-isolation test. No cookies, session headers, invitation tokens, or private response payloads are retained here.

## Local correction

The provider schedule now has separate loading, authorization, unavailable, empty, and populated states. Failed reads never display successful zero counts or an empty schedule. A restricted account receives a direct link to provider setup. Previously loaded patient rows and the detail drawer are cleared when access is lost. Sign-in redirects do not flash an empty successful schedule. Ordinary appointment conflicts retain the authorized schedule and display a separate action error.

The change preserves server-side authorization and performs no database, permission, verification, publication, or hosting changes. It has not been deployed.

## Focused validation

- 13 handler/render regression tests passed using synthetic in-memory fixtures, including Arabic/RTL, denied access, loading, network and server failures, malformed payloads, recovery, stale-data clearing, sign-in redirects, and mutation denials/conflicts.
- Typecheck passed.
- Targeted lint passed.
- Vercel production build passed (`npm run build:vercel`).

The test harness executes the actual page callbacks and renders the resulting React tree with controlled hook state. It does not replace browser interaction, visual acceptance, real session checks, or the 22-check authenticated HTTP suite.

## Remaining acceptance

QV-QA-02 remains open. Positive provider workflows require an appropriately verified organization-scoped provider with no platform-admin role. Use a separately isolated synthetic staging environment for fictional clinical workflows, or a legitimately verified provider under an approved production test plan. Do not verify this test reference as a real professional licence, enable bookings, or reuse production patient data in staging.

The existing investor demo is for demonstrations; its synthetic persona overlay alone is not evidence that production Clerk authentication and server permissions pass end-to-end.
