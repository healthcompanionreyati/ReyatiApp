import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { Miniflare, Log, LogLevel, convertV4MiniflareOptions } from "miniflare";
import { drizzle } from "drizzle-orm/d1";
import { sql } from "drizzle-orm";
import ts from "typescript";
import { getStagingDatabaseState, isStagingGatewayOrigin } from "../lib/staging-gateway-config.mjs";

const root = new URL("../", import.meta.url);
const inventory = JSON.parse(readFileSync(new URL("config/staging-resources.json", root), "utf8"));
const config = JSON.parse(readFileSync(new URL("workers/staging-d1/wrangler.jsonc", root), "utf8"));
const token = "b".repeat(64); // Public synthetic fixture, not a credential.
const origin = "https://qivaya-staging-d1.fixture.workers.dev";
const require = createRequire(import.meta.url);
let mf;
let calls = 0;
let Gateway;
let workerScript;

function runtime(overrides = {}) {
  // Miniflare 5 retains the official converter for this single-worker fixture.
  // Keep all bindings synthetic and persistence disabled across the conversion.
  return new Miniflare(convertV4MiniflareOptions({ script: workerScript, modules: true,
    compatibilityDate: config.compatibility_date, compatibilityFlags: config.compatibility_flags,
    bindings: { ...config.vars, QIVAYA_STAGING_D1_TOKEN: token, ...overrides },
    d1Databases: { DB: "local-synthetic-gateway" }, d1Persist: false, log: new Log(LogLevel.NONE) }));
}

function load(name, overrides = {}) {
  const code = ts.transpileModule(readFileSync(new URL(name + ".ts", root), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const exports = {};
  runInNewContext(code, {
    exports, URL, Response, Request, TextEncoder, TextDecoder, AbortController, setTimeout, clearTimeout,
    fetch: async (url, init) => { calls++; assert.equal(init.redirect, "error"); return mf.dispatchFetch(url, init); },
    require(dependency) {
      if (dependency in overrides) return overrides[dependency];
      if (dependency === "../lib/bounded-json") return load("lib/bounded-json");
      if (dependency === "../lib/staging-gateway-config.mjs") return { isStagingGatewayOrigin };
      return require(dependency);
    }, ...overrides.globals,
  });
  return exports;
}

before(async () => {
  const bundle = await build({ entryPoints: [fileURLToPath(new URL("workers/staging-d1/index.ts", root))],
    bundle: true, write: false, format: "esm", platform: "browser", external: ["node:crypto"] });
  workerScript = bundle.outputFiles[0].text;
  mf = runtime();
  const db = await mf.getD1Database("DB");
  await db.prepare("CREATE TABLE synthetic (id INTEGER PRIMARY KEY, name TEXT UNIQUE, active INTEGER)").run();
  Gateway = load("db/staging-gateway").StagingGatewayDatabase;
});
after(async () => { await mf?.dispose(); });

function request(path = "/query", payload = { sql: "SELECT 1", params: [] }, extra = {}) {
  return mf.dispatchFetch(origin + path, { method: "POST", body: JSON.stringify(payload),
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...extra } });
}
const client = () => new Gateway(origin, token, inventory.cloudflare.databaseId);

test("gateway config pins the sole D1 binding and contains no production or account credentials", () => {
  assert.equal(config.d1_databases.length, 1);
  assert.equal(config.d1_databases[0].database_id, inventory.cloudflare.databaseId);
  assert.notEqual(config.d1_databases[0].database_id, inventory.productionDatabaseId);
  assert.deepEqual(config.secrets.required, ["QIVAYA_STAGING_D1_TOKEN"]);
  assert.equal(config.routes, undefined);
  assert.equal(config.r2_buckets, undefined);
  assert.equal(config.triggers, undefined);
  assert.equal(config.preview_urls, false);
  assert.equal(config.observability.logs.invocation_logs, false);
});

test("unauthenticated, incorrect and browser-origin requests cannot execute", async () => {
  for (const [extra, status] of [[{ Authorization: "" }, 401], [{ Authorization: `Bearer ${"c".repeat(64)}` }, 401],
    [{ Origin: "https://www.qivaya.com" }, 403]]) {
    const r = await request("/query", undefined, extra);
    assert.equal(r.status, status);
    assert.equal(r.headers.get("access-control-allow-origin"), null);
    assert.equal(r.headers.get("cache-control"), "no-store");
  }
});

test("unknown paths, database selection, methods and content types fail closed", async () => {
  assert.equal((await request("/query?database_id=" + inventory.productionDatabaseId)).status, 404);
  assert.equal((await request("/exec")).status, 404);
  assert.equal((await mf.dispatchFetch(origin + "/query")).status, 405);
  assert.equal((await request("/query", undefined, { "Content-Type": "text/plain" })).status, 415);
  assert.equal((await request("/query", { sql: "SELECT 1", params: [], databaseId: inventory.productionDatabaseId })).status, 400);
});

test("invalid statements, batches and bounded bodies are rejected before D1", async () => {
  for (const payload of [null, {}, { sql: "", params: [] }, { sql: "SELECT ?", params: [{}] },
    { sql: "SELECT 1", params: Array(101).fill(1) }, { sql: "x".repeat(32769), params: [] },
    { batch: [] }, { batch: Array(51).fill({ sql: "SELECT 1", params: [] }) },
    { sql: "SELECT ?", params: ["x".repeat(262144)] }]) {
    assert.equal((await request("/query", payload)).status, 400);
  }
  assert.equal((await request("/raw", { batch: [{ sql: "SELECT 1", params: [] }] })).status, 400);
});

test("typed adapter performs prepared writes, booleans, first, all and ordered raw projections", async () => {
  const db = client();
  assert.equal((await db.prepare("INSERT INTO synthetic VALUES (?, ?, ?)").bind(1, "Synthetic Patient", true).run()).success, true);
  assert.equal(await db.prepare("SELECT active FROM synthetic WHERE id=?").bind(1).first("active"), 1);
  assert.equal(await db.prepare("SELECT id FROM synthetic WHERE id=999").first(), null);
  const raw = await db.prepare("SELECT name AS value, id AS value FROM synthetic WHERE id=1").raw({ columnNames: true });
  assert.deepEqual(JSON.parse(JSON.stringify(raw)), [["value", "value"], ["Synthetic Patient", 1]]);
  const orm = drizzle(db);
  assert.deepEqual(JSON.parse(JSON.stringify(await orm.values(sql`SELECT name, active FROM synthetic WHERE id=1`))), [["Synthetic Patient", 1]]);
});

test("batch writes are atomic, and foreign-client statements cannot be submitted", async () => {
  const db = client();
  await db.batch([db.prepare("INSERT INTO synthetic VALUES (2, 'Second', 1)"), db.prepare("INSERT INTO synthetic VALUES (3, 'Third', 1)")]);
  await assert.rejects(db.batch([db.prepare("INSERT INTO synthetic VALUES (4, 'Fourth', 1)"), db.prepare("INSERT INTO synthetic VALUES (5, 'Third', 1)")]));
  assert.equal(await db.prepare("SELECT id FROM synthetic WHERE id=4").first(), null);
  await assert.rejects(db.batch([client().prepare("SELECT 1")]));
});

test("database errors are generic and a failed write is not retried", async () => {
  const start = calls;
  await assert.rejects(client().prepare("SELECT secret_name FROM nonexistent_sensitive_table").all(), error => {
    assert.doesNotMatch(error.message, /secret_name|nonexistent_sensitive_table|bbbbbbbb/);
    return true;
  });
  assert.equal(calls - start, 1);
});

test("unsupported exports, sessions and exec never reach the network", async () => {
  const start = calls;
  await assert.rejects(client().dump());
  await assert.rejects(client().exec("DELETE FROM synthetic"));
  assert.throws(() => client().withSession());
  assert.equal(calls, start);
});

test("adapter rejects unexpected response identity, malformed envelopes and redirected failures", async () => {
  for (const fake of [
    () => Response.json({ success: true, databaseId: inventory.productionDatabaseId, result: [] }),
    () => Response.json({ success: true, databaseId: inventory.cloudflare.databaseId, result: [{}] }),
    () => new Response("not-json"),
    () => new Response(null, { status: 302, headers: { Location: "https://example.invalid" } }),
    () => { throw new Error("secret transport detail"); },
  ]) {
    const C = load("db/staging-gateway", { globals: { fetch: fake } }).StagingGatewayDatabase;
    await assert.rejects(new C(origin, token, inventory.cloudflare.databaseId).prepare("SELECT 1").all(), /Staging database request failed/);
  }
});

test("bounded JSON rejects streamed excess independently of Content-Length", async () => {
  const { readBoundedJson } = load("lib/bounded-json");
  await assert.rejects(readBoundedJson(new Response("123456").body, 5));
  assert.equal(await readBoundedJson(new Response("12345").body, 5), 12345);
});

test("staging DB guard pins configuration and refuses account-wide credentials or fallback", async () => {
  const i = structuredClone(inventory); i.cloudflare.gatewayOrigin = origin;
  const env = { QIVAYA_ENVIRONMENT: "staging", VERCEL_PROJECT_ID: i.vercel.projectId, VERCEL_ORG_ID: i.vercel.teamId,
    CLOUDFLARE_ACCOUNT_ID: i.cloudflare.accountId, CLOUDFLARE_D1_DATABASE_ID: i.cloudflare.databaseId,
    QIVAYA_STAGING_D1_URL: origin, QIVAYA_STAGING_D1_TOKEN: token };
  assert.equal(getStagingDatabaseState(env, i).kind, "ready");
  for (const key of Object.keys(env)) {
    const broken = { ...env }; delete broken[key];
    assert.equal(getStagingDatabaseState(broken, i).kind, "blocked", key);
  }
  for (const key of ["CLOUDFLARE_D1_API_TOKEN", "CLOUDFLARE_API_TOKEN", "CLOUDFLARE_API_KEY"]) {
    assert.equal(getStagingDatabaseState({ ...env, [key]: "forbidden" }, i).kind, "blocked");
  }
  assert.equal(getStagingDatabaseState({}, i).kind, "not-staging");
  assert.equal(getStagingDatabaseState({ QIVAYA_STAGING_D1_URL: origin }, i).kind, "blocked");
  let bindingTouched = false;
  const runtime = { ...env, QIVAYA_STAGING_D1_TOKEN: undefined, get DB() { bindingTouched = true; throw new Error("must not use binding"); } };
  const overrides = {
    "@/lib/runtime-env": { getRuntimeEnv: async () => runtime },
    "@/lib/staging-gateway-config.mjs": { getStagingDatabaseState },
    "../config/staging-resources.json": i,
    "./staging-gateway": { StagingGatewayDatabase: Gateway }, "./d1-rest": {},
  };
  const source = readFileSync(new URL("db/index.ts", root), "utf8");
  for (const [, path] of source.matchAll(/from "(\.\/[^\"]*schema)"/g)) overrides[path] = {};
  await assert.rejects(load("db/index", overrides).getDb(), /Staging database configuration is unavailable/);
  assert.equal(bindingTouched, false);
});

test("gateway allowlist rejects aliases, credentials, queries, ports and lookalike domains", () => {
  for (const bad of ["http://qivaya-staging-d1.fixture.workers.dev", origin + "/", origin + "?x=1", origin + ":444",
    "https://qivaya-staging-d1.fixture.workers.dev.evil.invalid", "https://qivaya-production-d1.fixture.workers.dev", "https://user:pass@qivaya-staging-d1.fixture.workers.dev"]) {
    assert.equal(isStagingGatewayOrigin(bad), false, bad);
    assert.throws(() => new Gateway(bad, token, inventory.cloudflare.databaseId));
  }
});

test("Worker refuses incomplete secrets, production markers and a mismatched database identity", async () => {
  for (const broken of [{ QIVAYA_STAGING_D1_TOKEN: "" }, { QIVAYA_STAGING_D1_TOKEN: "invalid" },
    { QIVAYA_ENVIRONMENT: "production" }, { STAGING_DATABASE_ID: inventory.productionDatabaseId }]) {
    const isolated = runtime(broken);
    try {
      const response = await isolated.dispatchFetch(origin + "/query", { method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ sql: "SELECT 1", params: [] }) });
      assert.equal(response.status, 503);
      assert.deepEqual(await response.json(), { success: false, code: "gateway_not_configured" });
    } finally { await isolated.dispose(); }
  }
});
