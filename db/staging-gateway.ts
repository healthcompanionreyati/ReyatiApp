import { readBoundedJson } from "../lib/bounded-json";
import { isStagingGatewayOrigin } from "../lib/staging-gateway-config.mjs";

type StatementPayload = { sql: string; params: unknown[] };
const record = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const failure = () => new Error("Staging database request failed; check gateway configuration and service status.");

function isResult(v: unknown): v is D1Result {
  if (!record(v) || v.success !== true || !Array.isArray(v.results) || !record(v.meta)) return false;
  const meta = v.meta;
  return typeof meta.changed_db === "boolean" &&
    ["duration", "size_after", "rows_read", "rows_written", "last_row_id", "changes"]
      .every(key => typeof meta[key] === "number" && Number.isFinite(meta[key]));
}

class GatewayStatement implements D1PreparedStatement {
  constructor(readonly database: StagingGatewayDatabase, readonly sql: string, readonly params: unknown[] = []) {}
  bind(...values: unknown[]) {
    return new GatewayStatement(this.database, this.sql, values.map(v => typeof v === "boolean" ? Number(v) : v));
  }
  async all<T = Record<string, unknown>>(): Promise<D1Result<T>> {
    // T describes the caller's SQL projection; the transport envelope is validated.
    return (await this.database.query([this]))[0] as D1Result<T>;
  }
  run<T = Record<string, unknown>>() { return this.all<T>(); }
  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const row = (await this.all<Record<string, unknown>>()).results[0];
    return (column ? row?.[column] ?? null : row ?? null) as T | null;
  }
  raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>;
  raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>;
  async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[] | [string[], ...T[]]> {
    const [columns, ...rows] = await this.database.raw(this);
    return options?.columnNames ? [columns, ...rows as T[]] : rows as T[];
  }
}

// D1-shaped transport only. This client has no Cloudflare account credentials
// and never retries a write or follows redirects carrying its gateway secret.
export class StagingGatewayDatabase implements D1Database {
  constructor(private readonly origin: string, private readonly token: string, private readonly databaseId: string) {
    if (!isStagingGatewayOrigin(origin) || !/^[a-f0-9]{64}$/.test(token) || !/^[a-f0-9-]{36}$/i.test(databaseId)) {
      throw new Error("Staging database configuration is unavailable.");
    }
  }
  prepare(sql: string) { return new GatewayStatement(this, sql); }
  async batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]> {
    if (!statements.every(s => s instanceof GatewayStatement && s.database === this)) throw failure();
    return await this.query(statements as GatewayStatement[], true) as D1Result<T>[];
  }
  async query(statements: GatewayStatement[], batch = false): Promise<D1Result[]> {
    const result = await this.send("/query", batch ? { batch: statements.map(this.payload) } : this.payload(statements[0]));
    if (!Array.isArray(result) || result.length !== statements.length || !result.every(isResult)) throw failure();
    return result;
  }
  async raw(statement: GatewayStatement): Promise<[string[], ...unknown[][]]> {
    const result = await this.send("/raw", this.payload(statement));
    if (!record(result) || !Array.isArray(result.rows) || result.rows.length === 0 ||
        !result.rows.every(Array.isArray) || !result.rows[0].every((c: unknown) => typeof c === "string")) throw failure();
    return result.rows as [string[], ...unknown[][]];
  }
  private payload(statement: GatewayStatement): StatementPayload { return { sql: statement.sql, params: statement.params }; }
  async exec(): Promise<never> { throw new Error("Use tracked staging migrations; exec is not exposed by the gateway."); }
  withSession(): never { throw new Error("Staging gateway sessions are not supported; use an atomic batch."); }
  async dump(): Promise<never> { throw new Error("Staging gateway does not expose database exports."); }

  private async send(path: "/query" | "/raw", payload: StatementPayload | { batch: StatementPayload[] }): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const body = JSON.stringify(payload);
      if (new TextEncoder().encode(body).byteLength > 262144) throw failure();
      const response = await fetch(this.origin + path, {
        method: "POST", redirect: "error", cache: "no-store", signal: controller.signal,
        headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" }, body,
      });
      if (!response.ok) { await response.body?.cancel(); throw failure(); }
      const envelope = await readBoundedJson(response.body, 8388608);
      if (!record(envelope) || envelope.success !== true || envelope.databaseId !== this.databaseId) throw failure();
      return envelope.result;
    } catch { throw failure(); }
    finally { clearTimeout(timeout); }
  }
}
