// Operator-only fixture. It never creates or impersonates an authentication identity.
// The three users must first sign up through the isolated Clerk development instance.
export const stagingActorEmails = Object.freeze({
  patient: "qivaya-patient+clerk_test@example.com",
  provider: "qivaya-provider+clerk_test@example.com",
  admin: "qivaya-admin+clerk_test@example.com",
});

export function validateStagingFixtureTarget(inventory) {
  if (inventory?.environment !== "staging" ||
      inventory.vercel?.projectId !== "prj_l9gKn23TQwn13JaezT4h7QzBh1u5" ||
      inventory.cloudflare?.databaseId !== "75a0aa27-1c29-4e33-a481-7e42ae953675" ||
      inventory.cloudflare?.gatewayOrigin !== "https://qivaya-staging-d1.healthcompanionreyati.workers.dev" ||
      inventory.clerk?.instanceId !== "ins_3IYRI7bmyV7od1wyo0sf3K8Hn6C" ||
      inventory.productionDatabaseId === inventory.cloudflare.databaseId) {
    throw new Error("Fixture is restricted to the recorded isolated staging resources.");
  }
}

export function planStagingRoleFixture(inventory, identities, now = Date.now()) {
  validateStagingFixtureTarget(inventory);
  if (!Number.isSafeInteger(now) || now <= 0 || !Array.isArray(identities) || identities.length !== 3) {
    throw new Error("Three existing staging identities are required.");
  }
  const actors = {};
  for (const [role, email] of Object.entries(stagingActorEmails)) {
    const matches = identities.filter(row => row.email === email && row.status === "active" &&
      row.provider === "clerk" && row.identityStatus === "active" && /^user_[a-zA-Z0-9]+$/.test(row.subject));
    if (matches.length !== 1 || typeof matches[0].id !== "string" || !matches[0].id) {
      throw new Error("Each synthetic role needs one verified, application-linked Clerk identity.");
    }
    actors[role] = matches[0].id;
  }
  if (new Set(Object.values(actors)).size !== 3 || new Set(identities.map(row => row.subject)).size !== 3) {
    throw new Error("Role identities must be distinct.");
  }
  const org = "qv-stg-clinic-001";
  const facility = "qv-stg-facility-001";
  const provider = "qv-stg-provider-001";
  const service = "qv-stg-service-001";
  const statements = [];
  const insert = (table, columns, values) => statements.push({
    sql: `INSERT INTO ${table} (${columns.join(",")}) VALUES (${values.map(() => "?").join(",")})`,
    params: values,
  });
  insert("organizations", ["id", "name", "type", "status", "created_at", "updated_at"],
    [org, "SYNTHETIC — Qivaya staging clinic (not real care)", "clinic", "active", now, now]);
  insert("facilities", ["id", "organization_id", "name", "area", "status", "created_at", "updated_at"],
    [facility, org, "SYNTHETIC — Test consultation room", "Staging only", "active", now, now]);
  insert("organization_members", ["organization_id", "user_id", "role", "status", "created_at", "updated_at"],
    [org, actors.provider, "practitioner", "active", now, now]);
  insert("platform_roles", ["user_id", "role", "status", "created_at", "updated_at"],
    [actors.admin, "platform_admin", "active", now, now]);
  insert("provider_profiles", ["id", "user_id", "organization_id", "license_reference", "specialty", "languages_json", "bio_en", "verification_status", "published_at", "created_at", "updated_at"],
    [provider, actors.provider, org, "SYN-QV-STAGING-001", "Synthetic scheduling test", '["English","Arabic"]',
      "SYNTHETIC TEST PROFILE. Not a licensed care offering. Staging verification is only a workflow fixture.", "verified", now, now, now]);
  insert("provider_service_locations", ["id", "provider_id", "facility_id", "mode", "fee_qar", "slot_duration_minutes", "accepting_new_patients", "status", "created_at", "updated_at"],
    [service, provider, facility, "in_person", 0, 30, 1, "active", now, now]);
  for (let day = 0; day < 7; day++) {
    insert("provider_availability_windows", ["id", "service_location_id", "weekday", "start_minute", "end_minute", "timezone", "status", "created_at", "updated_at"],
      [`qv-stg-window-${day}`, service, day, 540, 1020, "Asia/Qatar", "active", now, now]);
  }
  insert("audit_events", ["id", "actor_user_id", "organization_id", "action", "resource_type", "resource_id", "outcome", "metadata_json", "created_at"],
    ["qv-stg-role-fixture-v1", null, org, "staging.synthetic_fixture.created", "staging_fixture", "role-acceptance-v1", "success",
      JSON.stringify({ classification: "synthetic_only", source: "operator_staging_setup", roles: ["patient", "practitioner", "platform_admin"], noRealVerification: true, noExternalDelivery: true }), now]);
  return { actors, organizationId: org, providerId: provider, serviceLocationId: service, statements };
}
