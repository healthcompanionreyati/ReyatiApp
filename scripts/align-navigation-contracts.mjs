// One-time mechanical migration: route inventory is now owned by the shared
// navigation registry, not the administrator overview or its retired rail.
import { readFile, writeFile } from "node:fs/promises";
const files = [
  "exchange-reconciliation", "integration-access-review", "integration-assurance",
  "integration-certificates", "integration-change", "integration-lifecycle",
  "integration-network", "integration-observability", "integration-payload-security",
  "integration-residency", "integration-resilience", "integration-secrets", "integration-traffic",
  "document-production-acceptance-workflow", "document-production-change-control-suite",
  "document-production-preflight-suite", "document-production-release-workflow",
];
for (const name of files) {
  const path = `tests/${name}.test.mjs`;
  const source = await readFile(path, "utf8");
  const updated = source
    .replaceAll('"app/admin/page.tsx"', '"lib/ui-navigation-admin.ts"')
    .replaceAll('"app/components/AdminNavigation.tsx"', '"lib/ui-navigation-admin.ts"')
    .replaceAll('"app/components/document-preflight-workspace.module.css"', '"app/components/document-change-control-workspace.module.css"');
  if (updated !== source) {
    console.log(path);
    if (process.argv.includes("--write")) await writeFile(path, updated);
  }
}
