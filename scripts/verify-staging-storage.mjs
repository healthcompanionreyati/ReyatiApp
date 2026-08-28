import { randomUUID, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { S3Client, HeadObjectCommand, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { validateStagingFixtureTarget } from "./staging-role-fixture.mjs";
import { verifyStagingConfiguration } from "./verify-staging-configuration.mjs";

const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
const missing = e => e?.$metadata?.httpStatusCode === 404;

// Explicit opt-in only. Run inside the isolated Vercel Preview build to use the
// already configured sensitive credentials without downloading or exposing them.
export async function verifyStagingStorage({ env, clientFactory = config => new S3Client(config), uuid = randomUUID }) {
  validateStagingFixtureTarget(inventory);
  if (env.QIVAYA_STAGING_STORAGE_PROBE !== "true" || env.VERCEL_ENV !== "preview" ||
      !verifyStagingConfiguration(env, inventory).passed) throw new Error("Storage probe requires the complete isolated Preview configuration.");
  const runId = uuid();
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(runId)) throw new Error("Invalid probe identifier.");
  const key = `staging-verification/${runId}.txt`;
  const bytes = Buffer.from(`Qivaya staging storage verification\nSynthetic content only; not a patient document.\nRun: ${runId}\n`);
  const digest = createHash("sha256").update(bytes).digest("hex");
  const client = clientFactory({
    region: "auto", endpoint: env.CLOUDFLARE_R2_ENDPOINT, maxAttempts: 1,
    credentials: { accessKeyId: env.CLOUDFLARE_R2_ACCESS_KEY_ID, secretAccessKey: env.CLOUDFLARE_R2_SECRET_ACCESS_KEY },
  });
  const result = { scope: "staging_r2_object_round_trip", checkedAt: new Date().toISOString(), bucket: inventory.cloudflare.bucketName,
    key, passed: false, checks: { absentBefore: false, put: false, metadata: false, bytes: false },
    cleanup: { attempted: false, complete: false }, documentLifecycleVerified: false };
  let attemptedWrite = false;
  let phase = "preflight_head";
  const send = (Command, input = {}) => client.send(new Command({ Bucket: inventory.cloudflare.bucketName, Key: key, ...input }), { abortSignal: AbortSignal.timeout(15000) });
  async function head() {
    try { return await send(HeadObjectCommand); } catch (e) { if (missing(e)) return null; throw e; }
  }
  try {
    if (await head()) throw new Error("Probe key already exists.");
    result.checks.absentBefore = true;
    phase = "put";
    attemptedWrite = true;
    await send(PutObjectCommand, { Body: bytes, ContentLength: bytes.length, ContentType: "text/plain; charset=utf-8",
      IfNoneMatch: "*", Metadata: { "qivaya-probe": runId, sha256: digest } });
    result.checks.put = true;
    phase = "head_metadata";
    const metadata = await head();
    if (metadata?.ContentLength !== bytes.length || metadata?.Metadata?.["qivaya-probe"] !== runId ||
        metadata?.Metadata?.sha256 !== digest || !metadata?.ContentType?.startsWith("text/plain")) throw new Error("Metadata mismatch.");
    result.checks.metadata = true;
    phase = "get_bytes";
    const object = await send(GetObjectCommand);
    try {
      if (object.ContentLength !== bytes.length || !object.Body) throw new Error("Unexpected probe length.");
      const downloaded = await object.Body.transformToByteArray();
      if (downloaded.length !== bytes.length || createHash("sha256").update(downloaded).digest("hex") !== digest) throw new Error("Byte mismatch.");
      result.checks.bytes = true;
    } finally { object.Body?.destroy?.(); }
  } catch { result.reason = `${phase}_failed`; }
  finally {
    if (attemptedWrite) {
      result.cleanup.attempted = true;
      try {
        const ownObject = await head();
        if (ownObject) {
          // Never delete an existing/different object, even after a failed put.
          if (ownObject.Metadata?.["qivaya-probe"] !== runId || ownObject.Metadata?.sha256 !== digest) throw new Error("Ownership mismatch.");
          await send(DeleteObjectCommand);
        }
        result.cleanup.complete = (await head()) === null;
      } catch { result.cleanup.complete = false; }
    }
    client.destroy?.();
  }
  result.passed = Object.values(result.checks).every(Boolean) && result.cleanup.complete;
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.env.QIVAYA_STAGING_STORAGE_PROBE === "true") {
    try {
      const result = await verifyStagingStorage({ env: process.env });
      console.log(JSON.stringify(result));
      process.exitCode = result.passed ? 0 : 1;
    } catch { console.error("Staging storage verification refused: isolated Preview configuration required."); process.exitCode = 1; }
  }
}
