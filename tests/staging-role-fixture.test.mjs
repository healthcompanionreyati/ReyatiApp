import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { planStagingRoleFixture, stagingActorEmails } from "../scripts/staging-role-fixture.mjs";

const root = new URL("../", import.meta.url);
const inventory = JSON.parse(readFileSync(new URL("config/staging-resources.json", root), "utf8"));
const identities = Object.entries(stagingActorEmails).map(([role, email]) => ({
  id: role, email, status: "active", provider: "clerk", identityStatus: "active", subject: `user_${role}`,
}));
test("staging role fixture rejects production, missing and cross-role identities", () => {
  assert.throws(() => planStagingRoleFixture({ ...inventory, environment: "production" }, identities));
  assert.throws(() => planStagingRoleFixture({ ...inventory, cloudflare: { ...inventory.cloudflare, databaseId: inventory.productionDatabaseId } }, identities));
  assert.throws(() => planStagingRoleFixture(inventory, identities.slice(1)));
  assert.throws(() => planStagingRoleFixture(inventory, identities.map(row => ({ ...row, id: "same" }))));
  assert.throws(() => planStagingRoleFixture(inventory, identities.map(row => ({ ...row, subject: "user_same" }))));
  assert.throws(() => planStagingRoleFixture(inventory, identities.map(row => ({ ...row, email: "real@example.com" }))));
  assert.throws(() => planStagingRoleFixture(inventory, identities.map(row => ({ ...row, provider: "legacy" }))));
});
test("fixture applies all migrations, preserves least privilege and refuses overwrite", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA foreign_keys = ON");
    const journal = JSON.parse(readFileSync(new URL("drizzle/meta/_journal.json", root), "utf8"));
    for (const { tag } of journal.entries) db.exec(readFileSync(new URL(`drizzle/${tag}.sql`, root), "utf8"));
    for (const row of identities) db.prepare("INSERT INTO users(id,auth_user_id,email,display_name,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?)")
      .run(row.id, `clerk:${row.subject}`, row.email, `SYNTHETIC ${row.id}`, "active", 1, 1);
    const fixture = planStagingRoleFixture(inventory, identities);
    assert.equal(fixture.statements.length, 14);
    db.exec("BEGIN");
    for (const { sql, params } of fixture.statements) db.prepare(sql).run(...params);
    db.exec("COMMIT");
    assert.equal(db.prepare("SELECT count(*) n FROM platform_roles WHERE user_id='admin' AND role='platform_admin'").get().n, 1);
    assert.equal(db.prepare("SELECT count(*) n FROM organization_members WHERE user_id='provider' AND role='practitioner'").get().n, 1);
    assert.equal(db.prepare("SELECT count(*) n FROM platform_roles WHERE user_id!='admin'").get().n, 0);
    assert.equal(db.prepare("SELECT count(*) n FROM organization_members WHERE user_id!='provider'").get().n, 0);
    assert.equal(db.prepare("SELECT fee_qar FROM provider_service_locations").get().fee_qar, 0);
    assert.equal(db.prepare("SELECT count(*) n FROM provider_availability_windows").get().n, 7);
    assert.equal(db.prepare("PRAGMA foreign_key_check").all().length, 0);
    assert.throws(() => db.prepare(fixture.statements[0].sql).run(...fixture.statements[0].params));
  } finally { db.close(); }
});
