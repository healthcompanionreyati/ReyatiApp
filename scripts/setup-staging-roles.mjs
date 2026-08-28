import { readFileSync } from "node:fs";
import { planStagingRoleFixture, validateStagingFixtureTarget } from "./staging-role-fixture.mjs";

// Call with the existing gateway token supplied from an approved secret manager.
// No CLI token argument, secret file, authentication bypass, or production fallback.
export async function setupStagingRoles({ token, apply = false, fetchImpl = fetch }) {
  const inventory = JSON.parse(readFileSync(new URL("../config/staging-resources.json", import.meta.url), "utf8"));
  validateStagingFixtureTarget(inventory);
  if (!/^[a-f0-9]{64}$/.test(token ?? "")) throw new Error("Staging gateway credential unavailable.");
  const protection = await fetchImpl(inventory.vercel.origin, { redirect: "manual", signal: AbortSignal.timeout(15000) });
  const protectionBody = await protection.text();
  let ssoRedirect = false;
  try {
    const location = new URL(protection.headers.get("location"));
    ssoRedirect = protection.status === 302 && location.origin === "https://vercel.com" && location.pathname === "/sso-api";
  } catch { /* A missing or malformed redirect is not access protection. */ }
  const authenticationPage = protection.status === 401 && /Authentication Required/i.test(protectionBody);
  if (!protection.headers.has("x-vercel-id") || (!authenticationPage && !ssoRedirect)) {
    throw new Error("Staging must return the Vercel authentication boundary to an unsigned request before fixture setup.");
  }
  async function query(payload) {
    const response = await fetchImpl(inventory.cloudflare.gatewayOrigin + "/query", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(30000),
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (!response.ok) throw new Error("Staging fixture query failed. No automatic write retry is allowed.");
    const envelope = await response.json();
    if (envelope.success !== true || envelope.databaseId !== inventory.cloudflare.databaseId ||
        !Array.isArray(envelope.result) || envelope.result.some(row => row.success !== true)) {
      throw new Error("Unexpected staging database response.");
    }
    return envelope.result;
  }
  const identityResult = await query({ sql: `SELECT u.id, u.email, u.status, a.provider,
    a.provider_subject AS subject, a.status AS identityStatus FROM users u
    LEFT JOIN auth_identities a ON a.user_id = u.id ORDER BY u.id LIMIT 100`, params: [] });
  const fixture = planStagingRoleFixture(inventory, identityResult[0].results);
  const state = (await query({ sql: `SELECT
    (SELECT count(*) FROM organizations) AS organizations,
    (SELECT count(*) FROM provider_profiles) AS providers,
    (SELECT count(*) FROM platform_roles) AS roles,
    (SELECT count(*) FROM organization_members) AS memberships,
    (SELECT count(*) FROM appointments) AS appointments`, params: [] }))[0].results[0];
  if (Object.values(state).some(value => value !== 0)) {
    throw new Error("Staging already contains operational data. Inspect it; this setup never overwrites or resets records.");
  }
  if (!apply) return { mode: "read_only", ready: true, identities: 3, statements: fixture.statements.length };
  await query({ batch: fixture.statements });
  const integrity = (await query({ sql: "PRAGMA foreign_key_check", params: [] }))[0].results;
  if (integrity.length) throw new Error("Fixture committed but foreign-key verification failed; inspect before further operations.");
  return { mode: "applied", syntheticOnly: true, identities: 3, organizations: 1, providers: 1,
    services: 1, availabilityWindows: 7, platformAdmins: 1, externalMessages: 0, charges: 0 };
}
