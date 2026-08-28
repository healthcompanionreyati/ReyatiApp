import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { disabledStagingFlags, verifyStagingConfiguration } from "../scripts/verify-staging-configuration.mjs";

function fixture() {
  const inventory = {
    environment: "staging", productionProjectId: "prj_production",
    productionDatabaseId: "22222222-2222-4222-8222-222222222222",
    vercel: { projectId: "prj_staging", teamId: "team_fixture", origin: "https://qivaya-staging.vercel.app" },
    cloudflare: { accountId: "a".repeat(32), databaseId: "11111111-1111-4111-8111-111111111111", bucketName: "qivaya-staging-documents", bucketCreated: true, gatewayOrigin: "https://qivaya-staging-d1.fixture.workers.dev" },
    clerk: { instanceId: "ins_fixture", publishableKey: "pk_test_fixture" },
  };
  const env = {
    QIVAYA_ENVIRONMENT: "staging", VERCEL_PROJECT_ID: "prj_staging", VERCEL_ORG_ID: "team_fixture",
    REYATI_APP_URL: inventory.vercel.origin, CLOUDFLARE_ACCOUNT_ID: inventory.cloudflare.accountId,
    CLOUDFLARE_D1_DATABASE_ID: inventory.cloudflare.databaseId,
    CLOUDFLARE_R2_BUCKET: inventory.cloudflare.bucketName,
    CLOUDFLARE_R2_ENDPOINT: `https://${inventory.cloudflare.accountId}.r2.cloudflarestorage.com`,
    QIVAYA_STAGING_D1_URL: inventory.cloudflare.gatewayOrigin, QIVAYA_STAGING_D1_TOKEN: "a".repeat(64),
    CLOUDFLARE_R2_ACCESS_KEY_ID: "fixture", CLOUDFLARE_R2_SECRET_ACCESS_KEY: "fixture",
    CLERK_SECRET_KEY: "sk_test_fixture", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_fixture",
    QIVAYA_STRIPE_MODE: "test", ...Object.fromEntries(disabledStagingFlags.map(key => [key, "false"])),
  };
  return { env, inventory };
}

test("staging configuration passes only explicit test configuration", () => {
  const { env, inventory } = fixture();
  assert.deepEqual(verifyStagingConfiguration(env, inventory), { scope: "configuration_only", passed: true, issues: [] });
});
test("current unprovisioned inventory cannot masquerade as ready", () => {
  const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
  assert.equal(verifyStagingConfiguration({}, inventory).passed, false);
});
test("all required values and disabled flags fail closed when absent", () => {
  const { env, inventory } = fixture();
  for (const key of Object.keys(env)) {
    const altered = { ...env }; delete altered[key];
    assert.equal(verifyStagingConfiguration(altered, inventory).passed, false, key);
  }
});
test("production project, origins, live credentials and outbound switches are rejected", () => {
  for (const [key, value] of [
    ["VERCEL_PROJECT_ID", "prj_production"], ["CLERK_SECRET_KEY", "sk_live_do_not_print"],
    ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_live_fixture"], ["STRIPE_SECRET_KEY", "secret_do_not_print"],
    ["RESEND_API_KEY", "secret_do_not_print"], ["PLATFORM_BOOTSTRAP_EMAIL", "owner@example.invalid"],
    ["CLOUDFLARE_D1_API_TOKEN", "account_token_do_not_print"], ["CLOUDFLARE_API_TOKEN", "account_token_do_not_print"],
    ...disabledStagingFlags.map(key => [key, "true"]),
  ]) {
    const { env, inventory } = fixture(); env[key] = value;
    const result = verifyStagingConfiguration(env, inventory);
    assert.equal(result.passed, false, key);
    assert.ok(!JSON.stringify(result).includes(value), "values must not appear in output");
  }
  for (const origin of ["https://www.qivaya.com", "https://qivaya.com", "https://reyati-app.vercel.app", "http://qivaya-staging.vercel.app", "https://qivaya-staging.vercel.app/path", "https://qivaya-staging.vercel.app.evil.invalid"]) {
    const { env, inventory } = fixture(); inventory.vercel.origin = origin; env.REYATI_APP_URL = origin;
    assert.equal(verifyStagingConfiguration(env, inventory).passed, false, origin);
  }
});
test("missing resource records, wrong scope and binding mismatches are rejected", () => {
  const changes = [
    i => { i.environment = "production"; }, i => { i.vercel.projectId = i.productionProjectId; },
    i => { i.cloudflare.databaseId = null; }, i => { i.cloudflare.bucketCreated = false; },
    i => { i.cloudflare.databaseId = i.productionDatabaseId; }, i => { i.productionDatabaseId = null; },
    i => { i.cloudflare.bucketName = "production-documents"; }, i => { i.clerk.instanceId = null; },
    i => { i.clerk.publishableKey = "pk_test_other"; },
  ];
  for (const change of changes) {
    const { env, inventory } = fixture(); change(inventory);
    assert.equal(verifyStagingConfiguration(env, inventory).passed, false);
  }
  assert.equal(verifyStagingConfiguration({}, null).passed, false);
  const { env, inventory } = fixture();
  inventory.cloudflare.databaseId = inventory.productionDatabaseId;
  env.CLOUDFLARE_D1_DATABASE_ID = inventory.productionDatabaseId;
  assert.ok(verifyStagingConfiguration(env, inventory).issues.includes(
    "database: must be separate from recorded production database",
  ), "matching inventory/env must not allow the known production database");
});
