import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { uiModule } from "./fixtures/ui-module.mjs";

const require = createRequire(import.meta.url);
function harness(file, { path = "/admin", locale = "en", props = {} } = {}) {
  const source = readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: {
    jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText;
  const values = [];
  let cursor = 0;
  let load;
  let response = () => Promise.resolve(Response.json({ providers: [] }));
  const exports = {};
  const hooks = {
    ...React,
    useState(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = typeof initial === "function" ? initial() : initial;
      return [values[index], next => { values[index] = typeof next === "function" ? next(values[index]) : next; }];
    },
    useRef(initial) {
      const index = cursor++;
      if (!(index in values)) values[index] = { current: initial };
      return values[index];
    },
    useMemo: callback => callback(),
    useCallback(callback) { load = callback; return callback; },
    useEffect() {},
  };
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react") return hooks;
      if (name === "@/lib/ui-navigation-admin") return uiModule("lib/ui-navigation-admin.ts");
      if (name.endsWith("/ModalLayer")) return { default: ({ children }) => React.createElement("dialog", { open: true }, children) };
      if (name.endsWith("/Workspace")) return uiModule("app/ui/Workspace.tsx");
      if (name.endsWith("/Icon")) return uiModule("app/ui/Icon.tsx");
      if (name.endsWith(".module.css")) return { default: new Proxy({}, { get: (_, key) => String(key) }) };
      if (name === "next/navigation") return { usePathname: () => path };
      if (name.endsWith("/useReyatiLocale")) return { useReyatiLocale: () => [locale, () => {}] };
      if (name.endsWith("/PatientHeader")) return { default: () => null };
      if (name.endsWith("/reyati-i18n")) return { reyatiNumber: String, reyatiDate: String };
      if (name === "react/jsx-runtime") return require(name);
      throw new Error(`Unexpected dependency: ${name}`);
    },
    fetch: () => response(),
    window: { location: { search: "" } },
    URLSearchParams, DOMException, AbortController, queueMicrotask,
  });
  function tree() { cursor = 0; return exports.default(props); }
  tree();
  return {
    tree, html: () => renderToStaticMarkup(tree()),
    navigate(next) { path = next; },
    respond(status, body) { response = () => Promise.resolve(Response.json(body, { status })); },
    load: () => load(),
  };
}
function find(element, predicate) {
  if (!element || typeof element !== "object") return null;
  if (predicate(element)) return element;
  for (const child of React.Children.toArray(element.props?.children)) {
    const found = find(child, predicate);
    if (found) return found;
  }
  return null;
}
const input = page => find(page.tree(), node => node.type === "input");
const providerFixture = {
  id: "synthetic-provider", name: "Synthetic Clinician", specialty: "Test care", gender: "Female", languages: ["English"],
  services: [{ id: "synthetic-service", facilityId: null, facilityName: "Synthetic facility", area: "Test area", mode: "in_person", feeQar: 0, slotDurationMinutes: 30 }],
};
async function discovery(locale = "en") {
  const page = harness("app/providers/page.tsx", { path: "/providers", locale });
  page.respond(200, { providers: [providerFixture] });
  await page.load();
  return page;
}

test("admin search includes core routes in English and Arabic", () => {
  for (const [query, href] of [["Organizations", "/admin/organizations"], ["التدقيق", "/admin/audit"], ["Platform access", "/admin/access"]]) {
    const page = harness("app/components/AdminNavigation.tsx", { props: { ar: false } });
    input(page).props.onChange({ target: { value: query } });
    assert.ok(page.html().includes(`href="${href}"`));
    assert.doesNotMatch(page.html(), /No matching workspaces/);
    assert.match(page.html(), /role="status"/);
  }
});
test("admin no-results recovery clears by button and Escape", () => {
  const page = harness("app/components/AdminNavigation.tsx", { props: { ar: false } });
  input(page).props.onChange({ target: { value: "unknown-workspace-test" } });
  assert.match(page.html(), /No matching workspaces/);
  find(page.tree(), node => node.type === "button").props.onClick();
  assert.match(page.html(), /href="\/admin\/organizations"/);
  input(page).props.onChange({ target: { value: "missing" } });
  let prevented = false;
  input(page).props.onKeyDown({ key: "Escape", preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  assert.equal(input(page).props.value, "");
});
test("admin current group opens using a real details attribute and current link semantics", () => {
  const page = harness("app/components/AdminNavigation.tsx", { path: "/admin/retention-automation", props: { ar: false } });
  assert.match(page.html(), /<details open="">/);
  assert.match(page.html(), /href="\/admin\/retention-automation" aria-current="page"/);
  assert.doesNotMatch(page.html(), /defaultOpen/);
});
test("mobile navigation follows route changes and does not confuse providers with provider console", () => {
  const page = harness("app/components/MobileDock.tsx", { path: "/providers" });
  assert.match(page.html(), /aria-label="Patient navigation"/);
  page.navigate("/provider/services");
  assert.match(page.html(), /aria-label="Provider navigation"/);
  assert.match(page.html(), /href="\/provider\/services" aria-current="page"/);
  page.navigate("/admin/audit");
  assert.match(page.html(), /aria-label="Administration navigation"/);
  assert.match(page.html(), /href="\/admin\/audit" aria-current="page"/);
});
test("mobile dock is absent from authentication and nested verification routes", () => {
  const page = harness("app/components/MobileDock.tsx");
  for (const path of ["/auth", "/sign-in", "/sign-in/factor-one", "/sign-up/verify-email-address", "/signin-with-chatgpt", "/signout", "/demo"]) {
    page.navigate(path);
    assert.equal(page.html(), "", path);
  }
  page.navigate("/account/profile");
  assert.match(page.html(), /Patient navigation/);
});
test("filtered provider misses are not misreported as an unpublished catalogue", async () => {
  const page = await discovery();
  input(page).props.onChange({ target: { value: "missing clinician" } });
  assert.match(page.html(), /No providers match your search/);
  assert.doesNotMatch(page.html(), /No providers are published yet|Set up provider services/);
  find(page.tree(), node => node.type === "button" && node.props.children === "Show all providers").props.onClick();
  assert.match(page.html(), /Synthetic Clinician/);
  assert.doesNotMatch(page.html(), /No providers match/);
});
test("provider search trims whitespace and provides the Arabic recovery state", async () => {
  const page = await discovery("ar");
  input(page).props.onChange({ target: { value: "  Synthetic Clinician  " } });
  assert.match(page.html(), /Synthetic Clinician/);
  input(page).props.onChange({ target: { value: "غير موجود" } });
  assert.match(page.html(), /لا توجد نتائج تطابق بحثك/);
});
test("care-search form submission moves focus and scroll to results without navigation", async () => {
  const page = await discovery();
  const calls = [];
  find(page.tree(), node => node.props?.id === "provider-search-results").props.ref.current = {
    focus(options) { calls.push(["focus", options.preventScroll]); },
    scrollIntoView(options) { calls.push(["scroll", options.block]); },
  };
  const form = find(page.tree(), node => node.type === "form" && node.props.role === "search");
  form.props.onSubmit({ preventDefault() { calls.push(["prevent"]); } });
  assert.deepEqual(calls, [["prevent"], ["focus", true], ["scroll", "start"]]);
  assert.match(renderToStaticMarkup(form), /<button[^>]*type="submit"/);
});
test("failed catalogue reload removes stale results and avoids false zero success", async () => {
  const page = await discovery();
  page.respond(503, {});
  await page.load();
  assert.match(page.html(), /Provider directory unavailable/);
  assert.doesNotMatch(page.html(), /Synthetic Clinician|0 verified providers|No providers are published yet/);
});
test("an empty unfiltered catalogue offers patient support instead of staff onboarding", async () => {
  const page = harness("app/providers/page.tsx");
  await page.load();
  assert.match(page.html(), /No providers are published yet/);
  assert.match(page.html(), /href="\/support"/);
  assert.doesNotMatch(page.html(), /Set up provider services/);
});
test("compact navigation and search retain explicit width and focus contracts", () => {
  const css = readFileSync(new URL("../app/universal-ui-completion.css", import.meta.url), "utf8");
  assert.match(css, /nav:not\(\.admin-navigation\)/);
  assert.match(css, /\.admin-nav-search input \{[\s\S]*?flex: 1 1 0;[\s\S]*?min-width: 0;/);
  assert.match(css, /#provider-search-results \{\s*scroll-margin-block-start: 7rem;/);
  assert.match(css, /@media \(max-width: 640px\) \{[\s\S]*?\.provider-care-search > button \{ width: 100%; \}/);
  assert.doesNotMatch(css, /padding-block-end: 96px !important/);
});
