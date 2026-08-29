# Staging document lifecycle rehearsal evidence — 2026-08-29

## Result

The isolated application rehearsal and existing document security contracts passed **45/45** checks. The ten new database-backed scenarios execute the actual Qivaya lifecycle services with only synthetic bytes, an in-memory D1-shaped database, deterministic private-object and scanner adapters, and no network access.

The protected staging document workspace was also inspected while signed in as the synthetic patient. It truthfully reported:

- private server-only R2 configured;
- commercial scanner awaiting configuration;
- authorized delivery inactive;
- vault read-only and upload control disabled;
- no patient documents or access grants present.

The exact source commit `55f801c` was deployed only to the isolated Vercel Preview project. Deployment `dpl_3v86cfKYBhdbbxAwv57hC62jMEdw` reached **Ready**, and the protected canonical alias `https://qivaya-staging-preview.vercel.app` was assigned to that Preview. A post-alias signed-in read confirmed the same fail-closed document posture. Production and GitHub main were not changed.

## Accepted application behavior

- Upload completion records an owner-bound session, computed checksum, private object, document row, processing event, and durable scan job without returning an object key or checksum.
- Pending polling retries without releasing a document.
- A clean PDF becomes ready only when stored metadata, SHA-256, and the 1–25 page limit all match.
- Infected, checksum-mismatched, invalid-page-count, and timed-out scans quarantine bytes and never become ready.
- Expired unreferenced objects are removed; referenced sessions are reconciled instead of deleted.
- Permanent deletion removes object bytes and closes both document and job ledgers; active access blocks deletion before lease claim.
- Signed maintenance inputs remain bounded and unsigned requests fail closed.
- The complete synthetic database retains foreign-key integrity.

## Explicitly not accepted

- No OPSWAT endpoint was called and no scanner credential was configured.
- No application file was uploaded to hosted R2.
- No staging or production side-effect gate was enabled.
- No production resource, configuration, deployment, identity, or patient record was changed.

The external scanner activation item therefore remains blocked. This evidence closes the safe application-lifecycle rehearsal portion only and does not turn the separate hosted/vendor acceptance checkbox into a pass.
