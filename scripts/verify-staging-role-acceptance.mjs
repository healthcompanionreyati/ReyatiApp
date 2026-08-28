import { readFileSync } from "node:fs";
import { Buffer } from "node:buffer";
import { stagingActorEmails, validateStagingFixtureTarget } from "./staging-role-fixture.mjs";
import { verifyAuthenticatedJourneys, roleJourneys } from "./verify-authenticated-journeys.mjs";
import { readVerificationBody } from "./verification-contracts.mjs";

// Operator-only: supply credentials in memory from approved secret tooling.
// Uses Clerk's documented development-session flow, never browser cookies.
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
  let result;
  let failure = false;
  let failureReason = "staging_session_setup_failed";
  let revoked = 0;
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
      const session = await clerk("/sessions", { user_id: byRole[role].id });
      if (!/^sess_[A-Za-z0-9]+$/.test(session.id ?? "")) throw new Error("Unexpected development session.");
      created.push(session.id);
      if (session.user_id !== byRole[role].id || session.status !== "active") throw new Error("Unexpected development session owner.");
      sessions[role] = session.id;
    }
    async function sessionToken(role) {
      const token = await clerk(`/sessions/${sessions[role]}/tokens`, { expires_in_seconds: 60 });
      const claims = JSON.parse(Buffer.from(token.jwt.split(".")[1], "base64url").toString());
      if (claims.iss !== issuer || claims.sub !== byRole[role].id || claims.sid !== sessions[role] ||
          !Number.isFinite(claims.exp) || !Number.isFinite(claims.iat) || claims.exp - claims.iat > 65) {
        throw new Error("Unexpected test-token binding.");
      }
      // Backend-created tokens may omit azp. Never relax the application's
      // exact-origin middleware to make an operator test pass.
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
    // Only sessions created by this invocation are revoked; never existing browser sessions.
    for (const id of created) {
      try { await clerk(`/sessions/${id}/revoke`, {}); revoked++; } catch { /* Report incomplete cleanup without leaking vendor payloads. */ }
    }
  }
  return {
    ...(result ?? { passed: false, summary: { roles: 3, rolesPassed: 0, checks: 0, checksPassed: 0 } }),
    environment: "staging", authenticationTransport: "clerk_development_bearer",
    passed: !failure && Boolean(result?.passed) && created.length === 3 && revoked === created.length,
    sessionCleanup: { created: created.length, revoked, complete: revoked === created.length },
    ...(failure ? { reason: failureReason } : {}),
  };
}
