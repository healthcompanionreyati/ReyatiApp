import assert from "node:assert/strict";
import test from "node:test";
import { verifyStagingRoleAcceptance } from "../scripts/verify-staging-role-acceptance.mjs";
import { stagingActorEmails } from "../scripts/staging-role-fixture.mjs";
import { healthyResponse } from "./fixtures/journey-response.mjs";

const credentials = { clerkTestKey: "sk_test_" + "a".repeat(32), automationBypass: "b".repeat(32) };
const issuer = "https://safe-pipefish-8973.clerk.accounts.dev";
function environment({ extraUser = false, failSession = false, wrongIssuer = false, failRevoke = false, missingOrigin = false, wrongInstance = false, expired = false } = {}) {
  const calls = [];
  let nextClient = 0;
  const roles = Object.keys(stagingActorEmails);
  const users = Object.entries(stagingActorEmails).map(([role, email]) => ({
    id: `user_${role}`, primary_email_address_id: role,
    email_addresses: [{ id: role, email_address: email, verification: { status: "verified" } }],
  }));
  if (extraUser) users.push({ id: "user_other" });
  return { calls, fetchImpl: async (value, options) => {
    const url = new URL(value);
    calls.push({ origin: url.origin, path: url.pathname, method: options.method });
    if (url.origin === "https://api.clerk.com") {
      assert.equal(options.headers.Authorization, `Bearer ${credentials.clerkTestKey}`);
      assert.equal(options.redirect, "error");
      if (url.pathname === "/v1/users") return Response.json(users);
      if (url.pathname === "/v1/sign_in_tokens") {
        const role = JSON.parse(options.body).user_id.replace("user_", "");
        assert.equal(JSON.parse(options.body).expires_in_seconds, 60);
        if (failSession && role === "provider") return new Response("sensitive-error", { status: 500 });
        return Response.json({ id: `sit_${role}`, token: `ticket_${role}` });
      }
      if (url.pathname.endsWith("/revoke")) return Response.json({}, { status: failRevoke ? 500 : 200 });
      assert.fail("No backend-created sessions or tokens permitted");
    }
    if (url.origin === issuer) {
      assert.equal(options.headers.Origin, "https://qivaya-staging-preview.vercel.app");
      assert.equal(options.headers.Authorization, undefined);
      assert.equal(options.redirect, "error");
      if (url.pathname === "/v1/dev_browser") {
        const role = roles[nextClient++];
        return Response.json({ instance_id: wrongInstance ? "ins_wrong" : "ins_3IYRI7bmyV7od1wyo0sf3K8Hn6C", client_id: null, token: `dev_${role}` });
      }
      const role = url.searchParams.get("__dev_session").replace("dev_", "");
      const client = { id: `client_${role}`, sessions: [{ id: `sess_${role}`, user: { id: `user_${role}` }, status: "active" }] };
      if (url.pathname === "/v1/client/sign_ins") {
        assert.equal(new URLSearchParams(options.body).get("strategy"), "ticket");
        return Response.json({ response: { status: "complete", created_session_id: `sess_${role}` }, client });
      }
      if (url.pathname === "/v1/client") return Response.json({ response: client });
      assert.ok(url.pathname.endsWith("/tokens"));
      const now = Math.floor(Date.now() / 1000) - (expired ? 120 : 0);
      const claims = { iss: wrongIssuer ? "https://wrong.example" : issuer, sub: `user_${role}`, sid: `sess_${role}`, iat: now, exp: now + 60, ...(missingOrigin ? {} : { azp: "https://qivaya-staging-preview.vercel.app" }) };
      return Response.json({ jwt: "test." + Buffer.from(JSON.stringify(claims)).toString("base64url") + ".test" });
    }
    assert.equal(url.origin, "https://qivaya-staging-preview.vercel.app");
    assert.equal(options.method, "GET");
    assert.equal(options.headers.has("Cookie"), false);
    assert.equal(options.headers.get("x-vercel-protection-bypass"), credentials.automationBypass);
    const role = JSON.parse(Buffer.from(options.headers.get("Authorization").split(".")[1], "base64url").toString()).sub.replace("user_", "");
    return healthyResponse(url, { headers: { Cookie: `role=${role}` } });
  } };
}
test("uses three test sessions for all 22 transport contracts and revokes only those sessions", async () => {
  const env = environment();
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, true);
  assert.equal(result.summary.checksPassed, 22);
  assert.deepEqual(result.sessionCleanup, { created: 3, revoked: 3, complete: true });
  assert.equal(env.calls.filter(c => c.path.endsWith("/tokens")).length, 25);
  assert.doesNotMatch(JSON.stringify(result), /sk_test_|sess_|user_patient|sensitive-error/);
});
test("production keys and malformed automation credentials fail before network access", async () => {
  for (const override of [{ clerkTestKey: "sk_live_" + "a".repeat(32) }, { automationBypass: "bad\r\nvalue" }]) {
    const env = environment();
    await assert.rejects(verifyStagingRoleAcceptance({ ...credentials, ...override, fetchImpl: env.fetchImpl }));
    assert.equal(env.calls.length, 0);
  }
});
test("unexpected users prevent session creation", async () => {
  const env = environment({ extraUser: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(env.calls.length, 1);
});
test("partial session setup is cleaned up without retries or sensitive errors", async () => {
  const env = environment({ failSession: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.deepEqual(result.sessionCleanup, { created: 1, revoked: 1, complete: true });
  assert.equal(env.calls.filter(c => c.path === "/v1/sign_in_tokens").length, 2);
  assert.doesNotMatch(JSON.stringify(result), /sensitive-error/);
});
test("wrong token issuer never reaches the application and all sessions are revoked", async () => {
  const env = environment({ wrongIssuer: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(result.sessionCleanup.revoked, 3);
  assert.ok(env.calls.every(c => c.origin !== "https://qivaya-staging-preview.vercel.app"));
});
test("failed session cleanup cannot produce a passing release gate", async () => {
  const env = environment({ failRevoke: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.deepEqual(result.sessionCleanup, { created: 3, revoked: 0, complete: false });
});
test("missing azp stops before application requests without weakening the origin boundary", async () => {
  const env = environment({ missingOrigin: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(result.reason, "staging_test_session_origin_unavailable");
  assert.equal(result.summary.checks, 0);
  assert.equal(result.sessionCleanup.revoked, 3);
  assert.ok(env.calls.every(c => c.origin !== "https://qivaya-staging-preview.vercel.app"));
});
test("wrong development instance stops before ticket creation", async () => {
  const env = environment({ wrongInstance: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(env.calls.some(c => c.path === "/v1/sign_in_tokens"), false);
});
test("expired tokens cannot reach the application", async () => {
  const env = environment({ expired: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(result.sessionCleanup.revoked, 3);
  assert.ok(env.calls.every(c => c.origin !== "https://qivaya-staging-preview.vercel.app"));
});
