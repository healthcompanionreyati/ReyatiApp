import { readFileSync } from "node:fs";
import { verifyStagingConfiguration } from "./verify-staging-configuration.mjs";

// Runs inside the hosted build, where sensitive settings are available without
// downloading them. Never print values or perform cloud operations here.
const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
if (process.env.QIVAYA_ENVIRONMENT === "staging" || process.env.VERCEL_PROJECT_ID === inventory.vercel.projectId) {
  const result = verifyStagingConfiguration(process.env, inventory);
  console.log(JSON.stringify(result));
  if (!result.passed) process.exitCode = 1;
}
