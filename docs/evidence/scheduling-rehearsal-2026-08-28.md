# Scheduling rehearsal evidence — 2026-08-28

Result: `npm run test:scheduling` passed **38/38**, with zero failures or skipped tests.

The batch includes 18 new database-backed lifecycle scenarios, 13 existing schedule handler/render tests, and seven existing source contracts. Each database-backed scenario used the repository's 114 migrations in a fresh in-memory SQLite database and called the actual application scheduling services. Synthetic fixtures were discarded at test teardown.

Confirmed locally:

- Draft/unverified/closed services and inactive organizations are not bookable.
- Availability, duration, time-boundary, tenant and membership rules are enforced.
- Bookings start pending, reserve time, create a not-charged ledger entry, and record notification intent.
- Confirmation, cancellation and decline honor status/version checks.
- Cancellation/decline release slot locks; the time can be booked again.
- Duplicate requests and concurrent retries do not duplicate appointments.
- Competing bookings cannot reserve the same provider or patient time; failed batches roll back.
- Competing confirmation/cancellation produces one winner. A loser that observes the updated terminal state receives a validation rejection; a loser of the versioned update receives a conflict.
- Patient directory and cancellation access remain ownership-scoped.
- Schedule loading/restriction/error states do not masquerade as successful empty schedules.

Targeted lint and whitespace checks passed. No application source, schema or dependency changed in this batch, so the successful production build recorded with `f68358f` was not repeated. Only the test harness, tests, test command and documentation changed.

No production data, role, profile, service, appointment, payment, message or deployment was changed. No external email was sent. No hosted-session or visual acceptance result is claimed.

Next external acceptance remains QV-QA-02. See [the scheduling runbook](../runbooks/scheduling-rehearsal.md) and [authenticated journey verification](../runbooks/authenticated-journey-verification.md).
