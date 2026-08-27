import assert from "node:assert/strict";
import test from "node:test";
import { collectReleaseEvidence } from "../scripts/collect-release-evidence.mjs";
import { productionChecks } from "../scripts/verify-production-readiness.mjs";
import { verifyAuthenticatedJourneys } from "../scripts/verify-authenticated-journeys.mjs";
import { healthyResponse, sessions } from "./fixtures/journey-response.mjs";

const authenticatedEvidence = await verifyAuthenticatedJourneys({ baseUrl: "https://www.qivaya.com", sessions, fetchImpl: healthyResponse });

const readiness = {
  schemaVersion: 1,
  baseUrl: "https://www.qivaya.com",
  checkedAt: new Date().toISOString(),
  durationMs: 30,
  passed: true,
  release: "abc1234",
  summary: { total: 6, passed: 6, failed: 0 },
  checks: productionChecks.map(({ name, path }) => ({ name, path, status: 200, ok: true, reason: "ready" })),
};
const validOptions = { readiness, authenticatedEvidence, expectedRelease: "abc1234", buildVerified: true, runtimeErrorCount: 0, migrationCount: 114, appliedMigrationCount: 114 };

test("release evidence requires build, applied migrations, runtime scan, and both journey suites", async () => {
  const evidence = await collectReleaseEvidence(validOptions);
  assert.equal(evidence.passed, true);
  assert.equal(evidence.release, "abc1234");
  assert.equal(evidence.database.repositoryMigrationFiles, 114);
  assert.equal(evidence.database.reportedAppliedMigrations, 114);
  assert.equal(evidence.authenticated.passed, true);
  assert.equal(evidence.visualAcceptanceVerified, false);
  assert.deepEqual(evidence.runtime, { errorCount: 0, scanProvided: true });
  assert.equal(Object.values(evidence.controls).every(Boolean), true);
});

test("release evidence fails closed when any required evidence is missing or unhealthy", async () => {
  const missingRuntime = await collectReleaseEvidence({ ...validOptions, runtimeErrorCount: undefined });
  assert.equal(missingRuntime.passed, false);
  assert.equal(missingRuntime.controls.runtimeErrorScanProvided, false);

  const failedProduction = await collectReleaseEvidence({ ...validOptions, readiness: { ...readiness, passed: false } });
  assert.equal(failedProduction.passed, false);
  assert.equal(failedProduction.controls.productionReadinessPassed, false);
});

test("authenticated evidence cannot be omitted, partial, stale, future dated, or from another host", async () => {
  for (const input of [
    null,
    { ...authenticatedEvidence, schemaVersion: 1 },
    { ...authenticatedEvidence, roles: [] },
    { ...authenticatedEvidence, roles: authenticatedEvidence.roles.slice(0, 2) },
    { ...authenticatedEvidence, roles: [authenticatedEvidence.roles[0], authenticatedEvidence.roles[0], authenticatedEvidence.roles[2]] },
    { ...authenticatedEvidence, checkedAt: new Date(Date.now() - 3_600_001).toISOString() },
    { ...authenticatedEvidence, checkedAt: new Date(Date.now() + 120_000).toISOString() },
    { ...authenticatedEvidence, baseUrl: "https://different.invalid" },
    { ...authenticatedEvidence, passed: false },
    { ...authenticatedEvidence, roles: authenticatedEvidence.roles.map((role) => ({ ...role, checks: [] })) },
  ]) {
    const evidence = await collectReleaseEvidence({ ...validOptions, authenticatedEvidence: input });
    assert.equal(evidence.passed, false);
    assert.equal(evidence.controls.authenticatedJourneysPassed, false);
  }
});

test("a misleading passed flag or summary cannot substitute for successful route evidence", async () => {
  const input = structuredClone(authenticatedEvidence);
  input.roles[1].checks.find((check) => check.path === "/api/provider/appointments").status = 403;
  assert.equal((await collectReleaseEvidence({ ...validOptions, authenticatedEvidence: input })).passed, false);
  for (const production of [
    { ...readiness, checks: [] },
    { ...readiness, release: "fffffff" },
    { ...readiness, checkedAt: "2020-01-01T00:00:00Z" },
  ]) {
    assert.equal((await collectReleaseEvidence({ ...validOptions, readiness: production })).passed, false);
  }
});

test("application counts must match and invalid runtime counts cannot become clean evidence", async () => {
  for (const appliedMigrationCount of [undefined, 0, 113, 115, -1, 1.5, true, " "]) {
    const evidence = await collectReleaseEvidence({ ...validOptions, appliedMigrationCount });
    assert.equal(evidence.passed, false);
    assert.equal(evidence.controls.migrationsApplied, false);
  }
  for (const runtimeErrorCount of [-1, true, " ", NaN, Infinity]) {
    const evidence = await collectReleaseEvidence({ ...validOptions, runtimeErrorCount });
    assert.equal(evidence.passed, false);
    assert.equal(evidence.runtime.scanProvided, false);
  }
});

test("imported authenticated payloads and credentials never enter the evidence artifact", async () => {
  const evidence = await collectReleaseEvidence({ ...validOptions, authenticatedEvidence: { ...authenticatedEvidence, privatePayload: "do-not-retain-secret" } });
  assert.equal(evidence.passed, true);
  assert.doesNotMatch(JSON.stringify(evidence), /do-not-retain-secret|role=patient|synthetic-private-id/);
});

test("unreadable or malformed authenticated evidence files fail closed", async () => {
  const evidence = await collectReleaseEvidence({ ...validOptions, authenticatedEvidence: undefined, authenticatedEvidenceFile: "does-not-exist.json" });
  assert.equal(evidence.passed, false);
  assert.equal(evidence.authenticated.provided, false);
});
