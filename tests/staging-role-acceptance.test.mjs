import assert from "node:assert/strict";
import test from "node:test";
import { verifyStagingRoleAcceptance } from "../scripts/verify-staging-role-acceptance.mjs";
import { stagingActorEmails } from "../scripts/staging-role-fixture.mjs";
import { healthyResponse } from "./fixtures/journey-response.mjs";

const credentials = { clerkTestKey: "sk_test_" + "a".repeat(32), automationBypass: "b".repeat(32) };
const issuer = "https://safe-pipefish-8973.clerk.accounts.dev";
function environment({ extraUser = false, failSession = false, wrongIssuer = false, failRevoke = false, missingOrigin = false } = {}) {
  const calls = [];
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
      if (url.pathname === "/v1/sessions") {
        const role = JSON.parse(options.body).user_id.replace("user_", "");
        if (failSession && role === "provider") return new Response("sensitive-error", { status: 500 });
        return Response.json({ id: `sess_${role}`, user_id: `user_${role}`, status: "active" });
      }
      const role = url.pathname.split("/")[3].replace("sess_", "");
      if (url.pathname.endsWith("/revoke")) return Response.json({}, { status: failRevoke ? 500 : 200 });
      assert.ok(url.pathname.endsWith("/tokens"));
      assert.equal(JSON.parse(options.body).expires_in_seconds, 60);
      const claims = { iss: wrongIssuer ? "https://wrong.example" : issuer, sub: `user_${role}`, sid: `sess_${role}`, iat: 100, exp: 160, ...(missingOrigin ? {} : { azp: "https://qivaya-staging-preview.vercel.app" }) };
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
  assert.equal(env.calls.filter(c => c.path === "/v1/sessions").length, 2);
  assert.doesNotMatch(JSON.stringify(result), /sensitive-error/);
});
test("wrong token issuer never reaches the application and all sessions are revoked", async () => {
  const env = environment({ wrongIssuer: true });
  const result = await verifyStagingRoleAcceptance({ ...credentials, fetchImpl: env.fetchImpl });
  assert.equal(result.passed, false);
  assert.equal(result.sessionCleanup.revoked, 3);
  assert.ok(env.calls.every(c => c.origin === "https://api.clerk.com"));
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
  assert.ok(env.calls.every(c => c.origin === "https://api.clerk.com"));
});
