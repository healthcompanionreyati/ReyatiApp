# Isolated staging resource creation — 2026-08-28

The user confirmed “create” after reviewing the two resource names, automatic location, Standard storage, private access and no plan upgrade. Both forms were submitted in Cloudflare account `ba40f172881fb7ac13d851cb9e838810` (`healthcompanionreyati@gmail.com`).

## Created and verified in the dashboard

| Resource | Recorded result |
| --- | --- |
| D1 database | `qivaya-staging` |
| New D1 ID | `75a0aa27-1c29-4e33-a481-7e42ae953675` |
| Initial D1 state | Zero tables, zero queries, zero rows written; no migrations applied |
| D1 settings | Automatic location selected at creation; jurisdiction None; read replication Disabled |
| R2 bucket | `qivaya-staging-documents` |
| R2 state | Empty, 0 B; Standard storage; automatic location resolved to Eastern Europe (EEUR) |
| Public exposure | Public Access Disabled; Public Development URL disabled; no custom domain |
| Other R2 settings | No CORS policy; Data Catalog, On Demand Migration and Local Uploads disabled; default multipart abort rule retained |

Database ID differs from the recorded production database. Only new staging resource pages were inspected after creation. No production data was read, exported, copied or modified. No paid plan, read replication, public URL, custom domain, integration, transport, credentials or role was activated.

The non-secret inventory and persistent task tracker are updated. This closes resource creation only: scoped credentials, a separate Clerk development instance, staging origin, encrypted Vercel configuration, migrations, synthetic test identities, deployment and hosted acceptance remain outstanding.

Validation is limited to creation results/settings in the dashboard and the inventory/tracker checks. No application code changed, so the previously passing application build was not repeated. Resource existence and private access do not prove application connectivity or end-to-end acceptance.
