import { createHmac, randomUUID, webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { drizzle } from "drizzle-orm/d1";

const require = createRequire(import.meta.url);
const projectRoot = new URL("../../", import.meta.url);
const journal = JSON.parse(readFileSync(new URL("drizzle/meta/_journal.json", projectRoot), "utf8"));
const migrations = journal.entries.map(({ tag }) => {
  if (!/^\d{4}_[a-z0-9_]+$/.test(tag)) throw new Error("Unexpected migration name");
  return readFileSync(new URL(`drizzle/${tag}.sql`, projectRoot), "utf8");
});

const modules = new Set([
  "db/schema",
  "lib/authorization",
  "lib/document-deletion",
  "lib/document-lifecycle",
  "lib/document-retention-safety",
  "lib/document-scan-polling",
  "lib/document-scan-recovery",
  "lib/document-scanning",
  "lib/document-upload",
  "lib/document-upload-cleanup",
  "lib/medical-documents",
]);

const compiled = new Map([...modules].map((name) => [name, ts.transpileModule(
  readFileSync(new URL(`${name}.ts`, projectRoot), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText]));

function d1Adapter(sqlite) {
  function prepare(sql, values = []) {
    return {
      bind(...next) { return prepare(sql, next); },
      async raw() {
        const query = /^select\b/i.test(sql.trim()) ? `select * from (${sql})` : sql;
        return sqlite.prepare(query).all(...values).map((row) => Object.values(row));
      },
      execute() {
        const statement = sqlite.prepare(sql);
        if (/^select\b|\breturning\b/i.test(sql.trim())) {
          return { success: true, results: statement.all(...values), meta: { changes: 0 } };
        }
        const result = statement.run(...values);
        return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
      },
      async all() { return this.execute(); },
      async run() { return this.execute(); },
    };
  }
  return {
    prepare,
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

function bytes(value) {
  if (value instanceof Uint8Array) return new Uint8Array(value);
  if (value instanceof ArrayBuffer) return new Uint8Array(value.slice(0));
  throw new Error("The isolated document fixture accepts byte arrays only");
}

export function signedInvocation(prefix, rawBody, secret, runId = `synthetic-${prefix}-${randomUUID()}`) {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = createHmac("sha256", secret).update(`${runId}.${timestamp}.${rawBody}`).digest("base64");
  return new Headers({
    [`x-reyati-${prefix}-run-id`]: runId,
    [`x-reyati-${prefix}-timestamp`]: timestamp,
    [`x-reyati-${prefix}-signature`]: signature,
  });
}

export async function documentLifecycleDatabase(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const migration of migrations) sqlite.exec(migration);
  const db = drizzle(d1Adapter(sqlite));
  const objects = new Map();
  const scanPlans = new Map();
  const secrets = {
    cleanup: "synthetic-cleanup-secret-32-bytes-minimum-value",
    "scan-poll": "synthetic-poll-secret-32-bytes-minimum-value",
    "scan-recovery": "synthetic-recovery-secret-32-bytes-minimum-value",
    deletion: "synthetic-deletion-secret-32-bytes-minimum-value",
  };
  const foundationFlags = {
    medicalDocumentUploads: true,
    documentScanDispatch: true,
    documentScanPolling: true,
    documentUploadCleanup: true,
    documentScanRecovery: true,
    documentDeletionProcessor: true,
    documentScanCallbacks: false,
    privateDocumentDelivery: false,
  };
  const storage = {
    async protectedDocumentStorageConfigured() { return true; },
    createPrivateDocumentObjectKey(now = new Date(), id = randomUUID()) {
      return `documents/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${id}`;
    },
    async stagePrivateDocumentObject(input) {
      if (objects.has(input.objectKey)) throw new Error("Object already exists");
      const body = bytes(input.body);
      objects.set(input.objectKey, { body, size: body.byteLength, contentType: input.contentType, checksumSha256: input.checksumSha256, quarantined: false });
      return { size: body.byteLength, etag: `synthetic-${input.checksumSha256.slice(0, 12)}` };
    },
    async inspectPrivateDocumentObject(key) {
      const object = objects.get(key);
      return object && !object.quarantined ? { size: object.size, etag: "synthetic", uploaded: new Date(), contentType: object.contentType } : null;
    },
    async quarantinePrivateDocumentObject(key) {
      const object = objects.get(key);
      if (!object) return { quarantined: false };
      if (object.quarantined) return { quarantined: true, duplicate: true };
      object.quarantined = true;
      return { quarantined: true, duplicate: false };
    },
    async deletePrivateDocumentObject(key) {
      objects.delete(key);
      return { deleted: true };
    },
  };
  class DocumentScannerProviderError extends Error {
    constructor(code, retryable) { super(code); this.name = "DocumentScannerProviderError"; this.code = code; this.retryable = retryable; }
  }
  const scanner = {
    DocumentScannerProviderError,
    async privateDocumentScannerConfigured() { return true; },
    async dispatchPrivateDocumentScan({ documentId }) {
      const providerReference = `synthetic-scan-${documentId}`;
      if (!scanPlans.has(providerReference)) scanPlans.set(providerReference, [{ state: "pending" }]);
      return { provider: "opswat_metadefender_cloud", providerReference };
    },
    async pollPrivateDocumentScan(providerReference) {
      const plan = scanPlans.get(providerReference) ?? [{ state: "pending" }];
      const result = plan.length > 1 ? plan.shift() : plan[0];
      if (result instanceof Error) throw result;
      return result;
    },
  };
  const runtimeEnv = {
    DOCUMENT_CLEANUP_SIGNING_SECRET: secrets.cleanup,
    DOCUMENT_SCAN_POLL_SIGNING_SECRET: secrets["scan-poll"],
    DOCUMENT_SCAN_RECOVERY_SIGNING_SECRET: secrets["scan-recovery"],
    DOCUMENT_DELETION_SIGNING_SECRET: secrets.deletion,
  };
  const cache = new Map();
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    if (!modules.has(name)) throw new Error(`Unexpected document module: ${name}`);
    const exports = {};
    cache.set(name, exports);
    runInNewContext(compiled.get(name), {
      exports,
      require(dependency) {
        if (dependency === "@/db") return { getDb: async () => db };
        if (dependency === "@/lib/document-storage") return storage;
        if (dependency === "@/lib/document-scanner-opswat") return scanner;
        if (dependency === "@/lib/foundation-flags") return { foundationFlags };
        if (dependency === "@/lib/runtime-env") return { getRuntimeEnv: async () => runtimeEnv };
        if (dependency === "@/lib/legal-hold-operations") return { hasActiveDocumentLegalHold: async () => false };
        if (dependency.startsWith("@/")) return load(dependency.slice(2));
        if (dependency === "drizzle-orm" || dependency === "drizzle-orm/sqlite-core") return require(dependency);
        throw new Error(`Unexpected document dependency: ${dependency}`);
      },
      ArrayBuffer, atob, btoa, Date, Error, Headers, JSON, Math, Number, Object, Promise, RangeError, Response,
      TextDecoder, TextEncoder, TypeError, Uint8Array,
      crypto: { randomUUID, subtle: webcrypto.subtle },
      fetch() { throw new Error("Network is forbidden in the document lifecycle fixture"); },
    }, { filename: `${name}.ts` });
    return exports;
  }
  const schema = load("db/schema");
  const now = new Date();
  await db.insert(schema.users).values({
    id: "synthetic-patient", authUserId: "synthetic:document-patient", email: "document-patient@example.invalid",
    displayName: "SYNTHETIC DOCUMENT PATIENT", status: "active", createdAt: now, updatedAt: now,
  });
  return {
    db, schema, sqlite, objects, scanPlans, scanner, secrets, load,
    setScanPlan(reference, plan) { scanPlans.set(reference, [...plan]); },
    sign(prefix, rawBody, runId) { return signedInvocation(prefix, rawBody, secrets[prefix], runId); },
  };
}
