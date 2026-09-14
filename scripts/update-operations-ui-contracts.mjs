// Update only the assertions affected by the route-shell migration.
import fs from "node:fs";
const files = ["care-continuity", "care-messaging", "care-plans", "catalogue-governance", "complaints", "consent-center", "home-care", "legal-hold-operations", "partner-governance", "patient-profile-settings", "payment-refunds", "pilot-ownership", "pilot-participant-rehearsal", "policy-templates", "privacy-rights", "provider-coverage", "release-controls", "service-status", "verification-lifecycle", "workforce-governance"];
for (const name of files) {
  const file = `tests/${name}.test.mjs`;
  let source = fs.readFileSync(file, "utf8");
  source = source.replace(/assert\.match\((page|admin|patient|partner|source), \/dir=\\\{ar[^\n;]+;/g, "assertRouteDirection($1);");
  source = source.replace(/assert\.match\((page|admin), \/aria-current="page"\/\);/g, "assertGlobalNavigation();");
  source = source.replace(/assert\.match\((page|admin|source), \/(?:العربية|English)\/\);/g, "assertGlobalNavigation();");
  source = source.replace(/assert\.match\((page|admin|patient|partner), /g, "assert.match(uiSource($1), ");
  source = source.replace(/assert\.match\(uiSource\(page\), \/AdminNavigation\/\)/g, "assert.match(uiSource(page), /AdminOperationsWorkspace/)");
  // Compact aggregate contracts also check locale support in the shell. The
  // Arabic script and direction behavior are exercised by the shared tests.
  source = source.replace(/"العربية"/g, '"arabic={ar}"');
  const imports = ["uiSource", "assertRouteDirection", "assertGlobalNavigation"].filter((item) => source.includes(`${item}(`));
  if (imports.length) source = `import { ${imports.join(", ")} } from "./fixtures/ui-contract.mjs";\n` + source;
  fs.writeFileSync(file, source);
}
console.log(`Updated ${files.length} route composition contracts; API and domain assertions unchanged.`);
