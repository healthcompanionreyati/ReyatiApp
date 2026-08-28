# Isolated scheduling rehearsal

Run the complete local scheduling batch:

```sh
npm run test:scheduling
```

No sign-in, credentials, deployment, external service or environment file is needed. Use the repository's supported Node.js version (22.13+). Node 22 may print an experimental SQLite warning.

## What runs

- 18 database-backed scenarios execute the actual provider management, booking, authorization and patient-directory services.
- Each scenario applies all 114 existing migrations, including indexes and triggers, to a new in-memory SQLite database.
- 13 schedule handler/render tests cover loading, access denial, failure, empty-state recovery, stale-data removal and Arabic/RTL.
- Seven source contracts check booking lifecycle integration.

The lifecycle scenarios cover draft services, availability/publication gates, pending booking requests, confirmation, cancellation, decline, slot release/rebooking, idempotent retries, competing bookings, overlapping patient appointments, stale versions, competing transitions, ownership, suspended memberships, admin/provider isolation, invalid availability, invalid dates/durations, closed services and provider-scoped patient directories.

## Isolation

Fixtures contain only synthetic users, organizations, provider profiles and bookings. Any verified or published test state exists solely in the disposable database. Tests never change the production synthetic application, verify a real licence, enable real bookings or use production records.

The fixture provides a D1-shaped local adapter backed by SQLite, with real batch rollback, unique constraints and triggers. Database paths and credentials are not configurable. Application database imports are replaced with the in-memory connection. External email intents are captured in a local map instead of invoking the email outbox/transport. Unexpected module imports and network requests from the loaded application modules fail.

## Acceptance limits

This is repeatable local business-logic and database evidence, not hosted staging or production acceptance. It does not validate Clerk sessions, API/middleware status codes, D1's distributed consistency or network behavior, real email delivery, payments, browser interactions or visual layout.

QV-QA-02 still requires the separate 22-check authenticated HTTP suite and signed-in acceptance against an approved stable deployment. Do not weaken production verification gates to run those positive provider checks. Use isolated staging with synthetic identities or a legitimately verified provider under an approved production test plan.
