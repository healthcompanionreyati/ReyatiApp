import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { verifyStagingStorage } from "../scripts/verify-staging-storage.mjs";
import { disabledStagingFlags } from "../scripts/verify-staging-configuration.mjs";

const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
const id = "10000000-0000-4000-8000-000000000001";
const env = {
  QIVAYA_STAGING_STORAGE_PROBE: "true", VERCEL_ENV: "preview", QIVAYA_ENVIRONMENT: "staging",
  VERCEL_PROJECT_ID: inventory.vercel.projectId, VERCEL_ORG_ID: inventory.vercel.teamId,
  REYATI_APP_URL: inventory.vercel.origin, CLOUDFLARE_ACCOUNT_ID: inventory.cloudflare.accountId,
  CLOUDFLARE_D1_DATABASE_ID: inventory.cloudflare.databaseId,
  QIVAYA_STAGING_D1_URL: inventory.cloudflare.gatewayOrigin, QIVAYA_STAGING_D1_TOKEN: "a".repeat(64),
  CLOUDFLARE_R2_BUCKET: inventory.cloudflare.bucketName,
  CLOUDFLARE_R2_ENDPOINT: `https://${inventory.cloudflare.accountId}.r2.cloudflarestorage.com`,
  CLOUDFLARE_R2_ACCESS_KEY_ID: "synthetic-access", CLOUDFLARE_R2_SECRET_ACCESS_KEY: "synthetic-secret",
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: inventory.clerk.publishableKey, CLERK_SECRET_KEY: "sk_test_synthetic",
  QIVAYA_STRIPE_MODE: "test", ...Object.fromEntries(disabledStagingFlags.map(k => [k, "false"])),
};
function store({ existing = false, corrupt = false, readFailure = false, deleteFailure = false, replaced = false, uncertainPut = false } = {}) {
  let object = existing ? { Metadata: { "qivaya-probe": "someone-else" } } : null;
  const calls = [];
  const clientFactory = config => {
    assert.equal(config.maxAttempts, 1);
    assert.equal(config.region, "auto");
    return { send: async (command, options) => {
      const { input } = command;
      const name = command.constructor.name;
      calls.push(name);
      assert.equal(input.Bucket, "qivaya-staging-documents");
      assert.equal(input.Key, `staging-verification/${id}.txt`);
      assert.ok(options.abortSignal);
      if (name === "HeadObjectCommand") {
        if (!object) throw { $metadata: { httpStatusCode: 404 } };
        return object;
      }
      if (name === "PutObjectCommand") {
        assert.equal(input.IfNoneMatch, "*");
        object = { ContentLength: input.Body.length, ContentType: input.ContentType, Metadata: input.Metadata, bytes: input.Body };
        if (replaced) object.Metadata = { "qivaya-probe": "someone-else" };
        if (uncertainPut) throw new Error("network failed after write");
        return {};
      }
      if (name === "GetObjectCommand") {
        if (readFailure) throw new Error("synthetic-secret vendor payload");
        return { ...object, Body: { transformToByteArray: async () => corrupt ? Buffer.from("wrong") : object.bytes } };
      }
      if (name === "DeleteObjectCommand") {
        if (deleteFailure) throw new Error("delete failed");
        object = null;
        return {};
      }
      assert.fail("No bucket listing or administration permitted");
    }, destroy() {} };
  };
  return { calls, clientFactory };
}
test("round trip verifies bytes and metadata and removes only its unique synthetic object", async () => {
  const s = store();
  const result = await verifyStagingStorage({ env, uuid: () => id, clientFactory: s.clientFactory });
  assert.equal(result.passed, true);
  assert.deepEqual(result.cleanup, { attempted: true, complete: true });
  assert.equal(result.documentLifecycleVerified, false);
  assert.doesNotMatch(JSON.stringify(result), /synthetic-secret|synthetic-access/);
  assert.deepEqual(s.calls, ["HeadObjectCommand", "PutObjectCommand", "HeadObjectCommand", "GetObjectCommand", "HeadObjectCommand", "DeleteObjectCommand", "HeadObjectCommand"]);
});
test("production, unapproved origin/bucket, missing opt-in and side effects are refused before network", async () => {
  for (const override of [{ VERCEL_ENV: "production" }, { VERCEL_PROJECT_ID: inventory.productionProjectId },
    { CLOUDFLARE_R2_BUCKET: "reyati-production-documents" }, { QIVAYA_STAGING_STORAGE_PROBE: "false" },
    { REYATI_APP_URL: "https://www.qivaya.com" }, { QIVAYA_OUTBOUND_EMAIL_DELIVERY: "true" },
    { CLOUDFLARE_R2_ENDPOINT: "https://other.example" }]) {
    const s = store();
    await assert.rejects(verifyStagingStorage({ env: { ...env, ...override }, uuid: () => id, clientFactory: s.clientFactory }));
    assert.deepEqual(s.calls, []);
  }
});
test("pre-existing objects are neither overwritten nor deleted", async () => {
  const s = store({ existing: true });
  const result = await verifyStagingStorage({ env, uuid: () => id, clientFactory: s.clientFactory });
  assert.equal(result.passed, false);
  assert.deepEqual(s.calls, ["HeadObjectCommand"]);
});
for (const scenario of ["corrupt", "readFailure", "uncertainPut"]) {
  test(`${scenario} cannot pass but cleans up its own object`, async () => {
    const s = store({ [scenario]: true });
    const result = await verifyStagingStorage({ env, uuid: () => id, clientFactory: s.clientFactory });
    assert.equal(result.passed, false);
    assert.equal(result.cleanup.complete, true);
    assert.doesNotMatch(JSON.stringify(result), /synthetic-secret|vendor payload/);
  });
}
test("failed deletion fails the gate; no stronger deletion or retries", async () => {
  const s = store({ deleteFailure: true });
  const result = await verifyStagingStorage({ env, uuid: () => id, clientFactory: s.clientFactory });
  assert.equal(result.passed, false);
  assert.equal(result.cleanup.complete, false);
  assert.equal(s.calls.filter(c => c === "DeleteObjectCommand").length, 1);
});
test("ownership mismatch blocks deletion", async () => {
  const s = store({ replaced: true });
  const result = await verifyStagingStorage({ env, uuid: () => id, clientFactory: s.clientFactory });
  assert.equal(result.passed, false);
  assert.equal(result.cleanup.complete, false);
  assert.equal(s.calls.includes("DeleteObjectCommand"), false);
});
test("arbitrary keys cannot be supplied through the run identifier", async () => {
  const s = store();
  await assert.rejects(verifyStagingStorage({ env, uuid: () => "../../patient-file", clientFactory: s.clientFactory }));
  assert.deepEqual(s.calls, []);
});
