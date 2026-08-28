/**
 * Minimal bridge types shared by the browser application and Worker entrypoint.
 * Runtime-complete Worker types are generated and checked separately because
 * loading them into the browser tsconfig replaces several incompatible DOM
 * globals.
 */
// SQL-only D1 contract, aligned with the separately generated Worker types.
// Keep DOM/Worker globals out of the Next.js type environment.
interface D1Meta {
  duration: number;
  size_after: number;
  rows_read: number;
  rows_written: number;
  last_row_id: number;
  changed_db: boolean;
  changes: number;
}
type D1Result<T = unknown> = {
  success: true;
  results: T[];
  meta: D1Meta & Record<string, unknown>;
  error?: never;
};
interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = unknown>(column: string): Promise<T | null>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  raw<T = unknown[]>(options: { columnNames: true }): Promise<[string[], ...T[]]>;
  raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>;
}
interface D1DatabaseSession {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  getBookmark(): string | null;
}
interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = unknown>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<{ count: number; duration: number }>;
  withSession(constraintOrBookmark?: string): D1DatabaseSession;
  dump(): Promise<ArrayBuffer>;
}

interface Fetcher {
  fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response>;
}

interface R2Object {
  readonly key: string;
  readonly size: number;
  readonly etag: string;
  readonly uploaded: Date;
  readonly httpMetadata?: { contentType?: string };
}

interface R2ObjectBody extends R2Object {
  readonly body: ReadableStream<Uint8Array>;
}

interface R2Bucket {
  head(key: string): Promise<R2Object | null>;
  get(key: string): Promise<R2ObjectBody | null>;
  put(key: string, value: ReadableStream<Uint8Array> | ArrayBuffer | Uint8Array, options?: { httpMetadata?: { contentType?: string }; customMetadata?: Record<string, string> }): Promise<R2Object>;
  delete(key: string): Promise<void>;
}

declare module "cloudflare:workers" {
  export const env: {
    DB: D1Database;
    DOCUMENTS?: R2Bucket;
    DOCUMENT_SCAN_PROVIDER?: string;
    DOCUMENT_SCAN_SIGNING_SECRET?: string;
    DOCUMENT_DELETION_SIGNING_SECRET?: string;
    DOCUMENT_CLEANUP_SIGNING_SECRET?: string;
    DOCUMENT_SCAN_RECOVERY_SIGNING_SECRET?: string;
    PLATFORM_BOOTSTRAP_EMAIL?: string;
    RESEND_API_KEY?: string;
    RESEND_FROM_EMAIL?: string;
    RESEND_REPLY_TO_EMAIL?: string;
    REYATI_APP_URL?: string;
    CONTACT_VERIFICATION_SIGNING_KEY?: string;
    FAMILY_INVITATION_SIGNING_KEY?: string;
    RESEND_WEBHOOK_SIGNING_SECRET?: string;
    STRIPE_SECRET_KEY?: string;
    STRIPE_WEBHOOK_SECRET?: string;
    QIVAYA_STRIPE_PAYMENTS?: string;
    QIVAYA_STRIPE_MODE?: string;
    QIVAYA_STRIPE_REFUNDS?: string;
    QIVAYA_STRIPE_RECONCILIATION?: string;
  };
}
