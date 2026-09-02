import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";
import * as releaseIdentity from "../lib/release-identity.mjs";
import { verifyProductionReadiness } from "../scripts/verify-production-readiness.mjs";

const sha = "abcdef01".repeat(5);
const otherSha = "12345678".repeat(5);
const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
const sources = Object.fromEntries(["app/api/health/route", "lib/staging-auth", "next.config"].map(name => [name,
  ts.transpileModule(readFileSync(new URL(`../${name}.ts`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText,
]));

function stagingEnv() {
  return {
    VERCEL: "1", VERCEL_ENV: "preview", QIVAYA_ENVIRONMENT: "staging",
    VERCEL_PROJECT_ID: inventory.vercel.projectId, VERCEL_ORG_ID: inventory.vercel.teamId,
    REYATI_APP_URL: inventory.vercel.origin,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: inventory.clerk.publishableKey,
    CLERK_SECRET_KEY: "sk_test_synthetic_not_a_secret", QIVAYA_BUILD_RELEASE: sha,
  };
}

// Execute the actual route, environment guard, release resolver and verifier.
// Only the transport/database adapters are synthetic; no hosted reads or writes.
function harness(env = stagingEnv(), options = {}) {
  const calls = { database: 0, catalog: 0, probes: 0, errors: [] };
  const schema = { users: { table: "users" }, providerProfiles: { table: "providers", id: "id" } };
  const fail = () => new Error("private query and credential must not reach health output");
  const db = { select: () => ({ from(table) {
    calls.probes++;
    if (table === schema.users) {
      return options.databaseFailure ? Promise.reject(fail()) : Promise.resolve([{ value: 0 }]);
    }
    return { where: () => options.pilotFailure ? Promise.reject(fail()) : Promise.resolve([{ value: options.profiles ?? 0 }]) };
  } }) };
  const cache = new Map();
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const exports = {}; cache.set(name, exports);
    runInNewContext(sources[name], { exports, URL, Response, process: { env }, require(dependency) {
      if (dependency.endsWith("release-identity.mjs")) return releaseIdentity;
      if (dependency.endsWith("config/staging-resources.json")) return inventory;
      if (dependency === "@/lib/staging-auth") return load("lib/staging-auth");
      if (dependency === "drizzle-orm") return { count: () => "count", like: () => "like" };
      if (dependency === "@/db/schema") return schema;
      if (dependency === "@/db") return { getDb: async () => {
        calls.database++; if (options.connectionFailure) throw fail(); return db;
      } };
      if (dependency === "@/lib/provider-catalog") return { getPublishedProviderCatalog: async () => {
        calls.catalog++; if (options.catalogFailure) throw fail(); return Array.from({ length: options.catalog ?? 0 }, () => ({}));
      } };
      if (dependency === "@/lib/observability") return { reportOperationalError: (event, _error, context) => calls.errors.push({ event, context }) };
      throw new Error(`Unexpected dependency: ${dependency}`);
    } });
    return exports;
  }
  return { calls, load, async run() {
    const response = await load("app/api/health/route").GET();
    return { response, body: await response.json() };
  } };
}

test("minimal pinned staging is operational while pilot readiness remains blocked", async () => {
  const { response, body } = await harness().run();
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(body.status, "ok");
  assert.equal(body.environment, "staging");
  assert.equal(body.operational.status, "ok");
  assert.equal(body.checks.database, "ok");
  assert.equal(body.pilotReadiness.status, "blocked");
  assert.equal(body.pilotReadiness.requiredForHealth, false);
  assert.equal(body.pilotReadiness.scope, "data-and-catalogue-only");
  assert.deepEqual(body.pilotReadiness.blockers, ["pilot_data_missing", "provider_catalog_empty"]);
  assert.equal(body.release, sha);
});

test("partial pilot data is reported as insufficient, not empty or ready", async () => {
  const { response, body } = await harness(stagingEnv(), { profiles: 1, catalog: 1 }).run();
  assert.equal(response.status, 200);
  assert.equal(body.checks.pilotData, "insufficient");
  assert.equal(body.checks.providerCatalog, "insufficient");
  assert.equal(body.pilotReadiness.status, "blocked");
});

test("only pinned staging gets operational-only HTTP health, regardless of Vercel target", async () => {
  for (const target of ["preview", "production", "development"]) {
    const { response, body } = await harness({ ...stagingEnv(), VERCEL_ENV: target }).run();
    assert.equal(response.status, 200);
    assert.equal(body.environment, "staging");
  }
  for (const target of ["production", "preview", "development"]) {
    const env = { VERCEL: "1", VERCEL_ENV: target, VERCEL_PROJECT_ID: inventory.productionProjectId, QIVAYA_BUILD_RELEASE: sha };
    const { response, body } = await harness(env).run();
    assert.equal(response.status, 503);
    assert.equal(body.operational.status, "ok");
    assert.equal(body.pilotReadiness.requiredForHealth, true);
  }
});

test("configuration mismatch cannot obtain a staging health pass or query a fallback DB", async () => {
  for (const override of [
    { QIVAYA_ENVIRONMENT: undefined }, { QIVAYA_ENVIRONMENT: "Staging" },
    { VERCEL_PROJECT_ID: inventory.productionProjectId }, { VERCEL_ORG_ID: "wrong" },
    { REYATI_APP_URL: "https://www.qivaya.com" }, { CLERK_SECRET_KEY: "sk_live_synthetic" },
  ]) {
    const h = harness({ ...stagingEnv(), ...override });
    const { response, body } = await h.run();
    assert.equal(response.status, 503);
    assert.equal(body.environment, "misconfigured");
    assert.equal(body.checks.configuration, "unavailable");
    assert.equal(body.checks.database, "not_checked");
    assert.equal(h.calls.database, 0);
    assert.equal(h.calls.catalog, 0);
  }
});

test("database connection failure fails closed without losing release metadata", async () => {
  const h = harness(stagingEnv(), { connectionFailure: true });
  const { response, body } = await h.run();
  assert.equal(response.status, 503);
  assert.equal(body.checks.database, "unavailable");
  assert.equal(body.checks.pilotData, "not_checked");
  assert.equal(body.pilotReadiness.status, "unavailable");
  assert.equal(body.release, sha);
  assert.equal(h.calls.catalog, 0);
  assert.doesNotMatch(JSON.stringify(body), /private|credential|sk_test|ins_|prj_/);
});

test("each real query failure remains 503 and retains the other probe results", async () => {
  for (const [failure, check] of [["databaseFailure", "database"], ["pilotFailure", "pilotData"], ["catalogFailure", "providerCatalog"]]) {
    const h = harness(stagingEnv(), { [failure]: true, profiles: 5, catalog: 5 });
    const { response, body } = await h.run();
    assert.equal(response.status, 503, failure);
    assert.equal(body.operational.status, "degraded");
    assert.equal(body.checks[check], "unavailable");
    for (const other of ["database", "pilotData", "providerCatalog"].filter(name => name !== check)) {
      assert.equal(body.checks[other], "ok");
    }
    assert.equal(h.calls.errors.length, 1);
    assert.doesNotMatch(JSON.stringify(body), /private query|credential/);
  }
});

test("complete production pilot still requires both unchanged five-provider thresholds", async () => {
  const env = { VERCEL: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: sha };
  for (const [profiles, catalog, expected] of [[5, 5, 200], [4, 5, 503], [5, 4, 503]]) {
    const { response, body } = await harness(env, { profiles, catalog }).run();
    assert.equal(response.status, expected);
    assert.equal(body.environment, "production");
    assert.equal(body.pilotReadiness.requiredForHealth, true);
  }
});

test("CLI build stamp survives absent runtime Git metadata and stays a full SHA", async () => {
  const build = harness({ VERCEL: "1", QIVAYA_RELEASE_SHA: sha }).load("next.config").default;
  assert.deepEqual(Object.keys(build.env), ["QIVAYA_BUILD_RELEASE"]);
  assert.equal(build.env.QIVAYA_BUILD_RELEASE, sha);
  const { response, body } = await harness({ ...stagingEnv(), QIVAYA_BUILD_RELEASE: build.env.QIVAYA_BUILD_RELEASE }).run();
  assert.equal(response.status, 200);
  assert.equal(body.release.length, 40);
  assert.equal(body.release, sha);
});

test("release inputs reject truncation, conflicting commits and malformed values without echoing them", () => {
  for (const value of [sha.slice(0, 7), ` ${sha}`, `${sha}\n`, "secret-token", "main"]) {
    assert.deepEqual(releaseIdentity.resolveReleaseIdentity({ gitCommit: value }), { release: "unknown", status: "unavailable" });
    assert.throws(() => releaseIdentity.getBuildRelease({ VERCEL: "1", QIVAYA_RELEASE_SHA: value }), /consistent full source Git SHA/);
  }
  assert.throws(() => releaseIdentity.getBuildRelease({ VERCEL: "1" }), /full source Git SHA/);
  assert.throws(() => releaseIdentity.getBuildRelease({ VERCEL: "1", VERCEL_GIT_COMMIT_SHA: sha, QIVAYA_RELEASE_SHA: otherSha }), /full source Git SHA/);
  assert.equal(releaseIdentity.getBuildRelease({ VERCEL: "1", VERCEL_GIT_COMMIT_SHA: sha.toUpperCase(), QIVAYA_RELEASE_SHA: sha }), sha);
});

test("staging cannot report healthy with an absent, truncated or conflicting runtime identity", async () => {
  for (const override of [
    { QIVAYA_BUILD_RELEASE: undefined }, { QIVAYA_BUILD_RELEASE: "local" },
    { QIVAYA_BUILD_RELEASE: sha.slice(0, 7) }, { VERCEL_GIT_COMMIT_SHA: otherSha },
  ]) {
    const { response, body } = await harness({ ...stagingEnv(), ...override }).run();
    assert.equal(response.status, 503);
    assert.equal(body.operational.status, "ok");
    assert.notEqual(body.checks.release, "ok");
  }
});

test("unhosted development retains a truthful local identity without a fabricated commit", async () => {
  assert.equal(releaseIdentity.getBuildRelease({}), "local");
  const { response, body } = await harness({}, { profiles: 5, catalog: 5 }).run();
  assert.equal(response.status, 200);
  assert.equal(body.environment, "local");
  assert.equal(body.release, "local");
});

async function productionVerdict(body) {
  return verifyProductionReadiness({
    baseUrl: "https://www.qivaya.com", expectedRelease: sha, retries: 0,
    checks: [{ name: "health", path: "/api/health", kind: "health" }],
    fetchImpl: async () => Response.json(body, { headers: {
      "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin", "Strict-Transport-Security": "max-age=63072000",
    } }),
  });
}

test("production verifier never accepts staging HTTP 200, with missing or complete pilot fixtures", async () => {
  for (const options of [{}, { profiles: 5, catalog: 5 }]) {
    const { body } = await harness(stagingEnv(), options).run();
    assert.equal(body.status, "ok");
    assert.equal((await productionVerdict(body)).passed, false);
  }
});

test("production verifier accepts the new production contract and rejects contradictory readiness", async () => {
  const { body } = await harness({ VERCEL: "1", VERCEL_ENV: "production", VERCEL_GIT_COMMIT_SHA: sha }, { profiles: 5, catalog: 5 }).run();
  assert.equal((await productionVerdict(body)).passed, true);
  for (const change of [
    { pilotReadiness: { ...body.pilotReadiness, status: "blocked" } },
    { pilotReadiness: { ...body.pilotReadiness, blockers: ["missing"] } },
    { pilotReadiness: { ...body.pilotReadiness, requiredForHealth: false } },
    { pilotReadiness: null }, { operational: { status: "degraded" } },
    { checks: { ...body.checks, configuration: "unavailable" } },
    { checks: { ...body.checks, release: "unavailable" } },
  ]) assert.equal((await productionVerdict({ ...body, ...change })).passed, false);
});
