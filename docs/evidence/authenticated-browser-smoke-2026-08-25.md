# Authenticated browser smoke evidence — 2026-08-25

Target: `https://www.qivaya.com`

Mode: read-only browser inspection using the existing signed-in synthetic/owner account. No forms were submitted and no application records were changed.

| Journey | Result | Evidence |
| --- | --- | --- |
| Patient home | Pass | Qivaya title, patient navigation and care-workspace headings rendered; no console errors observed. |
| Patient document capture | Partial | Workspace rendered, but the records request showed a generic failure. The batch replaced the generic failure with authorization, throttling, unavailable-service, and no-write messages. |
| Provider workspace | Correctly denied | Rechecked on 2026-08-26. The provider shell and navigation render, while Services shows `Organization access is required`. Vercel production runtime evidence records `403` for `/api/provider/appointments` and `/api/provider/patients`; no patient data is rendered. |
| Platform operations | Pass | Operations overview, recorded state, activity, finance, and moderation sections rendered; no console errors observed. |

The 2026-08-26 read-only browser pass covered `/`, `/appointments`, `/wallet`, `/document-capture`, `/provider`, `/provider/patients`, `/provider/services`, `/admin`, `/admin/organizations`, and `/admin/audit`. Patient and admin views rendered without visible error alerts. The provider shell rendered, but protected provider data remained fail-closed because the signed-in account has neither an active organization membership nor a verified provider profile.

Full three-role production evidence remains blocked until a dedicated short-lived synthetic provider account is available or an explicitly approved synthetic membership/profile assignment is completed. The repository verifier and runbook are ready and do not record session values or response bodies. No browser session credential was extracted or retained during this check.
