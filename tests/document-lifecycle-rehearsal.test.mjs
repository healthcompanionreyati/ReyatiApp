import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { and, eq } from "drizzle-orm";
import { documentLifecycleDatabase } from "./fixtures/document-lifecycle-database.mjs";

const patient = "synthetic-patient";
const pdf = new TextEncoder().encode("%PDF-1.4\n% Qivaya synthetic document lifecycle rehearsal only\n%%EOF\n");
const checksum = createHash("sha256").update(pdf).digest("hex");

async function upload(fixture, idempotencyKey = `synthetic-upload-${crypto.randomUUID()}`, category = "laboratory_report") {
  const medical = fixture.load("lib/medical-documents");
  const uploader = fixture.load("lib/document-upload");
  const session = await medical.requestDocumentUpload(patient, {
    idempotencyKey, category, contentType: "application/pdf", sizeBytes: pdf.byteLength,
  });
  const result = await uploader.completePrivateDocumentUpload({
    userId: patient, sessionId: session.id, expectedVersion: session.version,
    contentType: "application/pdf", bytes: pdf,
  });
  const [job] = await fixture.db.select().from(fixture.schema.documentScanJobs).where(eq(fixture.schema.documentScanJobs.documentId, result.documentId));
  const [record] = await fixture.db.select().from(fixture.schema.documentRecords).where(eq(fixture.schema.documentRecords.id, result.documentId));
  return { session, result, job, record };
}

test("synthetic upload uses the real owner-bound session, private handoff, and durable scan ledger", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  assert.deepEqual({ status: completed.result.status, malwareScanStatus: completed.result.malwareScanStatus }, { status: "scanning", malwareScanStatus: "pending" });
  assert.equal(completed.record.ownerUserId, patient);
  assert.equal(completed.record.checksumSha256, checksum);
  assert.equal(completed.job.status, "submitted");
  assert.equal(f.objects.get(completed.record.objectKey).quarantined, false);
  assert.equal("objectKey" in completed.result, false);
  assert.equal("checksumSha256" in completed.result, false);
});

test("polling records pending work and then releases only a checksum- and page-verified clean PDF", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  f.setScanPlan(completed.job.providerReference, [
    { state: "pending" },
    { state: "completed", status: "clean", checksumSha256: checksum, pageCount: 1, reasonCode: null },
  ]);
  const polling = f.load("lib/document-scan-polling");
  const body = JSON.stringify({ limit: 10 });
  const first = await polling.processDocumentScanPolling(body, f.sign("scan-poll", body));
  assert.equal(first.pending, 1);
  await f.db.update(f.schema.documentScanJobs).set({ nextAttemptAt: new Date(0) }).where(eq(f.schema.documentScanJobs.id, completed.job.id));
  const second = await polling.processDocumentScanPolling(body, f.sign("scan-poll", body));
  assert.equal(second.completed, 1);
  const [record] = await f.db.select().from(f.schema.documentRecords).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  assert.equal(record.status, "ready");
  assert.equal(record.malwareScanStatus, "clean");
  assert.equal(record.pageCount, 1);
  assert.equal(f.objects.get(record.objectKey).quarantined, false);
});

test("an infected verdict quarantines bytes and never produces a ready document", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  f.setScanPlan(completed.job.providerReference, [{ state: "completed", status: "infected", checksumSha256: checksum, pageCount: 1, reasonCode: "malware_detected" }]);
  const body = JSON.stringify({ limit: 10 });
  const result = await f.load("lib/document-scan-polling").processDocumentScanPolling(body, f.sign("scan-poll", body));
  assert.equal(result.completed, 1);
  const [record] = await f.db.select().from(f.schema.documentRecords).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  assert.equal(record.status, "quarantined");
  assert.equal(record.malwareScanStatus, "infected");
  assert.equal(record.quarantineReasonCode, "malware_detected");
  assert.equal(f.objects.get(record.objectKey).quarantined, true);
});

test("clean claims with a wrong checksum or invalid PDF page count fail closed", async (t) => {
  const f = await documentLifecycleDatabase(t);
  for (const [suffix, scan, reason] of [
    ["checksum", { state: "completed", status: "clean", checksumSha256: "0".repeat(64), pageCount: 1, reasonCode: null }, "object_integrity_mismatch"],
    ["pages", { state: "completed", status: "clean", checksumSha256: checksum, pageCount: null, reasonCode: null }, "page_count_invalid"],
  ]) {
    const completed = await upload(f, `synthetic-${suffix}`);
    f.setScanPlan(completed.job.providerReference, [scan]);
    const body = JSON.stringify({ limit: 10 });
    await f.load("lib/document-scan-polling").processDocumentScanPolling(body, f.sign("scan-poll", body));
    const [record] = await f.db.select().from(f.schema.documentRecords).where(eq(f.schema.documentRecords.id, completed.result.documentId));
    assert.equal(record.status, "quarantined");
    assert.equal(record.quarantineReasonCode, reason);
    assert.equal(f.objects.get(record.objectKey).quarantined, true);
  }
});

test("polling rejects unsigned, stale, and malformed maintenance invocations", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const polling = f.load("lib/document-scan-polling");
  await assert.rejects(polling.processDocumentScanPolling("{}", new Headers()), (error) => error.code === "signature_required" && error.status === 401);
  const malformed = JSON.stringify({ limit: 26 });
  await assert.rejects(polling.processDocumentScanPolling(malformed, f.sign("scan-poll", malformed)), (error) => error.code === "invalid_payload" && error.status === 400);
});

test("cleanup removes expired unreferenced bytes but reconciles a referenced upload session", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const medical = f.load("lib/medical-documents");
  const cleanup = f.load("lib/document-upload-cleanup");
  const staleAt = new Date(Date.now() - 30 * 60 * 1000);
  const orphan = await medical.requestDocumentUpload(patient, { idempotencyKey: "synthetic-orphan", category: "other", contentType: "application/pdf", sizeBytes: pdf.byteLength });
  const [orphanRow] = await f.db.select().from(f.schema.documentUploadSessions).where(eq(f.schema.documentUploadSessions.id, orphan.id));
  f.objects.set(orphanRow.objectKey, { body: pdf, size: pdf.byteLength, contentType: "application/pdf", checksumSha256: checksum, quarantined: false });
  await f.db.update(f.schema.documentUploadSessions).set({ expiresAt: staleAt, updatedAt: staleAt }).where(eq(f.schema.documentUploadSessions.id, orphan.id));

  const completed = await upload(f, "synthetic-referenced");
  await f.db.update(f.schema.documentUploadSessions).set({ status: "uploading", completedAt: null, documentId: null, expiresAt: staleAt, updatedAt: staleAt }).where(eq(f.schema.documentUploadSessions.id, completed.session.id));
  const body = JSON.stringify({ limit: 10 });
  const result = await cleanup.processExpiredDocumentUploads(body, f.sign("cleanup", body));
  assert.deepEqual({ cleaned: result.cleaned, recovered: result.recovered, failed: result.failed }, { cleaned: 1, recovered: 1, failed: 0 });
  const rows = await f.db.select().from(f.schema.documentUploadSessions);
  assert.equal(rows.find((row) => row.id === orphan.id).status, "expired");
  assert.equal(f.objects.has(orphanRow.objectKey), false);
  assert.equal(rows.find((row) => row.id === completed.session.id).status, "uploaded");
  assert.equal(rows.find((row) => row.id === completed.session.id).documentId, completed.result.documentId);
});

test("stalled scans acquire a recovery lease and quarantine available bytes", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  await f.db.update(f.schema.documentRecords).set({ updatedAt: new Date(Date.now() - 60 * 60 * 1000) }).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  const body = JSON.stringify({ limit: 10 });
  const result = await f.load("lib/document-scan-recovery").processStalledDocumentScans(body, f.sign("scan-recovery", body));
  assert.deepEqual({ recovered: result.recovered, failed: result.failed }, { recovered: 1, failed: 0 });
  const [record] = await f.db.select().from(f.schema.documentRecords).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  assert.equal(record.status, "quarantined");
  assert.equal(record.malwareScanStatus, "failed");
  assert.equal(record.quarantineReasonCode, "scan_timeout");
  assert.equal(f.objects.get(record.objectKey).quarantined, true);
});

test("eligible deletion is verified in storage and terminal in both document and job ledgers", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  const eligibleAt = new Date(Date.now() - 1_000);
  await f.db.update(f.schema.documentRecords).set({ status: "ready", malwareScanStatus: "clean", retentionState: "deletion_pending", deletionEligibleAt: eligibleAt }).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  const jobId = crypto.randomUUID();
  const now = new Date();
  await f.db.insert(f.schema.documentDeletionJobs).values({ id: jobId, documentId: completed.result.documentId, status: "pending", legalHold: false, attemptCount: 0, leaseExpiresAt: null, lastErrorCode: null, completedAt: null, version: 1, createdAt: now, updatedAt: now });
  const result = await f.load("lib/document-deletion").processDocumentDeletionJob(jobId, "synthetic-deletion-run");
  assert.equal(result.completed, true);
  const [record] = await f.db.select().from(f.schema.documentRecords).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  const [job] = await f.db.select().from(f.schema.documentDeletionJobs).where(eq(f.schema.documentDeletionJobs.id, jobId));
  assert.equal(record.retentionState, "permanently_deleted");
  assert.ok(record.deletedAt instanceof Date);
  assert.equal(job.status, "completed");
  assert.equal(f.objects.has(record.objectKey), false);
});

test("active access prevents permanent deletion without claiming the job", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  const now = new Date();
  await f.db.update(f.schema.documentRecords).set({ status: "ready", malwareScanStatus: "clean", retentionState: "deletion_pending", deletionEligibleAt: new Date(now.getTime() - 1_000) }).where(eq(f.schema.documentRecords.id, completed.result.documentId));
  const jobId = crypto.randomUUID();
  await f.db.insert(f.schema.documentDeletionJobs).values({ id: jobId, documentId: completed.result.documentId, status: "pending", legalHold: false, attemptCount: 0, leaseExpiresAt: null, lastErrorCode: null, completedAt: null, version: 1, createdAt: now, updatedAt: now });
  await f.db.insert(f.schema.documentAccessGrants).values({ id: crypto.randomUUID(), documentId: completed.result.documentId, shareId: null, requesterUserId: patient, tokenHash: "synthetic-token-hash", purpose: "patient_download", status: "active", expiresAt: new Date(now.getTime() + 60_000), consumedAt: null, createdAt: now });
  await assert.rejects(f.load("lib/document-deletion").processDocumentDeletionJob(jobId, "synthetic-active-access"), (error) => error.code === "active_access_exists" && error.status === 409);
  const [job] = await f.db.select().from(f.schema.documentDeletionJobs).where(and(eq(f.schema.documentDeletionJobs.id, jobId), eq(f.schema.documentDeletionJobs.status, "pending")));
  assert.ok(job);
  assert.equal(f.objects.size, 1);
});

test("the rehearsal performs no network call and uses only synthetic identities and in-memory resources", async (t) => {
  const f = await documentLifecycleDatabase(t);
  const completed = await upload(f);
  assert.match(completed.record.objectKey, /^documents\/\d{4}\/\d{2}\/[0-9a-f-]{36}$/);
  const [user] = await f.db.select().from(f.schema.users).where(eq(f.schema.users.id, patient));
  assert.equal(user.email.endsWith(".invalid"), true);
  assert.equal(f.sqlite.prepare("PRAGMA foreign_key_check").all().length, 0);
});
