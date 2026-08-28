import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { disabledStagingFlags } from "../scripts/verify-staging-configuration.mjs";

const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
function run(env) {
  return spawnSync(process.execPath, [fileURLToPath(new URL("../scripts/check-staging-build.mjs", import.meta.url))], {
    env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, ...env }, encoding: "utf8",
  });
}
test("normal builds remain unchanged", () => {
  assert.equal(run({}).status, 0);
});
test("staging builds reject missing values even if their marker is omitted", () => {
  for (const env of [{ QIVAYA_ENVIRONMENT: "staging" }, { VERCEL_PROJECT_ID: inventory.vercel.projectId }]) {
    const result = run(env);
    assert.equal(result.status, 1);
    assert.equal(JSON.parse(result.stdout).passed, false);
  }
});
test("complete staging build configuration passes without printing secret values", () => {
  const secret = "synthetic-build-secret-not-real";
  const env = {
    QIVAYA_ENVIRONMENT: "staging", VERCEL_PROJECT_ID: inventory.vercel.projectId,
    VERCEL_ORG_ID: inventory.vercel.teamId, REYATI_APP_URL: inventory.vercel.origin,
    CLOUDFLARE_ACCOUNT_ID: inventory.cloudflare.accountId, CLOUDFLARE_D1_DATABASE_ID: inventory.cloudflare.databaseId,
    QIVAYA_STAGING_D1_URL: inventory.cloudflare.gatewayOrigin, QIVAYA_STAGING_D1_TOKEN: "a".repeat(64),
    CLOUDFLARE_R2_BUCKET: inventory.cloudflare.bucketName,
    CLOUDFLARE_R2_ENDPOINT: `https://${inventory.cloudflare.accountId}.r2.cloudflarestorage.com`,
    CLOUDFLARE_R2_ACCESS_KEY_ID: secret, CLOUDFLARE_R2_SECRET_ACCESS_KEY: secret,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: inventory.clerk.publishableKey, CLERK_SECRET_KEY: `sk_test_${secret}`,
    QIVAYA_STRIPE_MODE: "test", ...Object.fromEntries(disabledStagingFlags.map(key => [key, "false"])),
  };
  const result = run(env);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).passed, true);
  assert.ok(!result.stdout.includes(secret));
  assert.equal(run({ ...env, QIVAYA_STRIPE_PAYMENTS: "true" }).status, 1);
});
