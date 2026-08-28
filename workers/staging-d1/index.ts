import { createHash, timingSafeEqual } from "node:crypto";
import inventory from "../../config/staging-resources.json";
import { readBoundedJson } from "../../lib/bounded-json";

type Statement = { sql: string; params: (string | number | null)[] };
const headers = {
  "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};
const error = (status: number, code: string) => Response.json({ success: false, code }, { status, headers });
const object = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

function statement(v: unknown): v is Statement {
  return object(v) && Object.keys(v).every(k => k === "sql" || k === "params") &&
    typeof v.sql === "string" && v.sql.trim().length > 0 && v.sql.length <= 32768 &&
    Array.isArray(v.params) && v.params.length <= 100 && v.params.every(p =>
      p === null || typeof p === "string" || (typeof p === "number" && Number.isFinite(p)));
}

// The only database capability is env.DB, pinned by this Worker's reviewed
// config. No account credential, URL-selected database, migration/exec endpoint,
// user identity header, CORS grant, or outbound fetch exists here.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const expectedId = inventory.cloudflare.databaseId;
    if (env.QIVAYA_ENVIRONMENT !== "staging" || !expectedId ||
        expectedId === inventory.productionDatabaseId || env.STAGING_DATABASE_ID !== expectedId ||
        !env.DB || !/^[a-f0-9]{64}$/.test(env.QIVAYA_STAGING_D1_TOKEN ?? "")) {
      return error(503, "gateway_not_configured");
    }
    const url = new URL(request.url);
    if (url.search || !["/query", "/raw"].includes(url.pathname)) return error(404, "not_found");
    if (request.method !== "POST") return error(405, "method_not_allowed");
    if (request.headers.has("Origin")) return error(403, "server_only");
    const authorization = request.headers.get("Authorization") ?? "";
    if (!/^Bearer [a-f0-9]{64}$/.test(authorization) ||
        !timingSafeEqual(createHash("sha256").update(authorization.slice(7)).digest(),
          createHash("sha256").update(env.QIVAYA_STAGING_D1_TOKEN).digest())) return error(401, "unauthorized");
    if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
      return error(415, "json_required");
    }
    let payload: unknown;
    try { payload = await readBoundedJson(request.body, 262144); }
    catch { return error(400, "invalid_payload"); }
    const batch = object(payload) && Object.keys(payload).length === 1 && Array.isArray(payload.batch)
      ? payload.batch : null;
    if (batch ? (url.pathname !== "/query" || batch.length === 0 || batch.length > 50 || !batch.every(statement))
      : !statement(payload)) return error(400, "invalid_statement");
    try {
      const prepare = (item: Statement) => env.DB.prepare(item.sql).bind(...item.params);
      let result: unknown;
      if (batch) {
        // One atomic D1 batch: never sequential writes with partial commit.
        result = await env.DB.batch(batch.map(prepare));
      } else if (statement(payload)) {
        const prepared = prepare(payload);
        result = url.pathname === "/raw"
          ? { rows: await prepared.raw({ columnNames: true }) }
          : [await prepared.all()];
      }
      return Response.json({ success: true, databaseId: expectedId, result }, { headers });
    } catch {
      // SQL, values, credentials and database error strings must not reach logs.
      console.error(JSON.stringify({ event: "staging_d1_query_failed" }));
      return error(502, "database_operation_failed");
    }
  },
} satisfies ExportedHandler<Env>;
