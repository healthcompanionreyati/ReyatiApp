import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { dirname, extname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { productionChecks, verifyProductionReadiness } from "./verify-production-readiness.mjs";
import { roleJourneys } from "./verify-authenticated-journeys.mjs";
import { normalizeVerificationOrigin, releaseMatches } from "./verification-contracts.mjs";

const DEFAULT_MIGRATIONS_DIRECTORY = resolve(process.cwd(), "drizzle");

export async function collectReleaseEvidence(options = {}) {
  const expectedRelease = options.expectedRelease ?? process.env.QIVAYA_EXPECTED_RELEASE ?? "";
  if (expectedRelease && !releaseMatches(expectedRelease, expectedRelease)) throw new Error("Expected release must be a Git SHA of 7 to 40 hexadecimal characters");
  const buildVerified = options.buildVerified ?? parseBoolean(process.env.QIVAYA_BUILD_VERIFIED);
  const runtimeErrorCount = parseCount(options.runtimeErrorCount ?? process.env.QIVAYA_RUNTIME_ERROR_COUNT);
  const migrationCount = parseCount(options.migrationCount ?? await countSqlFiles(options.migrationsDirectory ?? DEFAULT_MIGRATIONS_DIRECTORY));
  const appliedMigrationCount = parseCount(options.appliedMigrationCount ?? process.env.QIVAYA_APPLIED_MIGRATION_COUNT);
  const readiness = options.readiness ?? await verifyProductionReadiness({
    baseUrl: options.baseUrl,
    expectedRelease,
    fetchImpl: options.fetchImpl,
    retries: options.retries,
    timeoutMs: options.timeoutMs,
  });
  const now = options.now ?? Date.now();
  const authenticatedInput = options.authenticatedEvidence ?? await readAuthenticatedEvidence(options.authenticatedEvidenceFile ?? process.env.QIVAYA_AUTHENTICATED_EVIDENCE_FILE);
  const authenticated = summarizeAuthenticatedEvidence(authenticatedInput, readiness.baseUrl, now);
  const productionComplete = Array.isArray(readiness.checks) && readiness.checks.length === productionChecks.length && productionChecks.every((expected) =>
    readiness.checks.filter((check) => check?.name === expected.name && check.path === expected.path && check.ok === true && check.status === 200 && check.reason === "ready").length === 1);

  const controls = {
    expectedReleaseProvided: expectedRelease.length > 0,
    buildVerified: buildVerified === true,
    migrationsPresent: migrationCount > 0,
    migrationsApplied: appliedMigrationCount !== null && appliedMigrationCount === migrationCount,
    runtimeErrorScanProvided: runtimeErrorCount !== null,
    runtimeErrorsClear: runtimeErrorCount === 0,
    productionReadinessPassed: readiness.passed === true && productionComplete && isFresh(readiness.checkedAt, now),
    expectedReleaseMatches: releaseMatches(readiness.release, expectedRelease),
    authenticatedJourneysPassed: authenticated.passed,
  };

  return {
    schemaVersion: 2,
    evidenceType: "qivaya-production-release",
    checkedAt: new Date(now).toISOString(),
    passed: Object.values(controls).every(Boolean),
    release: readiness.release,
    expectedRelease: expectedRelease || null,
    baseUrl: readiness.baseUrl,
    build: { verified: buildVerified === true },
    database: { repositoryMigrationFiles: migrationCount, reportedAppliedMigrations: appliedMigrationCount },
    runtime: { errorCount: runtimeErrorCount, scanProvided: runtimeErrorCount !== null },
    controls,
    authenticated,
    visualAcceptanceVerified: false,
    production: readiness,
  };
}

function isFresh(timestamp, now) {
  if (typeof timestamp !== "string") return false;
  const age = now - Date.parse(timestamp);
  return Number.isFinite(age) && age >= -60_000 && age <= 60 * 60 * 1000;
}

function summarizeAuthenticatedEvidence(evidence, expectedOrigin, now) {
  let sameOrigin = false;
  try { sameOrigin = normalizeVerificationOrigin(evidence?.baseUrl) === normalizeVerificationOrigin(expectedOrigin); } catch { /* Invalid evidence stays blocked. */ }
  const complete = evidence?.schemaVersion === 2 && evidence?.mode === "read_only" &&
    evidence?.scope === "http_contracts_and_role_isolation" && Array.isArray(evidence.roles) && evidence.roles.length === 3 &&
    Object.entries(roleJourneys).every(([roleName, expectedChecks]) => {
      const matches = evidence.roles.filter((role) => role?.role === roleName);
      const role = matches[0];
      return matches.length === 1 && role.configured === true && role.passed === true && Array.isArray(role.checks) && role.checks.length === expectedChecks.length &&
        expectedChecks.every(([name, path, kind]) => role.checks.filter((check) => check?.name === name && check.path === path && check.ok === true && check.reason === "ready" && check.status === (kind === "denied" ? 403 : 200)).length === 1);
    });
  const fresh = isFresh(evidence?.checkedAt, now);
  // Never echo arbitrary JSON imported from an evidence file: it may contain secrets.
  return { provided: evidence != null, complete, sameOrigin, fresh, passed: evidence?.passed === true && complete && sameOrigin && fresh };
}

async function readAuthenticatedEvidence(path) {
  if (!path) return null;
  try {
    const file = await stat(path);
    if (!file.isFile() || file.size > 1024 * 1024) return null;
    return JSON.parse(await readFile(path, "utf8"));
  } catch { return null; }
}

async function countSqlFiles(directory) {
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return 0;
  }
  let count = 0;
  for (const entry of entries) {
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) count += await countSqlFiles(path);
    else if (entry.isFile() && extname(entry.name).toLowerCase() === ".sql") count += 1;
  }
  return count;
}

function parseBoolean(value) {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}

function parseCount(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value))) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
}

async function main() {
  const result = await collectReleaseEvidence();
  const serialized = `${JSON.stringify(result, null, 2)}\n`;
  const outputFile = process.env.QIVAYA_EVIDENCE_FILE;
  if (outputFile) {
    if (extname(outputFile).toLowerCase() !== ".json") throw new Error("QIVAYA_EVIDENCE_FILE must end in .json");
    const absolutePath = resolve(process.cwd(), outputFile);
    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, serialized, "utf8");
  }
  console.log(serialized.trim());
  if (!result.passed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
