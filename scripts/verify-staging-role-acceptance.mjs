import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { stagingActorEmails, validateStagingFixtureTarget } from "./staging-role-fixture.mjs";
import { verifyAuthenticatedJourneys, roleJourneys } from "./verify-authenticated-journeys.mjs";
import { readVerificationBody } from "./verification-contracts.mjs";

// Operator-only: supply credentials in memory from approved secret tooling.
// Exchanges single-use tickets through Clerk's documented Frontend API so azp
// is issued by Clerk for the approved origin. Never reads browser state.
export async function verifyStagingRoleAcceptance({ clerkTestKey, automationBypass, fetchImpl = fetch }) {
  const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
  validateStagingFixtureTarget(inventory);
  if (inventory.vercel.origin !== "https://qivaya-staging-preview.vercel.app") throw new Error("Unexpected staging origin.");
  if (!/^sk_test_[A-Za-z0-9]{24,}$/.test(clerkTestKey ?? "") ||
      typeof automationBypass !== "string" || !/^[\x21-\x7e]{16,512}$/.test(automationBypass)) {
    throw new Error("Approved development and staging automation credentials are required.");
  }
  const issuer = "https://" + Buffer.from(inventory.clerk.publishableKey.slice(8), "base64").toString().replace(/\$$/, "");
  const created = [];
  const clients = [];
  const tickets = [];
  let result;
  let failure = false;
  let failureReason = "staging_session_setup_failed";
  let revoked = 0;
  let cleanupCertain = true;
  async function clerk(path, body) {
    const response = await fetchImpl("https://api.clerk.com/v1" + path, {
      method: body === undefined ? "GET" : "POST", redirect: "error",
      headers: { Authorization: `Bearer ${clerkTestKey}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Development identity operation failed.");
    return JSON.parse(await readVerificationBody(response));
  }
  async function frontend(path, client, body) {
    const url = new URL(issuer + "/v1" + path);
    if (client) url.searchParams.set("__dev_session", client.token);
    const response = await fetchImpl(url, {
      method: body === undefined ? "GET" : "POST", redirect: "error",
      headers: { Origin: inventory.vercel.origin, "Content-Type": "application/x-www-form-urlencoded" },
      ...(body === undefined ? {} : { body: new URLSearchParams(body).toString() }),
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error("Development frontend operation failed.");
    return JSON.parse(await readVerificationBody(response));
  }
  try {
    const users = await clerk("/users?limit=10");
    const roles = Object.keys(stagingActorEmails);
    if (!Array.isArray(users) || users.length !== roles.length) throw new Error("Unexpected identity inventory.");
    const byRole = {};
    for (const role of roles) {
      const user = users.find(u => !u.banned && !u.locked && u.email_addresses?.some(e =>
        e.id === u.primary_email_address_id && e.email_address === stagingActorEmails[role] && e.verification?.status === "verified"));
      if (!user || !/^user_[A-Za-z0-9]+$/.test(user.id) || Object.values(byRole).some(u => u.id === user.id)) {
        throw new Error("Only the three distinct verified synthetic identities are permitted.");
      }
      byRole[role] = user;
    }
    const sessions = {};
    for (const role of roles) {
      const dev = await frontend("/dev_browser", null, {});
      if (dev.instance_id !== inventory.clerk.instanceId || (dev.client_id != null && !/^client_[A-Za-z0-9]+$/.test(dev.client_id)) ||
          typeof dev.token !== "string" || !dev.token) throw new Error("Unexpected development client.");
      const client = { token: dev.token, id: dev.client_id, role, userId: byRole[role].id, attempted: false, resolved: false };
      clients.push(client);
      const ticket = await clerk("/sign_in_tokens", { user_id: byRole[role].id, expires_in_seconds: 60 });
      if (!/^[A-Za-z0-9_]+$/.test(ticket.id ?? "") || typeof ticket.token !== "string" || !ticket.token) {
        cleanupCertain = false;
        throw new Error("Unexpected sign-in ticket.");
      }
      const pending = { id: ticket.id, consumed: false };
      tickets.push(pending);
      client.attempted = true;
      const signIn = await frontend("/client/sign_ins", client, { strategy: "ticket", ticket: ticket.token });
      const id = signIn.response?.created_session_id;
      const session = signIn.client?.sessions?.find(s => s.id === id);
      if (!/^client_[A-Za-z0-9]+$/.test(signIn.client?.id ?? "") || (client.id && signIn.client.id !== client.id) || signIn.response?.status !== "complete" ||
          !/^sess_[A-Za-z0-9]+$/.test(id ?? "") || session?.user?.id !== client.userId || session.status !== "active") {
        throw new Error("Unexpected development session owner.");
      }
      pending.consumed = true;
      client.id = signIn.client.id;
      client.resolved = true;
      created.push(id);
      sessions[role] = { id, client };
    }
    async function sessionToken(role) {
      const token = await frontend(`/client/sessions/${sessions[role].id}/tokens`, sessions[role].client, {});
      const claims = JSON.parse(Buffer.from(token.jwt.split(".")[1], "base64url").toString());
      const now = Math.floor(Date.now() / 1000);
      if (claims.iss !== issuer || claims.sub !== byRole[role].id || claims.sid !== sessions[role].id ||
          !Number.isFinite(claims.exp) || !Number.isFinite(claims.iat) || claims.exp - claims.iat > 65 ||
          claims.exp <= now || claims.iat > now + 5 || claims.exp <= claims.iat) {
        throw new Error("Unexpected test-token binding.");
      }
      // Never relax the application's exact-origin middleware to make a test pass.
      if (claims.azp !== inventory.vercel.origin) {
        failureReason = "staging_test_session_origin_unavailable";
        throw new Error("Origin-bound development sessions are required.");
      }
      return token.jwt;
    }
    // Detect an unsupported issuer flow before issuing any application checks.
    for (const role of roles) await sessionToken(role);
    result = await verifyAuthenticatedJourneys({
      baseUrl: inventory.vercel.origin,
      // Internal role markers are removed by the transport and never sent as cookies.
      sessions: Object.fromEntries(roles.map(role => [role, role])),
      fetchImpl: async (url, options) => {
        const role = options.headers.Cookie;
        if (url.origin !== inventory.vercel.origin || options.method !== "GET" ||
            !roleJourneys[role]?.some(([, path]) => path === url.pathname)) throw new Error("Unexpected verification target.");
        const token = await sessionToken(role);
        const headers = new Headers(options.headers);
        headers.delete("Cookie");
        headers.set("Authorization", `Bearer ${token}`);
        headers.set("x-vercel-protection-bypass", automationBypass);
        return fetchImpl(url, { ...options, headers });
      },
    });
  } catch {
    failure = true;
  } finally {
    // A sign-in response can be lost after the vendor creates the session.
    // Recover only sessions belonging to this invocation's fresh API client.
    for (const client of clients.filter(c => c.attempted && !c.resolved)) {
      try {
        const recovered = await frontend("/client", client);
        const value = recovered.response ?? recovered;
        if (!/^client_[A-Za-z0-9]+$/.test(value.id ?? "") || (client.id && value.id !== client.id) || !Array.isArray(value.sessions)) throw new Error("Unexpected client.");
        for (const session of value.sessions) {
          if (session.user?.id !== client.userId || !/^sess_[A-Za-z0-9]+$/.test(session.id ?? "")) {
            throw new Error("Unexpected session owner.");
          }
          if (!created.includes(session.id)) created.push(session.id);
        }
      } catch { cleanupCertain = false; }
    }
    // Only sessions created by this invocation are revoked; never existing browser sessions.
    for (const id of created) {
      try { await clerk(`/sessions/${id}/revoke`, {}); revoked++; } catch { /* Report incomplete cleanup without leaking vendor payloads. */ }
    }
    for (const ticket of tickets.filter(t => !t.consumed)) {
      try { await clerk(`/sign_in_tokens/${ticket.id}/revoke`, {}); } catch { cleanupCertain = false; }
    }
  }
  return {
    ...(result ?? { passed: false, summary: { roles: 3, rolesPassed: 0, checks: 0, checksPassed: 0 } }),
    environment: "staging", authenticationTransport: "clerk_frontend_origin_bound_bearer",
    passed: !failure && cleanupCertain && Boolean(result?.passed) && created.length === 3 && revoked === created.length,
    sessionCleanup: { created: created.length, revoked, complete: cleanupCertain && revoked === created.length },
    ...(failure ? { reason: failureReason } : {}),
  };
}
