import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "node:http";
import { roleJourneys, verifyAuthenticatedJourneys } from "../scripts/verify-authenticated-journeys.mjs";
import { apiBodies, healthyResponse, sessions } from "./fixtures/journey-response.mjs";

test("authenticated verifier covers patient, provider, and admin with read-only requests", async () => {
  const observed = [];
  const result = await verifyAuthenticatedJourneys({
    baseUrl: "http://localhost:3000",
    sessions,
    fetchImpl: async (url, init) => {
      observed.push({ url: String(url), method: init.method, cookie: init.headers.Cookie });
      assert.equal(init.redirect, "manual");
      return healthyResponse(url, init);
    },
  });

  assert.equal(result.passed, true);
  assert.equal(result.summary.rolesPassed, 3);
  assert.equal(result.summary.checks, Object.values(roleJourneys).flat().length);
  assert.equal(observed.every((request) => request.method === "GET"), true);
  assert.equal(JSON.stringify(result).includes("secret"), false);
  assert.doesNotMatch(JSON.stringify(result), /synthetic-private-id|synthetic-provider-id|role=patient/);
  assert.equal(result.visualAcceptanceVerified, false);
});

test("authenticated verifier fails closed when a role session is absent", async () => {
  const result = await verifyAuthenticatedJourneys({
    baseUrl: "http://localhost:3000",
    sessions: { ...sessions, provider: "" },
    fetchImpl: healthyResponse,
  });

  assert.equal(result.passed, false);
  assert.equal(result.roles.find((role) => role.role === "provider")?.reason, "session_not_configured");
});

const verify = (fetchImpl, overrides = {}) => verifyAuthenticatedJourneys({ baseUrl: "http://localhost:3000", sessions, fetchImpl, ...overrides });
const checkNamed = (result, name) => result.roles.flatMap((role) => role.checks).find((check) => check.name === name);

test("sign-in shells, branded 404s, malformed JSON, and 200 error envelopes cannot pass", async () => {
  for (const [path, body, expected] of [
    ["/wallet", "<title>Sign in · Qivaya</title>", "sign_in_page_rendered"],
    ["/wallet", "<title>Qivaya</title><main>Page not found</main>", "not_found_page_rendered"],
    ["/api/me", "{broken", "invalid_json_payload"],
    ["/api/me", "{}", "invalid_api_contract"],
    ["/api/me", '{"error":"private-error-details"}', "api_error_payload"],
    ["/api/me", "null", "invalid_json_payload"],
  ]) {
    const result = await verify((url, init) => new URL(url).pathname === path
      ? new Response(body, { headers: { "Content-Type": path.startsWith("/api/") ? "application/json" : "text/html", "Cache-Control": "no-store" } })
      : healthyResponse(url, init));
    assert.equal(result.passed, false);
    assert.ok(result.roles.flatMap((role) => role.checks).some((check) => check.reason === expected));
    assert.doesNotMatch(JSON.stringify(result), /private-error-details/);
  }
});

test("setup requires a verified profile and matching active organization scope", async () => {
  for (const [data, expected] of [
    [{ profile: null, memberships: [], canManage: false }, "provider_profile_not_verified"],
    [{ ...apiBodies["/api/provider/setup"].data, canManage: false }, "provider_membership_missing"],
    [{ ...apiBodies["/api/provider/setup"].data, memberships: [{ organizationId: "another-org", role: "practitioner" }] }, "provider_membership_missing"],
  ]) {
    const result = await verify((url, init) => new URL(url).pathname === "/api/provider/setup"
      ? Response.json({ data }, { headers: { "Cache-Control": "private, no-store" } }) : healthyResponse(url, init));
    assert.equal(checkNamed(result, "provider-setup").reason, expected);
  }
});

test("admin sessions cannot masquerade as patient/provider least-privilege evidence", async () => {
  const result = await verify(healthyResponse, { sessions: { patient: sessions.admin, provider: sessions.admin, admin: sessions.admin } });
  assert.equal(result.passed, false);
  assert.equal(checkNamed(result, "patient-cannot-read-admin").reason, "role_isolation_failed");
  assert.equal(checkNamed(result, "provider-cannot-read-admin").reason, "role_isolation_failed");
});

test("redirects are not followed and protected API responses cannot be publicly cached", async () => {
  for (const [response, expected] of [
    [new Response("", { status: 302, headers: { Location: "https://outside.invalid/?token=secret" } }), "authentication_redirect"],
    [Response.json(apiBodies["/api/me"], { headers: { "Cache-Control": "public, max-age=600" } }), "private_api_cache_control_invalid"],
    [new Response(null, { status: 204 }), "unexpected_success_status"],
  ]) {
    const result = await verify((url, init) => new URL(url).pathname === "/api/me" ? response : healthyResponse(url, init));
    assert.equal(checkNamed(result, "patient-identity").reason, expected);
    assert.doesNotMatch(JSON.stringify(result), /token=secret/);
  }
});

test("rejects unsafe origins before requests and malformed sessions without sending them", async () => {
  for (const baseUrl of ["https://user:secret@www.qivaya.com", "http://www.qivaya.com", "https://www.qivaya.com?token=secret", "ftp://localhost", "https://www.qivaya.com/path", "https://www.qivaya.com/#secret"]) {
    let calls = 0;
    await assert.rejects(verify(() => { calls++; }, { baseUrl }), (error) => !error.message.includes("secret"));
    assert.equal(calls, 0);
  }
  for (const provider of ["  ", null, 123, "cookie=value\r\nInjected: value"]) {
    const result = await verify(healthyResponse, { sessions: { ...sessions, provider } });
    assert.equal(result.roles.find((role) => role.role === "provider").reason, "session_not_configured");
  }
});

test("oversized bodies and timeouts fail without logging body or exception details", async () => {
  for (const [fetchImpl, reason] of [
    [() => new Response("private-body", { headers: { "Content-Type": "text/html", "Content-Length": String(5 * 1024 * 1024) } }), "response_too_large"],
    [() => { throw new DOMException("private-session", "TimeoutError"); }, "request_timeout"],
  ]) {
    const result = await verify(fetchImpl);
    assert.equal(result.roles[0].checks[0].reason, reason);
    assert.doesNotMatch(JSON.stringify(result), /private-body|private-session/);
  }
});

test("real HTTP transport preserves role cookies and enforces the complete matrix", async (t) => {
  const server = createServer(async (request, response) => {
    assert.equal(request.method, "GET");
    const result = healthyResponse(`http://localhost${request.url}`, { headers: { Cookie: request.headers.cookie } });
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(await result.text());
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  const result = await verify(globalThis.fetch, { baseUrl: `http://127.0.0.1:${server.address().port}` });
  assert.equal(result.passed, true);
});

test("authenticated verifier reports authorization failures without response bodies", async () => {
  const result = await verifyAuthenticatedJourneys({
    baseUrl: "http://localhost:3000",
    sessions: { patient: "p=secret", provider: "v=secret", admin: "a=secret" },
    fetchImpl: async () => new Response('{"private":"do-not-log"}', { status: 403, headers: { "Content-Type": "application/json" } }),
  });

  assert.equal(result.passed, false);
  assert.equal(result.roles[0].checks[0].reason, "http_403");
  assert.equal(JSON.stringify(result).includes("do-not-log"), false);
});
