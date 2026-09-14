import { readFile, writeFile } from "node:fs/promises";
const changes = {
  "health-content": [
    ['assert.match(publicPage,/Medically reviewed/)', 'assert.match(publicPage,/medically reviewed by an independent professional/);assert.match(publicPage,/article\\.medicalReviewerName/)'],
    ['assert.match(adminPage,/Author ≠ reviewer ≠ publisher/)', 'assert.match(adminPage,/The author submits, an independent medical professional reviews, and a third platform administrator approves publication/)'],
    ['assert.match(publicPage,/role="alert"/)', 'assertAccessibleError(publicPage)'],
  ],
  "facility-directory": [
    ['assert.match(page,/dir=\\{ar\\?/)', 'assertRouteDirection(page)'],
    ['assert.match(page,/role="alert"/)', 'assertAccessibleError(page)'],
    ['assert.match(patient,/aria-current="page"/)', 'assertGlobalNavigation()'],
  ],
  "health-wallet-operations": [
    ['assert.match(ui,/next\\/image/)', 'assert.match(ui,/<Workspace/);assert.match(read("app/ui/GlobalChrome.tsx"),/next\\/image/)'],
  ],
  "personal-tracking": [[ '/@media\\(max-width:760px\\)/', '/@media \\(max-width: 42rem\\)/' ]],
  "patient-reviews": [['/HUMAN MODERATION/', '/Every publication, removal and appeal decision remains human, versioned and auditable/']],
};
for (const name of ["document-production-acceptance-workflow", "document-production-change-control-suite", "document-production-preflight-suite", "document-production-release-workflow"]) {
  changes[name] = [
    ['/data-theme="dark"/', '/var\\(--qv-surface\\)/'],
    ['/@media\\(max-width:720px\\)/', '/@media \\(max-width: 42rem\\)/'],
  ];
}
for (const [name, replacements] of Object.entries(changes)) {
  const path = `tests/${name}.test.mjs`;
  let source = await readFile(path, "utf8");
  for (const [before, after] of replacements) {
    if (!source.includes(before)) throw Error(`Missing expected contract in ${path}: ${before}`);
    source = source.replaceAll(before, after);
  }
  if (name === "health-content") source = 'import { assertAccessibleError } from "./fixtures/ui-contract.mjs";\n' + source;
  if (name === "facility-directory") source = 'import { assertAccessibleError, assertRouteDirection, assertGlobalNavigation } from "./fixtures/ui-contract.mjs";\n' + source;
  console.log(path);
  if (process.argv.includes("--write")) await writeFile(path, source);
}
