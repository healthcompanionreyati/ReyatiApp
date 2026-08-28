import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { getStagingDatabaseState } from "../lib/staging-gateway-config.mjs";

export const disabledStagingFlags = [
  "QIVAYA_OUTBOUND_EMAIL_DELIVERY", "QIVAYA_COMMUNICATIONS_WEBHOOKS",
  "QIVAYA_EMAIL_TEST_DELIVERY", "QIVAYA_DOCUMENT_UPLOAD_CLEANUP",
  "QIVAYA_DOCUMENT_SCAN_RECOVERY", "QIVAYA_STRIPE_PAYMENTS",
  "QIVAYA_STRIPE_REFUNDS", "QIVAYA_STRIPE_RECONCILIATION",
];

const absentStagingSecrets = [
  "PLATFORM_BOOTSTRAP_EMAIL", "RESEND_API_KEY", "RESEND_WEBHOOK_SIGNING_SECRET",
  "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "CRON_SECRET",
  "DOCUMENT_SCAN_PROVIDER", "DOCUMENT_SCAN_SIGNING_SECRET",
];

// Configuration-only check: never reads cloud resources, prints values or writes data.
// Resource ownership and token scopes must be checked in their provider consoles.
export function verifyStagingConfiguration(env, inventory) {
  const issues = [];
  const requireMatch = (key, expected) => {
    if (typeof expected !== "string" || !expected.trim()) issues.push(`${key}: inventory incomplete`);
    else if (env[key] !== expected) issues.push(`${key}: missing or mismatched`);
  };
  if (inventory?.environment !== "staging") issues.push("inventory: not staging");
  requireMatch("QIVAYA_ENVIRONMENT", "staging");
  requireMatch("VERCEL_PROJECT_ID", inventory?.vercel?.projectId);
  requireMatch("VERCEL_ORG_ID", inventory?.vercel?.teamId);
  if (!inventory?.vercel?.projectId || inventory.vercel.projectId === inventory?.productionProjectId) {
    issues.push("project: must be separate from production");
  }
  const origin = inventory?.vercel?.origin;
  try {
    const url = new URL(origin);
    if (url.protocol !== "https:" || url.origin !== origin ||
        url.hostname === "qivaya.com" || url.hostname.endsWith(".qivaya.com") ||
        !url.hostname.endsWith(".vercel.app") || !url.hostname.includes("staging")) {
      issues.push("origin: require a confirmed staging Vercel origin");
    }
  } catch { issues.push("origin: inventory incomplete"); }
  requireMatch("REYATI_APP_URL", origin);
  requireMatch("CLOUDFLARE_ACCOUNT_ID", inventory?.cloudflare?.accountId);
  requireMatch("CLOUDFLARE_D1_DATABASE_ID", inventory?.cloudflare?.databaseId);
  if (!/^[a-f0-9-]{36}$/i.test(inventory?.cloudflare?.databaseId ?? "")) {
    issues.push("database: newly created staging database required");
  }
  if (!inventory?.productionDatabaseId || inventory.cloudflare?.databaseId === inventory.productionDatabaseId) {
    issues.push("database: must be separate from recorded production database");
  }
  requireMatch("CLOUDFLARE_R2_BUCKET", inventory?.cloudflare?.bucketName);
  if (inventory?.cloudflare?.bucketCreated !== true || inventory?.cloudflare?.bucketName !== "qivaya-staging-documents") {
    issues.push("storage: dedicated staging bucket not recorded");
  }
  requireMatch("CLOUDFLARE_R2_ENDPOINT", inventory?.cloudflare?.accountId
    ? `https://${inventory.cloudflare.accountId}.r2.cloudflarestorage.com` : null);
  for (const key of ["CLOUDFLARE_R2_ACCESS_KEY_ID", "CLOUDFLARE_R2_SECRET_ACCESS_KEY"]) {
    if (!env[key]?.trim()) issues.push(`${key}: missing`);
  }
  if (!inventory?.vercel || !inventory?.cloudflare || getStagingDatabaseState(env, inventory).kind !== "ready") {
    issues.push("database gateway: incomplete, mismatched, or account credential present");
  }
  if (!inventory?.clerk?.instanceId?.startsWith("ins_")) issues.push("auth: development instance not recorded");
  requireMatch("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", inventory?.clerk?.publishableKey);
  if (!env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.startsWith("pk_test_")) issues.push("auth: test publishable key required");
  if (!env.CLERK_SECRET_KEY?.startsWith("sk_test_")) issues.push("auth: test secret key required");
  for (const key of disabledStagingFlags) requireMatch(key, "false");
  requireMatch("QIVAYA_STRIPE_MODE", "test");
  for (const key of absentStagingSecrets) {
    if (env[key]?.trim()) issues.push(`${key}: must be absent for this staging phase`);
  }
  return { scope: "configuration_only", passed: issues.length === 0, issues };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
    const result = verifyStagingConfiguration(process.env, inventory);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.passed ? 0 : 1;
  } catch {
    console.error("Staging inventory could not be read. No operation was performed.");
    process.exitCode = 1;
  }
}
