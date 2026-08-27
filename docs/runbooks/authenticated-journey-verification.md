# Authenticated journey verification

This release check verifies representative patient, provider, and platform-administrator HTTP contracts and role isolation. It issues no business mutations. Normal server-side identity provisioning, access logging, or audit events can still occur on GET requests.

## Safety boundary

- Every request uses `GET`.
- Response bodies and session values are never included in output.
- The verifier fails closed for missing or malformed role sessions, redirects, unauthorized positive checks, incorrect content types, cacheable private APIs, malformed JSON, and missing expected payload fields. A successful empty list is valid; an empty object is not.
- Three negative checks require exactly `403`: patient access to provider/admin APIs and provider access to admin APIs. An overprivileged account cannot substitute for an isolated role.
- Production requires an HTTPS origin with no credentials, path, query, or fragment. Loopback HTTP is allowed for local fixtures. Redirects are never followed; response bodies are limited to 4 MiB.
- Never commit sessions, paste them into tickets, or store them in evidence artifacts.

## Required secret environment variables

- `QIVAYA_PATIENT_SESSION`
- `QIVAYA_PROVIDER_SESSION`
- `QIVAYA_ADMIN_SESSION`
- `QIVAYA_BASE_URL` (optional; defaults to `https://www.qivaya.com`)

Each session value is the complete short-lived `Cookie` header for a dedicated, approved test account. Supply values through an approved encrypted secret manager; do not paste them into chat, shell history, tickets, or evidence. Rotate them after controlled verification.

Use three distinct, least-privilege accounts:

1. Patient: active, without provider or platform-administrator access.
2. Provider: active, verified profile and matching organization membership, without platform-administrator access.
3. Platform administrator: active, explicitly approved administrator role.

The provider must complete the existing organization invitation and verification workflow. Do not grant provider permissions to the current administrator simply to make a check pass, or publish a fictional clinician as real care. Use an isolated synthetic environment unless production test access has been explicitly approved.

## Run

```bash
npm run verify:authenticated
```

Set `QIVAYA_AUTHENTICATED_EVIDENCE_FILE` to a new `.json` artifact path to save the result for the release collector. All 22 checks across the three roles must pass. Retain only the JSON result: route names, status codes, durations, and reason codes, without response payloads or credentials.

Schema v2 reports `scope: http_contracts_and_role_isolation` and `visualAcceptanceVerified: false`. This suite does not exercise client-side interactions, booking writes, uploads, pixels, keyboard navigation, or screen readers. Passing it is not full end-to-end or UI acceptance. Run it against the same stable deployment as the production verifier and collect the evidence within one hour.
