import { count, like } from "drizzle-orm";
import { getDb } from "@/db";
import { providerProfiles, users } from "@/db/schema";
import { reportOperationalError } from "@/lib/observability";
import { getPublishedProviderCatalog } from "@/lib/provider-catalog";
import { getStagingAuthState } from "@/lib/staging-auth";
import { resolveReleaseIdentity } from "@/lib/release-identity.mjs";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store", "Content-Type": "application/json" };

export async function GET() {
  const startedAt = Date.now();
  // Never derive staging privileges from a request Host or Vercel target alone.
  const staging = getStagingAuthState(process.env);
  const environment = staging.kind === "ready" ? "staging"
    : staging.kind === "blocked" ? "misconfigured"
    : process.env.VERCEL_ENV === "production" ? "production"
    : process.env.VERCEL_ENV === "preview" ? "preview"
    : process.env.VERCEL === "1" ? "unknown" : "local";
  const identity = resolveReleaseIdentity({
    gitCommit: process.env.VERCEL_GIT_COMMIT_SHA,
    suppliedCommit: process.env.QIVAYA_RELEASE_SHA,
    // Keep static property access: Next inlines the non-secret build stamp.
    buildCommit: process.env.QIVAYA_BUILD_RELEASE,
  });
  const checks = {
    application: "ok",
    configuration: staging.kind === "blocked" ? "unavailable" : "ok",
    release: identity.status,
    database: "not_checked",
    pilotData: "not_checked",
    providerCatalog: "not_checked",
  };
  const respond = () => {
    const pilotChecked = !["unavailable", "not_checked"].includes(checks.pilotData);
    const catalogChecked = !["unavailable", "not_checked"].includes(checks.providerCatalog);
    const operationalReady = checks.configuration === "ok" && checks.database === "ok" &&
      pilotChecked && catalogChecked;
    const blockers = [
      ...(checks.pilotData !== "ok" ? [`pilot_data_${checks.pilotData}`] : []),
      ...(checks.providerCatalog !== "ok" ? [`provider_catalog_${checks.providerCatalog}`] : []),
    ];
    const pilotReady = blockers.length === 0;
    const releaseReady = identity.status === "ok" ||
      (environment === "local" && identity.status === "local");
    // Only verified staging may be healthy with a deliberately minimal dataset.
    // Query failures, invalid configuration, and unknown releases still fail.
    const ready = operationalReady && releaseReady &&
      (staging.kind === "ready" || pilotReady);
    return Response.json({
      status: ready ? "ok" : "degraded",
      environment,
      operational: { status: operationalReady ? "ok" : "degraded" },
      checks,
      pilotReadiness: {
        status: !pilotChecked || !catalogChecked
          ? "unavailable" : pilotReady ? "ready" : "blocked",
        scope: "data-and-catalogue-only",
        requiredForHealth: staging.kind !== "ready",
        blockers,
      },
      release: identity.release,
      durationMs: Date.now() - startedAt,
    }, { status: ready ? 200 : 503, headers });
  };
  if (staging.kind === "blocked") return respond();

  try {
    const db = await getDb();
    // Separate probes keep catalogue failures from being mislabeled as a
    // database outage. Each failure still prevents a healthy HTTP response.
    const results = await Promise.allSettled([
      Promise.resolve().then(() => db.select({ value: count() }).from(users)),
      Promise.resolve().then(() => db.select({ value: count() }).from(providerProfiles)
        .where(like(providerProfiles.id, "qv-syn-provider-%"))),
      Promise.resolve().then(() => getPublishedProviderCatalog()),
    ]);
    const [database, pilotProfiles, catalog] = results;
    checks.database = database.status === "fulfilled" ? "ok" : "unavailable";
    if (pilotProfiles.status === "fulfilled") {
      const profileCount = Number(pilotProfiles.value[0]?.value ?? 0);
      checks.pilotData = profileCount >= 5 ? "ok" : profileCount > 0 ? "insufficient" : "missing";
    } else checks.pilotData = "unavailable";
    if (catalog.status === "fulfilled") {
      checks.providerCatalog = catalog.value.length >= 5 ? "ok" : catalog.value.length > 0 ? "insufficient" : "empty";
    } else checks.providerCatalog = "unavailable";
    for (const [index, result] of results.entries()) {
      if (result.status === "rejected") {
        reportOperationalError("application.health.check_failed", result.reason, {
          capability: "application_health", status: "failed",
          operation: ["database", "pilot_data", "provider_catalog"][index],
        });
      }
    }
  } catch (error) {
    checks.database = "unavailable";
    reportOperationalError("application.health.failed", error, { capability: "application_health", status: "failed" });
  }
  return respond();
}
