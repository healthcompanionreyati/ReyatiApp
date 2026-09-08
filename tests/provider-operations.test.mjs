import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL(`../${p}`, import.meta.url), "utf8");
test("provider operations schemas are durable and indexed", async () => {
  const s = await read("db/provider-operations-schema.ts");
  for (const x of [
    "provider_access_proposals",
    "provider_access_events",
    "provider_access_rehearsals",
    "scheduling_rule_sets",
    "scheduling_rule_events",
    "scheduling_rule_rehearsals",
    "index(",
  ])
    assert.ok(s.includes(x));
});
test("provider access boundaries are central and disabled", async () => {
  const s = await read("lib/foundation-flags.ts");
  for (const x of [
    "providerAccessOutboundInvitationDelivery",
    "providerAccessRuntimeRoleMutation",
    "providerAccessAutomaticApproval",
    "providerAccessCrossTenantAccess",
    "providerAccessClinicalRecordDisclosure",
  ])
    assert.ok(s.includes(`${x}: false`));
});
test("scheduling boundaries are central and disabled", async () => {
  const s = await read("lib/foundation-flags.ts");
  for (const x of [
    "schedulingAutomaticSlotPublication",
    "schedulingExternalCalendarWrite",
    "schedulingAppointmentMutation",
    "schedulingOverlapOverride",
    "schedulingCapacityInference",
  ])
    assert.ok(s.includes(`${x}: false`));
});
test("access proposals use non-identifying references and least privilege", async () => {
  const s = await read("lib/provider-operations.ts");
  assert.ok(s.includes("Use a non-identifying staff reference"));
  for (const x of [
    "locationScopesJson",
    "requestedRole",
    "purposeCode",
    "expiresAt",
  ])
    assert.ok(s.includes(x));
});
test("team access requires independent review and never mutates membership", async () => {
  const s = await read("lib/provider-operations.ts");
  assert.ok(s.includes("preparedByUserId===userId"));
  assert.ok(s.includes("runtimeRoleChanged:false"));
  assert.ok(s.includes("invitationSent:false"));
  assert.doesNotMatch(s, /insert\(organizationMembers\)/);
});
test("scheduling rules validate windows and bounded operating policy", async () => {
  const s = await read("lib/provider-operations.ts");
  for (const x of [
    "endMinute must follow startMinute",
    "bookingHorizonDays",
    "bufferBeforeMinutes",
    "bufferAfterMinutes",
    "confirmationMode",
  ])
    assert.ok(s.includes(x));
});
test("scheduling authoring is tenant scoped", async () => {
  const s = await read("lib/provider-operations.ts"),
    api = await read("app/api/provider/schedule-rules/route.ts");
  assert.ok(s.includes("createOwnedSchedulingRuleSet"));
  assert.ok(
    s.includes("eq(providerProfiles.organizationId,op.organizationId)"),
  );
  assert.ok(
    api.includes("createOwnedSchedulingRuleSet as createSchedulingRuleSet"),
  );
});
test("impact preview counts future live appointments without mutation", async () => {
  const s = await read("lib/provider-operations.ts");
  assert.ok(s.includes("impact_previewed"));
  assert.ok(
    s.includes("affectedAppointmentCount:impacted,appointmentsChanged:0"),
  );
  assert.doesNotMatch(s, /update\(appointments\)/);
});
test("schedule submission requires a current impact preview", async () => {
  const s = await read("lib/provider-operations.ts");
  assert.ok(s.includes("!row.impactPreviewedAt"));
  assert.ok(s.includes("preview impact before submission"));
});
test("provider APIs are private authenticated rate limited and conflict aware", async () => {
  const s =
    (await read("app/api/provider/team-access/route.ts")) +
    (await read("app/api/provider/schedule-rules/route.ts"));
  for (const x of [
    "getOrCreateCurrentUser",
    "enforceWriteRateLimit",
    "AuthenticationRequiredError",
    "ProviderOperationsConflictError",
  ])
    assert.ok(s.includes(x));
});
test("platform governance is aggregate only", async () => {
  const s =
    (await read("lib/provider-operations.ts")) +
    (await read("app/admin/provider-operations-governance/page.tsx"));
  assert.ok(s.includes("aggregateOnly:true"));
  assert.ok(s.includes("No staff references"));
});
test("both rehearsals are synthetic with zero operational effects", async () => {
  const s = await read("lib/provider-operations.ts");
  for (const x of [
    "scenarioCount:24",
    "roleChangesApplied:0",
    "invitationsSent:0",
    "scenarioCount:28",
    "appointmentsChanged:0",
    "slotsPublished:0",
    "externalCalendarWrites:0",
  ])
    assert.ok(s.includes(x));
});
test("provider surfaces are bilingual RTL responsive and recoverable", async () => {
  const s =
    (await read("app/provider/team-access/page.tsx")) +
    (await read("app/provider/schedule-rules/page.tsx")) +
    (await read("app/components/ProviderGovernanceWorkspace.tsx")) +
    (await read("app/provider/team-access/provider-operations.module.css"));
  for (const x of [
    "useReyatiLocale",
    "ProviderGovernanceWorkspace",
    "data-ui-provider-governance",
    'role="alert"',
    "@media",
  ])
    assert.ok(s.includes(x));
});
test("batch is integrated into schema registry navigation and titles", async () => {
  const s =
    (await read("db/index.ts")) +
    (await read("lib/capability-registry.ts")) +
    (await read("app/provider/page.tsx")) +
    (await read("app/admin/page.tsx")) +
    (await read("app/components/AccessibilitySync.tsx"));
  for (const x of [
    "providerOperationsSchema",
    "provider_team_access_governance",
    "provider_scheduling_rules",
    "/provider/team-access",
    "/provider/schedule-rules",
    "/admin/provider-operations-governance",
  ])
    assert.ok(s.includes(x));
});
