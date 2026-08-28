import assert from "node:assert/strict";
import test from "node:test";
import { setupStagingRoles } from "../scripts/setup-staging-roles.mjs";
import { stagingActorEmails } from "../scripts/staging-role-fixture.mjs";

const token = "c".repeat(64);
const databaseId = "75a0aa27-1c29-4e33-a481-7e42ae953675";
const identities = Object.entries(stagingActorEmails).map(([role, email]) => ({
  id: role, email, status: "active", provider: "clerk", identityStatus: "active", subject: `user_${role}`,
}));
function gateway({ protectedOrigin = true, ssoRedirect = false, existingData = false, failWrite = false, wrongDatabase = false } = {}) {
  const calls = [];
  return { calls, fetchImpl: async (url, options = {}) => {
    if (url === "https://qivaya-staging-preview.vercel.app") {
      if (ssoRedirect) return new Response("Redirecting...", { status: 302, headers: { "x-vercel-id": "synthetic", location: "https://vercel.com/sso-api?url=staging" } });
      return new Response(protectedOrigin ? "Authentication Required" : "public site", {
        status: protectedOrigin ? 401 : 200, headers: { "x-vercel-id": "synthetic" },
      });
    }
    assert.equal(url, "https://qivaya-staging-d1.healthcompanionreyati.workers.dev/query");
    assert.equal(options.redirect, "error");
    assert.equal(options.headers.Authorization, `Bearer ${token}`);
    const payload = JSON.parse(options.body);
    calls.push(payload);
    if (payload.batch && failWrite) return new Response("", { status: 502 });
    const results = payload.batch ? payload.batch.map(() => ({ success: true, results: [], meta: {} })) : [{
      success: true, meta: {}, results: payload.sql.includes("FROM users u") ? identities :
        payload.sql.includes("AS organizations") ? [{ organizations: Number(existingData), providers: 0, roles: 0, memberships: 0, appointments: 0 }] : [],
    }];
    return Response.json({ success: true, databaseId: wrongDatabase ? "production" : databaseId, result: results });
  } };
}
test("setup refuses public origin before contacting the database", async () => {
  const g = gateway({ protectedOrigin: false });
  await assert.rejects(setupStagingRoles({ token, apply: true, fetchImpl: g.fetchImpl }), /authentication boundary/);
  assert.equal(g.calls.length, 0);
});
test("dry run reads identities and state without any write", async () => {
  const g = gateway();
  const result = await setupStagingRoles({ token, fetchImpl: g.fetchImpl });
  assert.equal(result.mode, "read_only");
  assert.equal(result.statements, 14);
  assert.equal(g.calls.length, 2);
  assert.ok(g.calls.every(call => !call.batch));
});
test("the observed Vercel SSO redirect also counts as protection", async () => {
  const g = gateway({ ssoRedirect: true });
  const result = await setupStagingRoles({ token, fetchImpl: g.fetchImpl });
  assert.equal(result.ready, true);
});
test("apply uses one atomic batch and checks foreign keys", async () => {
  const g = gateway();
  const result = await setupStagingRoles({ token, apply: true, fetchImpl: g.fetchImpl });
  assert.equal(result.mode, "applied");
  assert.equal(g.calls.filter(call => call.batch).length, 1);
  assert.equal(g.calls.at(-1).sql, "PRAGMA foreign_key_check");
});
test("existing operational data and mismatched database both prevent writes", async () => {
  for (const flags of [{ existingData: true }, { wrongDatabase: true }]) {
    const g = gateway(flags);
    await assert.rejects(setupStagingRoles({ token, apply: true, fetchImpl: g.fetchImpl }));
    assert.ok(g.calls.every(call => !call.batch));
  }
});
test("failed writes are not retried", async () => {
  const g = gateway({ failWrite: true });
  await assert.rejects(setupStagingRoles({ token, apply: true, fetchImpl: g.fetchImpl }), /No automatic write retry/);
  assert.equal(g.calls.filter(call => call.batch).length, 1);
});
