import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import { drizzle } from "drizzle-orm/d1";

const require = createRequire(import.meta.url);
const projectRoot = new URL("../../", import.meta.url);
const journal = JSON.parse(readFileSync(new URL("drizzle/meta/_journal.json", projectRoot), "utf8"));
const migrations = journal.entries.map(({ tag }) => {
  if (!/^\d{4}_[a-z0-9_]+$/.test(tag)) throw new Error("Unexpected migration name");
  return readFileSync(new URL("drizzle/" + tag + ".sql", projectRoot), "utf8");
});
const modules = new Set([
  "db/schema", "lib/authorization", "lib/appointments", "lib/provider-management",
  "lib/notification-center", "lib/provider-patients",
]);
const compiled = new Map([...modules].map((name) => [name, ts.transpileModule(
  readFileSync(new URL(name + ".ts", projectRoot), "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } },
).outputText]));

// Local-only D1-shaped adapter. It has no credentials, file path input, or network.
// Batch rollback, indexes, constraints and triggers run in real SQLite. It is not
// an emulator for Cloudflare consistency, transport errors or distributed races.
function d1Adapter(sqlite) {
  function prepare(sql, values = []) {
    return {
      bind(...next) { return prepare(sql, next); },
      async raw() {
        // Node 22 returns objects. A subquery gives duplicate selected columns
        // distinct keys, preserving their order for Drizzle's positional mapper.
        const query = /^select\b/i.test(sql.trim()) ? "select * from (" + sql + ")" : sql;
        return sqlite.prepare(query).all(...values).map((row) => Object.values(row));
      },
      execute() {
        const statement = sqlite.prepare(sql);
        if (/^select\b|\breturning\b/i.test(sql.trim())) {
          return { success: true, results: statement.all(...values), meta: { changes: 0 } };
        }
        const result = statement.run(...values);
        return { success: true, results: [], meta: { changes: Number(result.changes), last_row_id: Number(result.lastInsertRowid) } };
      },
      async all() { return this.execute(); },
      async run() { return this.execute(); },
    };
  }
  return {
    prepare,
    async batch(statements) {
      sqlite.exec("BEGIN");
      try {
        const results = statements.map((statement) => statement.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

export async function schedulingDatabase(t) {
  const sqlite = new DatabaseSync(":memory:");
  t.after(() => sqlite.close());
  sqlite.exec("PRAGMA foreign_keys = ON");
  for (const migration of migrations) sqlite.exec(migration);
  const db = drizzle(d1Adapter(sqlite));
  const emails = new Map();
  const cache = new Map();
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    if (!modules.has(name)) throw new Error("Unexpected scheduling module: " + name);
    const exports = {};
    cache.set(name, exports);
    runInNewContext(compiled.get(name), {
      exports,
      require(dependency) {
        if (dependency === "@/db") return { getDb: async () => db };
        if (dependency === "@/lib/communications/outbox") return {
          recordTransactionalEmailIntent: async (intent) => { emails.set(intent.dedupeKey, intent); },
        };
        if (dependency.startsWith("@/")) return load(dependency.slice(2));
        if (dependency === "drizzle-orm" || dependency === "drizzle-orm/sqlite-core") return require(dependency);
        throw new Error("Unexpected scheduling dependency: " + dependency);
      },
      Date, Error, crypto: { randomUUID }, URLSearchParams,
      fetch() { throw new Error("Network is forbidden in scheduling fixtures"); },
    }, { filename: name + ".ts" });
    return exports;
  }
  const schema = load("db/schema");
  const now = new Date();
  const actors = ["patient", "patient-two", "provider", "other-provider", "pending-provider", "admin"];
  await db.insert(schema.users).values(actors.map((id) => ({
    id, authUserId: "synthetic:" + id, email: id + "@example.invalid",
    displayName: "SYNTHETIC " + id, status: "active", createdAt: now, updatedAt: now,
  })));
  await db.insert(schema.organizations).values(["org", "other-org"].map((id) => ({
    id, name: "SYNTHETIC " + id, type: "clinic", status: "active", createdAt: now, updatedAt: now,
  })));
  await db.insert(schema.organizationMembers).values([
    { organizationId: "org", userId: "provider" },
    { organizationId: "org", userId: "pending-provider" },
    { organizationId: "other-org", userId: "other-provider" },
  ].map((row) => ({ ...row, role: "practitioner", status: "active", createdAt: now, updatedAt: now })));
  await db.insert(schema.platformRoles).values({
    userId: "admin", role: "platform_admin", status: "active", createdAt: now, updatedAt: now,
  });
  await db.insert(schema.providerProfiles).values(["provider", "other-provider", "pending-provider"].map((id) => ({
    id: id + "-profile", userId: id, organizationId: id === "other-provider" ? "other-org" : "org",
    licenseReference: "SYN-" + id.toUpperCase(), specialty: "Synthetic scheduling fixture",
    languagesJson: '["English"]', bioEn: "SYNTHETIC ONLY. Never used for real care.", yearsExperience: 1,
    verificationStatus: id === "pending-provider" ? "pending" : "verified", publishedAt: null,
    createdAt: now, updatedAt: now,
  })));
  await db.insert(schema.patientProfiles).values(["patient", "patient-two"].map((id) => ({
    id: id + "-profile", userId: id, profileStatus: "incomplete", createdAt: now, updatedAt: now,
  })));
  return { db, schema, sqlite, emails, load, migrationCount: migrations.length };
}
