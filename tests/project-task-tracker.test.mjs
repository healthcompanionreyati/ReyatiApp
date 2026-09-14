import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const tracker = readFileSync(new URL("../docs/PROJECT_TASK_TRACKER.md", import.meta.url), "utf8");
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

test("the repository has one persistent task tracker linked from the README", () => {
  assert.match(readme, /^# Qivaya/m);
  assert.match(readme, /docs\/PROJECT_TASK_TRACKER\.md/);
  assert.match(tracker, /^# Qivaya delivery task tracker/m);
});

test("the task tracker uses stable statuses and has at most one active batch", () => {
  for (const status of ["DONE", "IN PROGRESS", "NEXT", "BLOCKED", "DEFERRED"]) {
    assert.match(tracker, new RegExp(`\\b${status}\\b`));
  }
  const activeTasks = tracker.match(/^- \[ \] \*\*IN PROGRESS — QV-[A-Z]+-\d+:/gm) ?? [];
  assert.ok(activeTasks.length <= 1);
  if (activeTasks.length === 0) {
    assert.match(tracker, /No unblocked implementation task remains\.|^- \[ \] \*\*NEXT — QV-[A-Z]+-\d+:/m,
      "A closed batch must identify queued work or explicitly state that none remains");
  }
  const activeSection = tracker.split(/## Active batch\r?\n/)[1]?.split(/\r?\n## /)[0];
  assert.ok(activeSection, "Active batch must be explicitly present");
  assert.doesNotMatch(activeSection, /\*\*DONE —/, "Completed items belong in completed history, not the active batch");
  if (activeTasks.length === 0) {
    assert.match(activeSection, /Closed — no active implementation batch/);
  }
});

test("external activation work remains visibly blocked", () => {
  for (const task of ["QV-PILOT-01", "QV-PAY-01", "QV-DOC-03", "QV-OPS-02"]) {
    assert.match(tracker, new RegExp(`BLOCKED — ${task}:`));
  }
  assert.match(tracker, /DEFERRED — QV-CLIN-01:/);
});
