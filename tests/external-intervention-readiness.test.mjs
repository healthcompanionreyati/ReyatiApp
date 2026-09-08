import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const tracker = readFileSync(new URL("../docs/PROJECT_TASK_TRACKER.md", import.meta.url), "utf8");
const runbook = readFileSync(new URL("../docs/runbooks/external-intervention-batch.md", import.meta.url), "utf8");
const acceptance = readFileSync(new URL("../docs/runbooks/physical-device-accessibility-acceptance.md", import.meta.url), "utf8");
const rotationEvidence = readFileSync(new URL("../docs/evidence/staging-r2-credential-rotation-2026-09-09.md", import.meta.url), "utf8");

test("external intervention register covers every independently blocked activation", () => {
  for (const id of ["QV-STG-10", "QV-UX-04", "QV-I18N-01", "QV-PILOT-01", "QV-PAY-01", "QV-DOC-03", "QV-OPS-02", "QV-COMMS-01", "QV-CLIN-01", "QV-EXT-01"]) {
    assert.match(runbook, new RegExp(id.replaceAll("-", "\\-")));
  }
  assert.match(runbook, /Never record passwords, session cookies, OTPs, API keys, webhook secrets, patient data or raw vendor payloads/);
  assert.match(runbook, /Keep the production domain, production D1\/R2, GitHub `main` and all external side-effect flags unchanged/);
});

test("R2 rotation is replacement-first, complete and pinned to isolated staging", () => {
  assert.match(runbook, /ba40f172881fb7ac13d851cb9e838810/);
  assert.match(runbook, /qivaya-staging-documents/);
  assert.match(runbook, /prj_l9gKn23TQwn13JaezT4h7QzBh1u5/);
  assert.match(runbook, /Object Read & Write/);
  assert.match(runbook, /Retire only that credential after step 4 passes/);
  assert.match(runbook, /post-retirement synthetic object probes/);
  assert.match(tracker, /DONE — QV-STG-10/);
  assert.match(rotationEvidence, /dpl_DF793EDWw6VFiFmYrzsbdApk2o5C/);
  assert.match(rotationEvidence, /dpl_Dm18CKBjdpWXNQ3z9VT98EZo4cUN/);
  assert.match(rotationEvidence, /cleanup was attempted and complete/);
  assert.match(rotationEvidence, /Production was not changed/);
  assert.doesNotMatch(rotationEvidence, /cfat_[A-Za-z0-9]+|[a-f0-9]{64}/);
});

test("physical acceptance sheet spans ten critical cross-role routes and human review", () => {
  for (const route of ["/", "/providers", "/appointments", "/wallet", "/document-capture", "/provider/services", "/provider/patients", "/admin", "/admin/organizations", "/admin/audit"]) {
    assert.match(acceptance, new RegExp("`" + route.replaceAll("/", "\\/") + "`"));
  }
  for (const mode of ["English/light", "English/dark", "Arabic/light", "Arabic/dark", "Windows + NVDA", "Apple device + VoiceOver"]) {
    assert.match(acceptance, new RegExp(mode.replace("+", "\\+")));
  }
  assert.match(acceptance, /zero unresolved critical\/high defects/);
});

test("staging role isolation is recorded as complete without claiming production approval", () => {
  assert.match(tracker, /\[x\] \*\*DONE — QV-QA-02: isolated-staging authenticated journey evidence\*\*/);
  assert.match(tracker, /22\/22 checks across 3\/3 roles/);
  assert.match(tracker, /not production role approval or human visual\/accessibility acceptance/);
});
