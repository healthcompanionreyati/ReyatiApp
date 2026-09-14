// Real Clerk rendering against its public development key; never submit credentials.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const base = new URL(process.env.QIVAYA_UI_BASE_URL ?? "http://127.0.0.1:3021");
assert.ok(["localhost", "127.0.0.1"].includes(base.hostname));
const { chromium } = await import(pathToFileURL(process.env.QIVAYA_PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ headless: true });
const results = [];
await mkdir("work/auth-entry-ui", { recursive: true });
try {
  for (const theme of ["light", "dark"]) {
    for (const width of process.argv.includes("--compact") ? [320] : [1440, 768, 390, 320]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme });
      await context.addInitScript((theme) => localStorage.setItem("qivaya.theme", theme), theme);
      await context.route("**/api/**", (route) => route.fulfill({ status: 401, contentType: "application/json", body: '{"error":"UI verification only"}' }));
      const page = await context.newPage();
      for (const path of ["/sign-in", "/sign-up"]) {
        const errors = [];
        const listener = (e) => errors.push(e.message);
        page.on("pageerror", listener);
        await page.goto(new URL(path, base).href, { waitUntil: "domcontentloaded" });
        await page.locator(".cl-headerTitle").waitFor({ timeout: 30000 });
        const measurement = await page.evaluate(() => {
          const rgb = (s) => s.match(/[\d.]+/g)?.slice(0, 3).map(Number);
          const lum = (s) => rgb(s).map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [.2126, .7152, .0722][i], 0);
          const contrast = (node) => {
            let backgroundNode = node;
            while (getComputedStyle(backgroundNode).backgroundColor === "rgba(0, 0, 0, 0)" && backgroundNode.parentElement) backgroundNode = backgroundNode.parentElement;
            const a = lum(getComputedStyle(node).color), b = lum(getComputedStyle(backgroundNode).backgroundColor);
            return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
          };
          const selectors = [".cl-headerTitle", ".cl-headerSubtitle", ".cl-formFieldLabel", ".cl-formFieldInput", ".cl-socialButtonsBlockButtonText", ".cl-footerActionText", ".cl-formButtonPrimary"];
          return {
            theme: document.documentElement.dataset.theme,
            overflow: document.documentElement.scrollWidth > innerWidth + 1,
            contrast: selectors.flatMap(selector => [...document.querySelectorAll(selector)].filter(n => n.getBoundingClientRect().height > 0).map(n => ({ selector, ratio: contrast(n) }))),
            overlay: Boolean(document.querySelector("[data-nextjs-dialog]")),
          };
        });
        await page.screenshot({ path: `work/auth-entry-ui/${theme}-${width}-${path.slice(1)}.png`, fullPage: true });
        const passed = !measurement.overflow && !measurement.overlay && measurement.theme === theme && measurement.contrast.length >= 5 && measurement.contrast.every(c => c.ratio >= 4.5) && !errors.length;
        results.push({ theme, width, path, passed, ...measurement, errors });
        page.off("pageerror", listener);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await writeFile("work/auth-entry-ui/results.json", JSON.stringify({ credentialSubmissions: 0, hostedChanges: 0, results }, null, 2));
}
console.log(JSON.stringify({ checks: results.length, failed: results.filter(r => !r.passed) }, null, 2));
assert.ok(results.every(r => r.passed));
