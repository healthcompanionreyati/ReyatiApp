import { mkdir, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { normalizeVerificationOrigin, readVerificationBody } from "./verification-contracts.mjs";

export const roleJourneys = {
  patient: [
    ["patient-home", "/", "html"],
    ["patient-appointments", "/appointments", "html"],
    ["patient-wallet", "/wallet", "html"],
    ["patient-documents", "/document-capture", "html"],
    ["patient-identity", "/api/me", "json"],
    ["patient-records", "/api/patient/records", "json"],
    ["patient-document-drafts", "/api/document-capture", "json"],
    ["patient-cannot-read-provider", "/api/provider/appointments", "denied"],
    ["patient-cannot-read-admin", "/api/admin/overview", "denied"],
  ],
  provider: [
    ["provider-home", "/provider", "html"],
    ["provider-patients", "/provider/patients", "html"],
    ["provider-services", "/provider/services", "html"],
    ["provider-setup", "/api/provider/setup", "json"],
    ["provider-appointments", "/api/provider/appointments", "json"],
    ["provider-patient-directory", "/api/provider/patients", "json"],
    ["provider-cannot-read-admin", "/api/admin/overview", "denied"],
  ],
  admin: [
    ["admin-home", "/admin", "html"],
    ["admin-organizations", "/admin/organizations", "html"],
    ["admin-audit", "/admin/audit", "html"],
    ["admin-overview", "/api/admin/overview", "json"],
    ["admin-organization-data", "/api/admin/organizations", "json"],
    ["admin-audit-data", "/api/admin/audit", "json"],
  ],
};

export async function verifyAuthenticatedJourneys(options = {}) {
  const baseUrl = normalizeVerificationOrigin(options.baseUrl ?? process.env.QIVAYA_BASE_URL ?? "https://www.qivaya.com");
  const sessions = options.sessions ?? sessionsFromEnvironment();
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = positiveInteger(options.timeoutMs, 12_000);
  const startedAt = Date.now();
  const roles = [];

  for (const [role, checks] of Object.entries(roleJourneys)) {
    const cookie = sessions[role];
    if (typeof cookie !== "string" || !cookie.trim() || /[\r\n]/.test(cookie)) {
      roles.push({ role, configured: false, passed: false, reason: "session_not_configured", checks: [] });
      continue;
    }
    const results = [];
    for (const [name, path, kind] of checks) {
      results.push(await runCheck({ baseUrl, cookie, fetchImpl, kind, name, path, timeoutMs }));
    }
    roles.push({ role, configured: true, passed: results.every((result) => result.ok), checks: results });
  }

  return {
    schemaVersion: 2,
    baseUrl,
    checkedAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
    mode: "read_only",
    scope: "http_contracts_and_role_isolation",
    visualAcceptanceVerified: false,
    passed: roles.every((role) => role.passed),
    summary: {
      roles: roles.length,
      rolesPassed: roles.filter((role) => role.passed).length,
      checks: roles.reduce((count, role) => count + role.checks.length, 0),
      checksPassed: roles.reduce((count, role) => count + role.checks.filter((check) => check.ok).length, 0),
    },
    roles,
  };
}

async function runCheck({ baseUrl, cookie, fetchImpl, kind, name, path, timeoutMs }) {
  const startedAt = Date.now();
  try {
    const response = await fetchImpl(new URL(path, baseUrl), {
      method: "GET",
      redirect: "manual",
      headers: {
        Accept: kind === "html" ? "text/html,application/xhtml+xml" : "application/json",
        Cookie: cookie,
        "User-Agent": "Qivaya-Authenticated-Journey/1.0",
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const contentType = (response.headers.get("content-type") ?? "").toLowerCase();
    let reason = "ready";
    if (response.redirected) reason = "unexpected_followed_redirect";
    else if (response.status >= 300 && response.status < 400) reason = "authentication_redirect";
    else if (kind === "denied") reason = response.status === 403 ? "ready" : "role_isolation_failed";
    else if (!response.ok) reason = `http_${response.status}`;
    else if (response.status !== 200) reason = "unexpected_success_status";
    else if (kind === "json" && !/^application\/json(?:\s*;|$)/.test(contentType)) reason = "invalid_json_content_type";
    else if (kind === "html" && !/^text\/html(?:\s*;|$)/.test(contentType)) reason = "invalid_html_content_type";
    else if (kind === "json" && !/(?:^|,)\s*no-store\s*(?:,|$)/i.test(response.headers.get("cache-control") ?? "")) reason = "private_api_cache_control_invalid";
    if (reason === "ready" && kind !== "denied") {
      const body = await readVerificationBody(response);
      reason = kind === "json" ? validatePayload(name, body) : validateHtml(body);
    } else {
      await response.body?.cancel();
    }
    return { name, path, status: response.status, ok: reason === "ready", reason, durationMs: Date.now() - startedAt };
  } catch (error) {
    return { name, path, status: 0, ok: false, reason: error?.name === "TimeoutError" || error?.name === "AbortError" ? "request_timeout" : error?.message === "response_too_large" ? "response_too_large" : "request_failed", durationMs: Date.now() - startedAt };
  }
}

function validateHtml(body) {
  if (!/qivaya/i.test(body)) return "brand_identity_missing";
  if (/page not found|this page could not be found|الصفحة غير موجودة/i.test(body)) return "not_found_page_rendered";
  if (/<title[^>]*>[^<]*(?:sign[ -]?in|log[ -]?in|تسجيل الدخول)[^<]*<\/title>/i.test(body)) return "sign_in_page_rendered";
  return "ready";
}

const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const nonempty = (value) => typeof value === "string" && value.trim().length > 0;

function validatePayload(name, body) {
  let payload;
  try { payload = JSON.parse(body); } catch { return "invalid_json_payload"; }
  if (!object(payload)) return "invalid_json_payload";
  if (Object.hasOwn(payload, "error")) return "api_error_payload";
  const data = payload.data;
  if (name === "provider-setup") {
    if (!object(data)) return "invalid_api_contract";
    if (!object(data.profile) || !nonempty(data.profile.id) || !nonempty(data.profile.organizationId) || data.profile.verificationStatus !== "verified") return "provider_profile_not_verified";
    if (data.canManage !== true || !Array.isArray(data.memberships) || !data.memberships.some((member) => member?.organizationId === data.profile.organizationId && ["practitioner", "organization_admin", "organization_owner"].includes(member.role))) return "provider_membership_missing";
    return [data.facilities, data.services, data.windows].every(Array.isArray) ? "ready" : "invalid_api_contract";
  }
  const contracts = {
    "patient-identity": () => object(payload.user) && nonempty(payload.user.id) && payload.user.status === "active" && Array.isArray(payload.memberships),
    "patient-records": () => Array.isArray(payload.records) && payload.delegated === false,
    "patient-document-drafts": () => object(data) && data.module === "document_capture" && Array.isArray(data.records),
    "provider-appointments": () => Array.isArray(payload.appointments),
    "provider-patient-directory": () => Array.isArray(payload.patients) && typeof payload.truncated === "boolean",
    "admin-overview": () => object(data) && object(data.metrics) && Array.isArray(data.recentActivity),
    "admin-organization-data": () => object(data) && Array.isArray(data.organizations),
    "admin-audit-data": () => object(data) && Array.isArray(data.events),
  };
  return contracts[name]?.() ? "ready" : "invalid_api_contract";
}

function sessionsFromEnvironment() {
  return {
    patient: process.env.QIVAYA_PATIENT_SESSION ?? "",
    provider: process.env.QIVAYA_PROVIDER_SESSION ?? "",
    admin: process.env.QIVAYA_ADMIN_SESSION ?? "",
  };
}

function positiveInteger(value, fallback) {
  return Number.isInteger(Number(value)) && Number(value) > 0 ? Number(value) : fallback;
}

async function main() {
  const result = await verifyAuthenticatedJourneys();
  const serialized = JSON.stringify(result, null, 2);
  if (process.env.QIVAYA_AUTHENTICATED_EVIDENCE_FILE) {
    const path = resolve(process.env.QIVAYA_AUTHENTICATED_EVIDENCE_FILE);
    if (extname(path).toLowerCase() !== ".json") throw new Error("Authenticated evidence file must end in .json");
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${serialized}\n`, "utf8");
  }
  console.log(serialized);
  if (!result.passed) process.exitCode = 1;
}

// Embedded operator runtimes supply explicit options and may not expose a CLI process.
if (typeof process !== "undefined" && process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
