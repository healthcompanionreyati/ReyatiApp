import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
const { chromium } = await import(pathToFileURL(process.env.QIVAYA_PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ headless: true });
const results = [];
try {
  for (const lang of ["en", "ar"]) {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await context.addInitScript((lang) => localStorage.setItem("reyati.locale", lang), lang);
    await context.route("**/api/**", async (route) => {
      assert.ok(["GET", "HEAD"].includes(route.request().method()), "No data writes allowed");
      await route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "Synthetic restricted workspace" }) });
    });
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:3020/admin/integration-network", { waitUntil: "networkidle" });
    await page.locator('[data-qv-hydrated="true"]').waitFor();
    const skip = page.locator("a.skip-link");
    await skip.focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.evaluate(() => document.activeElement?.id), "qivaya-page-content");
    const opener = page.getByRole("button", { name: lang === "ar" ? "فتح قائمة التنقل" : "Open navigation menu" });
    await opener.click();
    const menu = page.locator("#qv-workspace-menu");
    await menu.waitFor();
    const search = menu.getByRole("searchbox");
    await search.fill(lang === "ar" ? "الشهادات" : "Certificates");
    assert.equal(await menu.locator('a[href="/admin/integration-certificates"]').count(), 1);
    // Native dialogs can yield Tab to browser chrome, but never background controls.
    for (let index = 0; index < 10; index++) {
      await page.keyboard.press("Tab");
      const focus = await page.evaluate(() => ({ contained: Boolean(document.activeElement?.closest('dialog:modal')), browserChrome: document.activeElement === document.body && !document.hasFocus(), modal: Boolean(document.querySelector('dialog:modal')) }));
      assert.equal(focus.modal && (focus.contained || focus.browserChrome), true, JSON.stringify({ lang, index, ...focus }));
      if (focus.browserChrome) {
        await page.keyboard.press("Tab");
        assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog:modal'))), true, "Tab returns from browser chrome to the modal");
      }
    }
    // Search inputs consume Escape to clear their query; exercise dialog dismissal
    // from the close control, independently of the browser's search interaction.
    await menu.getByRole("button", { name: lang === "ar" ? "إغلاق القائمة" : "Close navigation" }).focus();
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "detached" });
    assert.equal(await opener.evaluate((node) => node === document.activeElement), true);
    results.push({ lang, skipTarget: true, searchableIntegrationRoute: true, focusContained: true, escapeRestoresOpener: true });
    await context.close();
  }
} finally { await browser.close(); }
await mkdir("work/operations-ui-acceptance", { recursive: true });
await writeFile("work/operations-ui-acceptance/keyboard.json", JSON.stringify({ syntheticPresentationOnly: true, results }, null, 2));
console.log(JSON.stringify(results));
