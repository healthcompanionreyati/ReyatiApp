# Isolated document lifecycle rehearsal

Use `npm run test:document-lifecycle-rehearsal` before any hosted document-activation decision.

## Purpose

The rehearsal executes the real document upload, scan-result finalization, polling, timeout recovery, upload cleanup, and deletion services against an in-memory D1-shaped SQLite database. Private object storage and the malware scanner are deterministic memory adapters. Network access is forbidden inside the fixture.

It proves application state transitions and safety boundaries without activating a vendor, changing a hosted database, writing to R2, accepting a patient file, or weakening the production feature gates.

## Covered lifecycle

- owner-bound, expiring, idempotent upload sessions;
- signature and exact-size validation;
- server-computed SHA-256 and private storage handoff;
- durable scan-job creation;
- pending polling followed by clean release;
- infected, checksum-mismatch, and invalid-PDF-page-count quarantine;
- signed and bounded polling invocations;
- expired unreferenced upload cleanup and referenced-session reconciliation;
- stalled-scan lease and fail-closed quarantine;
- verified permanent deletion and active-access denial;
- foreign-key integrity and synthetic `.invalid` identities.

## Boundaries

This rehearsal is not OPSWAT acceptance, a hosted application upload, or proof of Cloudflare R2 behavior. The private R2 round-trip is recorded separately. Production scanner activation remains blocked until the private-processing contract, credentials, processing region, PDF page-count assurance, security review, and named quarantine ownership are approved.

