import assert from "node:assert/strict";
import test from "node:test";
import { eq } from "drizzle-orm";
import { schedulingDatabase } from "./fixtures/scheduling-database.mjs";

function slot() {
  const start = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  start.setUTCHours(6, 0, 0, 0); // 09:00 Asia/Qatar
  return { start, end: new Date(start.valueOf() + 30 * 60 * 1000), weekday: start.getUTCDay() };
}

async function prepared(t, userId = "provider") {
  const fixture = await schedulingDatabase(t);
  const management = fixture.load("lib/provider-management");
  const bookings = fixture.load("lib/appointments");
  const service = await management.saveProviderService(userId, {
    mode: "video", feeQar: 125, slotDurationMinutes: 30, acceptingNewPatients: true,
  });
  const time = slot();
  const windows = [{ weekday: time.weekday, startMinute: 540, endMinute: 720 }];
  const input = bookings.validateBookingInput({
    providerId: userId + "-profile", serviceLocationId: service.id, mode: "video",
    scheduledStart: time.start.toISOString(), scheduledEnd: time.end.toISOString(),
  });
  return { ...fixture, management, bookings, service, time, windows, input };
}

async function published(t) {
  const fixture = await prepared(t);
  await fixture.management.saveProviderAvailability("provider", { serviceLocationId: fixture.service.id, windows: fixture.windows });
  await fixture.management.publishProviderService("provider", fixture.service.id);
  return fixture;
}

function count(fixture, table) {
  const allowed = new Set(["appointments", "appointment_slot_locks", "notifications", "payment_ledger_entries", "provider_availability_windows"]);
  assert.ok(allowed.has(table));
  return fixture.sqlite.prepare('select count(*) as count from "' + table + '"').get().count;
}

test("draft service requires availability and publication before a booking can be saved", async (t) => {
  const f = await prepared(t);
  assert.equal(f.service.status, "draft");
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", f.input, "fixture-draft"), /not available for booking/);
  await assert.rejects(f.management.publishProviderService("provider", f.service.id), /Add availability/);
  await f.management.saveProviderAvailability("provider", { serviceLocationId: f.service.id, windows: f.windows });
  await f.management.publishProviderService("provider", f.service.id);
  const result = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-booking");
  assert.equal(result.appointment.status, "pending");
  assert.equal(result.replayed, false);
  assert.equal(count(f, "appointments"), 1);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  assert.equal(count(f, "notifications"), 2);
  const [payment] = await f.db.select().from(f.schema.paymentLedgerEntries);
  assert.equal(payment.status, "not_charged");
  assert.equal(payment.amountQar, 125);
  assert.equal(f.emails.size, 2); // captured intents only, no transport
});

test("confirmation, cancellation and rebooking release the slot without charging money", async (t) => {
  const f = await published(t);
  const { appointment } = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-original");
  const confirmed = await f.bookings.updateProviderAppointment("provider", { appointmentId: appointment.id, version: 1, action: "confirm" });
  assert.equal(confirmed.status, "confirmed");
  assert.equal(confirmed.version, 2);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  const cancelled = await f.bookings.cancelPatientAppointment("patient", "patient", { appointmentId: appointment.id, version: 2 });
  assert.equal(cancelled.status, "cancelled");
  assert.equal(cancelled.version, 3);
  assert.equal(count(f, "appointment_slot_locks"), 0);
  const next = await f.bookings.bookAppointment("patient-two", "patient-two", f.input, "fixture-rebook");
  assert.notEqual(next.appointment.id, appointment.id);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  assert.ok((await f.db.select().from(f.schema.paymentLedgerEntries)).every((payment) => payment.status === "not_charged"));
});

test("declining a request releases its time and terminal transitions are rejected", async (t) => {
  const f = await published(t);
  const { appointment } = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-decline");
  await f.bookings.updateProviderAppointment("provider", { appointmentId: appointment.id, version: 1, action: "decline" });
  assert.equal(count(f, "appointment_slot_locks"), 0);
  await assert.rejects(f.bookings.updateProviderAppointment("provider", { appointmentId: appointment.id, version: 2, action: "confirm" }), /cannot be confirmed/);
  const next = await f.bookings.bookAppointment("patient-two", "patient-two", f.input, "fixture-after-decline");
  assert.equal(next.appointment.status, "pending");
});

test("same booking key is replayed without duplicate locks, ledger entries or notices", async (t) => {
  const f = await published(t);
  const first = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-idempotent");
  const replay = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-idempotent");
  assert.equal(replay.appointment.id, first.appointment.id);
  assert.equal(replay.replayed, true);
  assert.equal(count(f, "appointments"), 1);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  assert.equal(count(f, "payment_ledger_entries"), 1);
  assert.equal(count(f, "notifications"), 2);
});

test("simultaneous requests cannot double-book a provider and losing batches roll back", async (t) => {
  const f = await published(t);
  const results = await Promise.allSettled([
    f.bookings.bookAppointment("patient", "patient", f.input, "fixture-race-one"),
    f.bookings.bookAppointment("patient-two", "patient-two", f.input, "fixture-race-two"),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  const failed = results.find((result) => result.status === "rejected");
  assert.equal(failed.reason.name, "AppointmentConflictError");
  assert.equal(count(f, "appointments"), 1);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  assert.equal(count(f, "payment_ledger_entries"), 1);
  assert.equal(count(f, "notifications"), 2);
});

test("simultaneous retries using the same key resolve to the original booking", async (t) => {
  const f = await published(t);
  const results = await Promise.all([
    f.bookings.bookAppointment("patient", "patient", f.input, "fixture-race-replay"),
    f.bookings.bookAppointment("patient", "patient", f.input, "fixture-race-replay"),
  ]);
  assert.equal(results[0].appointment.id, results[1].appointment.id);
  assert.equal(results.filter((result) => result.replayed).length, 1);
  assert.equal(count(f, "appointments"), 1);
  assert.equal(f.emails.size, 2);
});

test("a patient cannot hold overlapping bookings across different providers", async (t) => {
  const f = await published(t);
  const other = await f.management.saveProviderService("other-provider", { mode: "video", feeQar: 150, slotDurationMinutes: 30 });
  await f.management.saveProviderAvailability("other-provider", { serviceLocationId: other.id, windows: f.windows });
  await f.management.publishProviderService("other-provider", other.id);
  const results = await Promise.allSettled([
    f.bookings.bookAppointment("patient", "patient", f.input, "fixture-patient-one"),
    f.bookings.bookAppointment("patient", "patient", { ...f.input, providerId: "other-provider-profile", serviceLocationId: other.id }, "fixture-patient-two"),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.find((result) => result.status === "rejected").reason.name, "AppointmentConflictError");
  assert.equal(count(f, "appointments"), 1);
});

test("stale action versions and cross-provider changes leave the appointment unchanged", async (t) => {
  const f = await published(t);
  const { appointment } = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-versions");
  await assert.rejects(f.bookings.updateProviderAppointment("other-provider", { appointmentId: appointment.id, version: 1, action: "confirm" }), /not found/);
  await assert.rejects(f.bookings.updateProviderAppointment("provider", { appointmentId: appointment.id, version: 2, action: "confirm" }), /changed before/);
  const [saved] = await f.db.select().from(f.schema.appointments);
  assert.equal(saved.version, 1);
  assert.equal(saved.status, "pending");
  assert.equal(count(f, "notifications"), 2);
});

test("pending and admin-only identities cannot configure or operate provider schedules", async (t) => {
  const f = await published(t);
  const auth = f.load("lib/authorization");
  await assert.rejects(f.management.saveProviderService("pending-provider", { mode: "video", feeQar: 125, slotDurationMinutes: 30 }), /verification is required/);
  await assert.rejects(f.management.saveProviderAvailability("pending-provider", { serviceLocationId: f.service.id, windows: f.windows }), /verification is required/);
  await assert.rejects(auth.requireActiveProvider("pending-provider"), /permission/);
  await assert.rejects(auth.requireActiveProvider("admin"), /permission/);
  await assert.rejects(auth.requirePlatformRole("provider", ["platform_admin"]), /permission/);
});

test("suspended membership removes scheduling authority without altering saved availability", async (t) => {
  const f = await published(t);
  await f.db.update(f.schema.organizationMembers).set({ status: "suspended" }).where(eq(f.schema.organizationMembers.userId, "provider"));
  await assert.rejects(f.management.saveProviderAvailability("provider", { serviceLocationId: f.service.id, windows: f.windows }), /permission/);
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", f.input, "fixture-suspended"), /not available/);
  assert.equal(count(f, "provider_availability_windows"), 1);
  assert.equal(count(f, "appointments"), 0);
});

test("invalid and cross-tenant availability edits preserve the original windows", async (t) => {
  const f = await published(t);
  await assert.rejects(f.management.saveProviderAvailability("other-provider", { serviceLocationId: f.service.id, windows: f.windows }), /Service not found/);
  for (const windows of [
    [],
    [{ weekday: 7, startMinute: 540, endMinute: 720 }],
    [{ weekday: 0, startMinute: 541, endMinute: 720 }],
    [{ weekday: 0, startMinute: 720, endMinute: 540 }],
    [{ weekday: 0, startMinute: 540, endMinute: 630 }, { weekday: 0, startMinute: 600, endMinute: 720 }],
  ]) {
    await assert.rejects(f.management.saveProviderAvailability("provider", { serviceLocationId: f.service.id, windows }));
    assert.equal(count(f, "provider_availability_windows"), 1);
  }
});

test("published duration and window boundaries are enforced during booking", async (t) => {
  const f = await published(t);
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", {
    ...f.input, scheduledEnd: new Date(f.time.start.valueOf() + 45 * 60000),
  }, "fixture-duration"), /duration does not match/);
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", {
    ...f.input, scheduledStart: new Date(f.time.start.valueOf() - 30 * 60000), scheduledEnd: f.time.start,
  }, "fixture-window"), /outside published availability/);
  assert.equal(count(f, "appointments"), 0);
});

test("the provider directory exposes only patients linked to that provider's bookings", async (t) => {
  const f = await published(t);
  await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-roster");
  const directory = f.load("lib/provider-patients");
  const own = await directory.getProviderPatientDirectory("provider");
  const other = await directory.getProviderPatientDirectory("other-provider");
  assert.equal(own.patients.length, 1);
  assert.equal(other.patients.length, 0);
  await assert.rejects(directory.getProviderPatientDirectory("pending-provider"), /permission/);
});

test("adjacent appointments can share a boundary without overlapping their slot locks", async (t) => {
  const f = await published(t);
  await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-adjacent-one");
  await f.bookings.bookAppointment("patient-two", "patient-two", {
    ...f.input, scheduledStart: f.time.end, scheduledEnd: new Date(f.time.end.valueOf() + 30 * 60000),
  }, "fixture-adjacent-two");
  assert.equal(count(f, "appointments"), 2);
  assert.equal(count(f, "appointment_slot_locks"), 4);
});

test("another patient cannot cancel a booking they do not own", async (t) => {
  const f = await published(t);
  const { appointment } = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-cancel-scope");
  await assert.rejects(f.bookings.cancelPatientAppointment("patient-two", "patient-two", { appointmentId: appointment.id, version: 1 }), /not found/);
  assert.equal(count(f, "appointment_slot_locks"), 2);
  assert.equal((await f.db.select().from(f.schema.appointments))[0].status, "pending");
});

test("competing confirmation and cancellation cannot both win the same version", async (t) => {
  const f = await published(t);
  const { appointment } = await f.bookings.bookAppointment("patient", "patient", f.input, "fixture-transition-race");
  const results = await Promise.allSettled([
    f.bookings.updateProviderAppointment("provider", { appointmentId: appointment.id, version: 1, action: "confirm" }),
    f.bookings.cancelPatientAppointment("patient", "patient", { appointmentId: appointment.id, version: 1 }),
  ]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  // The losing request may read the winner's terminal state (validation), or
  // read the old state and lose the versioned update (conflict). Both are safe.
  const failure = results.find((result) => result.status === "rejected").reason;
  assert.ok(["AppointmentConflictError", "AppointmentValidationError"].includes(failure.name));
  assert.match(failure.message, /changed before|cannot be confirmed|no longer be cancelled/);
  const [saved] = await f.db.select().from(f.schema.appointments);
  assert.equal(saved.version, 2);
  assert.equal(count(f, "appointment_slot_locks"), saved.status === "cancelled" ? 0 : 2);
});

test("closed services and inactive organizations are not bookable", async (t) => {
  const f = await published(t);
  await f.db.update(f.schema.providerServiceLocations).set({ acceptingNewPatients: false }).where(eq(f.schema.providerServiceLocations.id, f.service.id));
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", f.input, "fixture-closed-service"), /not available/);
  await f.db.update(f.schema.providerServiceLocations).set({ acceptingNewPatients: true }).where(eq(f.schema.providerServiceLocations.id, f.service.id));
  await f.db.update(f.schema.organizations).set({ status: "suspended" }).where(eq(f.schema.organizations.id, "org"));
  await assert.rejects(f.bookings.bookAppointment("patient", "patient", f.input, "fixture-inactive-org"), /not active/);
  assert.equal(count(f, "appointments"), 0);
  assert.equal(f.emails.size, 0);
});

test("invalid dates, durations, modes and idempotency keys are rejected before booking", async (t) => {
  const f = await prepared(t);
  const valid = {
    providerId: f.input.providerId, serviceLocationId: f.input.serviceLocationId, mode: "video",
    scheduledStart: f.time.start.toISOString(), scheduledEnd: f.time.end.toISOString(),
  };
  for (const override of [
    { scheduledStart: "not-a-date" },
    { scheduledStart: new Date(Date.now() - 60000).toISOString() },
    { scheduledStart: new Date(Date.now() + 61 * 86400000).toISOString() },
    { scheduledStart: new Date(f.time.start.valueOf() + 60000).toISOString() },
    { scheduledEnd: new Date(f.time.start.valueOf() + 20 * 60000).toISOString() },
    { scheduledEnd: new Date(f.time.start.valueOf() + 195 * 60000).toISOString() },
    { mode: "in_person", facilityId: null },
    { mode: "unknown" },
  ]) assert.throws(() => f.bookings.validateBookingInput({ ...valid, ...override }), { name: "AppointmentValidationError" });
  for (const key of [null, "", "short", "invalid key", "x".repeat(129)]) {
    assert.throws(() => f.bookings.validateIdempotencyKey(key), { name: "AppointmentValidationError" });
  }
  assert.equal(count(f, "appointments"), 0);
});
