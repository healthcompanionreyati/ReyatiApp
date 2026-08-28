import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import ts from "typescript";

const recorded = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
const sources = Object.fromEntries(["lib/staging-auth", "proxy", "app/chatgpt-auth"].map(name => [name,
  ts.transpileModule(readFileSync(new URL(`../${name}.ts`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText,
]));

function fixture() {
  const inventory = structuredClone(recorded);
  inventory.vercel.origin = "https://qivaya-staging.vercel.app";
  inventory.clerk = { instanceId: "ins_synthetic", publishableKey: "pk_test_synthetic" };
  const env = {
    QIVAYA_ENVIRONMENT: "staging", VERCEL_ENV: "production",
    VERCEL_PROJECT_ID: inventory.vercel.projectId, VERCEL_ORG_ID: inventory.vercel.teamId,
    REYATI_APP_URL: inventory.vercel.origin,
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: inventory.clerk.publishableKey,
    CLERK_SECRET_KEY: "sk_test_not_a_real_secret",
  };
  return { inventory, env };
}

// Execute the actual guard/proxy/identity code with SDK and Next transport
// adapters only. No real credentials, JWT validation, network or database use.
function harness(env, inventory = recorded, signedIn = true, verified = true) {
  const cache = new Map();
  const calls = { headers: 0, auth: 0, middleware: 0 };
  let options;
  const clerk = {
    clerkMiddleware(handler, configure) {
      options = configure;
      return (request) => { calls.middleware++; return handler({}, request); };
    },
    async auth() { calls.auth++; return { userId: signedIn ? "user_staging_patient" : null }; },
    async currentUser() {
      return {
        primaryEmailAddressId: "email_synthetic", firstName: "Synthetic", lastName: "Patient",
        emailAddresses: [{ id: "email_synthetic", emailAddress: "patient@example.invalid",
          verification: { status: verified ? "verified" : "unverified" } }],
      };
    },
  };
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const exports = {};
    cache.set(name, exports);
    runInNewContext(sources[name], {
      exports, URL, process: { env },
      require(dependency) {
        if (dependency.endsWith("config/staging-resources.json")) return inventory;
        if (dependency.endsWith("lib/staging-auth")) return load("lib/staging-auth");
        if (dependency === "@clerk/nextjs/server") return clerk;
        if (dependency === "next/server") return { NextResponse: {
          next: () => new Response(null, { headers: { "x-test-next": "true" } }),
          json: (body, init) => Response.json(body, init),
          redirect: (url) => Response.redirect(url),
        } };
        if (dependency === "next/headers") return { headers: async () => {
          calls.headers++;
          return new Headers({ "oai-authenticated-user-id": "forged_header_subject",
            "oai-authenticated-user-email": "legacy@example.invalid" });
        } };
        if (dependency === "next/navigation") return { redirect: () => { throw new Error("Redirect"); } };
        throw new Error(`Unexpected dependency: ${dependency}`);
      },
    });
    return exports;
  }
  return { load, calls, options: (request) => options(request) };
}

function request(origin = "https://untrusted.invalid", path = "/provider") {
  const url = new URL(path, origin);
  return { url: url.href, nextUrl: url };
}

test("staging uses a recorded exact origin regardless of Vercel target label", () => {
  for (const target of ["production", "preview", "development"]) {
    const { env, inventory } = fixture(); env.VERCEL_ENV = target;
    const result = harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env);
    assert.equal(result.kind, "ready");
    assert.equal(result.origin, inventory.vercel.origin);
  }
});

test("known staging project cannot lose its guard by omitting or misspelling the marker", () => {
  for (const value of [undefined, "", "Staging", "production"]) {
    const { env, inventory } = fixture(); env.QIVAYA_ENVIRONMENT = value;
    assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked");
  }
});

test("missing or mismatched staging identity bindings fail closed", () => {
  for (const key of ["VERCEL_PROJECT_ID", "VERCEL_ORG_ID", "REYATI_APP_URL",
    "NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "CLERK_SECRET_KEY"]) {
    for (const value of [undefined, "", "wrong-binding"]) {
      const { env, inventory } = fixture(); env[key] = value;
      assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked", key);
    }
  }
  for (const [key, value] of [["CLERK_SECRET_KEY", "sk_live_do_not_expose"],
    ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "pk_test_other"]]) {
    const { env, inventory } = fixture(); env[key] = value;
    const state = harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env);
    assert.equal(state.kind, "blocked");
    assert.ok(!JSON.stringify(state).includes(value));
  }
});

test("origins reject production, wildcards, credentials, paths and lookalike suffixes", () => {
  for (const origin of ["https://qivaya.com", "https://www.qivaya.com", "https://reyati-app.vercel.app",
    "https://*.vercel.app", "http://qivaya-staging.vercel.app", "https://qivaya-staging.vercel.app/",
    "https://qivaya-staging.vercel.app/path", "https://qivaya-staging.vercel.app?query=1",
    "https://qivaya-staging.vercel.app#fragment", "https://user:secret@qivaya-staging.vercel.app",
    "https://qivaya-staging.vercel.app.evil.invalid", "not-an-origin"]) {
    const { env, inventory } = fixture(); inventory.vercel.origin = origin; env.REYATI_APP_URL = origin;
    assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked", origin);
  }
});

test("incomplete or production-pointing inventory cannot enable staging", () => {
  for (const alter of [
    i => { i.vercel.origin = null; }, i => { i.clerk.instanceId = null; },
    i => { i.clerk.publishableKey = null; }, i => { i.clerk.publishableKey = "pk_live_invalid"; },
    i => { i.environment = "production"; }, i => { i.productionProjectId = i.vercel.projectId; },
  ]) {
    const { env, inventory } = fixture(); alter(inventory);
    assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked");
  }
  const { env } = fixture();
  assert.equal(harness(env).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked");
});

test("production cannot opt into staging with a marker alone", () => {
  const { env, inventory } = fixture(); env.VERCEL_PROJECT_ID = inventory.productionProjectId;
  assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "blocked");
  delete env.QIVAYA_ENVIRONMENT;
  assert.equal(harness(env, inventory).load("lib/staging-auth").getStagingAuthState(env).kind, "not-staging");
});

test("actual proxy keeps production origins fixed, ignoring request hosts", () => {
  const env = { VERCEL_ENV: "production", CLERK_SECRET_KEY: "sk_live_fixture", NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_fixture" };
  const h = harness(env); h.load("proxy");
  assert.deepEqual([...h.options(request()).authorizedParties], ["https://qivaya.com", "https://www.qivaya.com"]);
});

test("actual staging proxy ignores request and deployment alias hosts", () => {
  const { env, inventory } = fixture();
  env.VERCEL_URL = "evil.invalid"; env.VERCEL_BRANCH_URL = "also-untrusted.invalid";
  const h = harness(env, inventory); h.load("proxy");
  assert.deepEqual([...h.options(request()).authorizedParties], [inventory.vercel.origin]);
});

test("existing non-staging development origin behavior is preserved", () => {
  const h = harness({ VERCEL_ENV: "development", VERCEL_URL: "preview.vercel.app" }); h.load("proxy");
  assert.deepEqual([...h.options(request("http://localhost:3000")).authorizedParties],
    ["http://localhost:3000", "https://preview.vercel.app"]);
});

test("incomplete staging proxy returns non-cacheable 503 without invoking Clerk", async () => {
  const { env, inventory } = fixture(); delete env.CLERK_SECRET_KEY;
  const h = harness(env, inventory);
  const response = await h.load("proxy").default(request());
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.deepEqual(await response.json(), { error: "Staging authentication is not configured." });
  assert.equal(h.calls.middleware, 0);
});

test("server identity refuses forged legacy headers even without proxy execution", async () => {
  for (const key of ["CLERK_SECRET_KEY", "QIVAYA_ENVIRONMENT", "REYATI_APP_URL"]) {
    const { env, inventory } = fixture(); delete env[key];
    const h = harness(env, inventory);
    assert.equal(await h.load("app/chatgpt-auth").getChatGPTUser(), null);
    assert.equal(h.calls.headers, 0);
    assert.equal(h.calls.auth, 0);
  }
});

test("ready staging uses Clerk's verified subject rather than legacy headers", async () => {
  const { env, inventory } = fixture(); const h = harness(env, inventory);
  const user = await h.load("app/chatgpt-auth").getChatGPTUser();
  assert.equal(user.provider, "clerk");
  assert.equal(user.userId, "user_staging_patient");
  assert.equal(h.calls.auth, 1);
  assert.equal(h.calls.headers, 0);
});

test("unsigned or unverified Clerk users cannot fall back to header identity", async () => {
  for (const [signedIn, verified] of [[false, true], [true, false]]) {
    const { env, inventory } = fixture(); const h = harness(env, inventory, signedIn, verified);
    assert.equal(await h.load("app/chatgpt-auth").getChatGPTUser(), null);
    assert.equal(h.calls.headers, 0);
  }
});

test("incomplete staging auth links stay on Clerk routes with safe return paths", () => {
  const { env, inventory } = fixture(); delete env.CLERK_SECRET_KEY;
  const api = harness(env, inventory).load("app/chatgpt-auth");
  assert.equal(api.chatGPTSignInPath("/provider/settings"), "/sign-in?redirect_url=%2Fprovider%2Fsettings");
  assert.equal(api.chatGPTSignOutPath("//evil.invalid"), "/sign-out?redirect_url=%2F");
});

test("non-staging Sites compatibility is preserved", async () => {
  const h = harness({});
  assert.equal((await h.load("proxy").default(request())).headers.get("x-test-next"), "true");
  const api = h.load("app/chatgpt-auth");
  assert.equal((await api.getChatGPTUser()).provider, "sites_chatgpt");
  assert.equal(api.chatGPTSignInPath("/provider"), "/signin-with-chatgpt?return_to=%2Fprovider");
});
