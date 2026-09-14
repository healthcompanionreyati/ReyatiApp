// Presentation-only browser acceptance. Synthetic responses never leave localhost.
// This is not a replacement for authenticated staging or human AT acceptance.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const base = new URL(process.env.QIVAYA_UI_BASE_URL ?? "http://127.0.0.1:3020");
if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw Error("Synthetic UI checks require localhost");
const browserModule = process.env.QIVAYA_PLAYWRIGHT_MODULE;
const { chromium } = await import(browserModule ? pathToFileURL(browserModule).href : "playwright");
const output = resolve("work/operations-ui-acceptance");
await mkdir(output, { recursive: true });
const migrated = JSON.parse(await readFile("tests/operations-shell-migration-routes.json", "utf8")).map((file) => file.replace(/^app/, "").replace(/\/page.tsx$/, ""));
const samples = ["/", "/provider", "/admin", "/admin/audit", "/admin/patient-profiles", "/admin/integration-network", "/partner/insurance", "/admin/finance-controls"];
const profiles = [
  { name: "desktop", width: 1440, height: 1000, lang: "en", theme: "light" },
  { name: "tablet", width: 1024, height: 900, lang: "en", theme: "light" },
  { name: "phone", width: 390, height: 844, lang: "en", theme: "light" },
  { name: "compact-dark", width: 320, height: 800, lang: "en", theme: "dark" },
  { name: "rtl-dark", width: 820, height: 1180, lang: "ar", theme: "dark" },
];
const fixtures = {
  "/api/me": { user: { id: "synthetic-ui-patient", displayName: "Synthetic Test Patient", email: "synthetic-ui@example.invalid", status: "active" } },
  "/api/appointments": { appointments: [] },
  "/api/provider/appointments": { appointments: [] },
  "/api/admin/overview": { data: { operatorName: "Synthetic Operator", generatedAt: "2026-09-11T10:00:00Z", metrics: { pendingProviderReviews: 2, pendingOrganizationReviews: 1, openSupportCases: 0, criticalSupportCases: 0, activeOrganizations: 1, verifiedProviders: 2, activePlatformRoles: 3, pendingPlatformInvitations: 0 }, recentActivity: [] } },
  "/api/admin/audit": { data: { events: [], role: "security_auditor", metrics: { total: 0, recent30Days: 0 }, organizations: [], nextCursor: null } },
  "/api/admin/patient-profiles": { data: { role: "security_auditor", visibility: "aggregate_only", metrics: { profiles: 12, emergencyReferenceCount: 4, communicationSupportNeedsCount: 2 }, distributions: { languages: [{ key: "en", count: 8 }, { key: "ar", count: 4 }], completionStates: [{ key: "complete", count: 12 }], contactPreferences: [] }, rehearsals: [] } },
  "/api/admin/integration-network": { data: { notice: "Synthetic presentation fixture. No network changes.", proposals: [{ id: "synthetic-proposal", directionCode: "ingress", environmentCode: "sandbox", transportProfile: "https_443", sourceClass: "partner_edge", destinationClass: "reyati_api", purposeCode: "clinical_exchange", accessWindow: "temporary_24_hours", evidenceState: "not_started", status: "draft", version: 1 }] } },
  "/api/partner/insurance": { data: { payer: { organizationName: "Synthetic Test Partner" }, policies: [{ id: "synthetic-policy", patientName: "Synthetic Patient", planLabel: "Synthetic assessment-only plan with a deliberately long translated label", memberReference: "SYNTHETIC-REFERENCE-000000000000000000000000000000000", status: "inactive", eligibilityStatus: "pending", version: 1 }], requests: [] } },
};
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const profile of profiles) {
    const context = await browser.newContext({ viewport: { width: profile.width, height: profile.height }, colorScheme: profile.theme, reducedMotion: "reduce" });
    await context.addInitScript(({ lang, theme }) => { localStorage.setItem("reyati.locale", lang); localStorage.setItem("qivaya.theme", theme); }, profile);
    const blockedMutations = [];
    await context.route("**/api/**", async (route) => {
      const request = route.request();
      if (!["GET", "HEAD"].includes(request.method())) {
        blockedMutations.push(new URL(request.url()).pathname);
        return route.fulfill({ status: 405, contentType: "application/json", body: JSON.stringify({ error: "Presentation-only test" }) });
      }
      const url = new URL(request.url());
      const fixture = url.pathname === "/api/admin/integration-network" && url.searchParams.get("view") === "governance"
        ? { data: { role: "security_auditor", aggregateOnly: true, posture: [], rehearsals: [] } }
        : fixtures[url.pathname];
      return route.fulfill({ status: fixture ? 200 : 403, contentType: "application/json", body: JSON.stringify(fixture ?? { error: "Synthetic restricted workspace", message: "Synthetic restricted workspace" }) });
    });
    const page = await context.newPage();
    const paths = process.argv.includes("--all") && ["desktop", "phone"].includes(profile.name) ? [...new Set([...samples, ...migrated])] : samples;
    for (const path of paths) {
      const errors = [];
      const listener = (error) => errors.push(error.message);
      const consoleListener = (message) => { if (message.type() === "error" && /hydrat|Qivaya route recovery|Uncaught|TypeError|ReferenceError/i.test(message.text())) errors.push(message.text().slice(0, 250)); };
      page.on("pageerror", listener);
      page.on("console", consoleListener);
      await page.goto(new URL(path, base).href, { waitUntil: "networkidle", timeout: 60000 });
      await page.locator("main h1").first().waitFor({ timeout: 15000 });
      const layout = await page.evaluate(() => {
        const main = document.querySelector("main");
        const heading = main?.querySelector("h1");
        const rect = heading?.getBoundingClientRect();
        const box = main?.getBoundingClientRect();
        return {
          heading: heading?.textContent?.trim(),
          headings: main?.querySelectorAll("h1").length,
          headingWidth: Math.round(rect?.width ?? 0),
          mainWidth: Math.round(box?.width ?? 0),
          overflow: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) > innerWidth + 1,
          overlay: Boolean(document.querySelector("[data-nextjs-dialog],.vite-error-overlay")),
          theme: document.documentElement.dataset.theme,
          direction: document.documentElement.dir,
          clippedCardHeaders: [...(main?.querySelectorAll("article > header, section > header") ?? [])].filter((header) => {
            const bounds = header.getBoundingClientRect();
            return bounds.height > 0 && [...header.children].some((child) => {
              const rect = child.getBoundingClientRect();
              return rect.height > 0 && (rect.top < bounds.top - 1 || rect.bottom > bounds.bottom + 1);
            });
          }).length,
        };
      });
      const passed = !errors.length && !/fresh start|sign-in is not configured/.test(layout.heading) && layout.headings === 1 && layout.headingWidth >= Math.min(220, layout.mainWidth * 0.7) && !layout.overflow && !layout.overlay && !layout.clippedCardHeaders && layout.theme === profile.theme && layout.direction === (profile.lang === "ar" ? "rtl" : "ltr");
      results.push({ profile: profile.name, path, passed, ...layout, errors });
      if (samples.includes(path)) await page.screenshot({ path: resolve(output, `${profile.name}-${path.replace(/\//g, "_") || "home"}.png`), fullPage: true });
      page.off("pageerror", listener);
      page.off("console", consoleListener);
      if (!passed) console.log(JSON.stringify(results.at(-1)));
      if (results.length % 10 === 0) console.log(`${results.length} checks completed`);
    }
    if (blockedMutations.length) throw Error(`Unexpected mutation attempts: ${blockedMutations.join(", ")}`);
    console.log(`${profile.name}: ${paths.length} presentation checks completed`);
    await context.close();
  }
} finally {
  await browser.close();
  await writeFile(resolve(output, "results.json"), JSON.stringify({ syntheticPresentationOnly: true, realAuthenticationVerified: false, results }, null, 2));
}
const failed = results.filter((result) => !result.passed);
console.log(JSON.stringify({ checked: results.length, passed: results.length - failed.length, failed: failed.length, syntheticPresentationOnly: true }));
if (failed.length) process.exitCode = 1;
