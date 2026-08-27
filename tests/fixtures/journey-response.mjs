export const sessions = { patient: "role=patient", provider: "role=provider", admin: "role=admin" };
export const apiBodies = {
  "/api/me": { user: { id: "synthetic-private-id", status: "active" }, memberships: [] },
  "/api/patient/records": { records: [], delegated: false },
  "/api/document-capture": { data: { module: "document_capture", records: [] } },
  "/api/provider/setup": { data: { profile: { id: "synthetic-provider-id", organizationId: "synthetic-org", verificationStatus: "verified" }, canManage: true, memberships: [{ organizationId: "synthetic-org", role: "practitioner" }], facilities: [], services: [], windows: [] } },
  "/api/provider/appointments": { appointments: [] },
  "/api/provider/patients": { patients: [], truncated: false },
  "/api/admin/overview": { data: { metrics: {}, recentActivity: [] } },
  "/api/admin/organizations": { data: { organizations: [] } },
  "/api/admin/audit": { data: { events: [] } },
};
export function healthyResponse(url, init) {
  const path = new URL(url).pathname;
  const role = init.headers.Cookie.replace("role=", "");
  const denied = (role === "patient" && path.startsWith("/api/provider/")) || (role !== "admin" && path.startsWith("/api/admin/"));
  const json = path.startsWith("/api/");
  return new Response(denied ? '{"error":"forbidden"}' : json ? JSON.stringify(apiBodies[path]) : "<title>Qivaya</title><main>Workspace</main>", {
    status: denied ? 403 : 200,
    headers: { "Content-Type": json ? "application/json" : "text/html", "Cache-Control": "private, no-store" },
  });
}
