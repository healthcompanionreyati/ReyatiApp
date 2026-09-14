import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { runInNewContext } from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import test from "node:test";
import ts from "typescript";

const require = createRequire(import.meta.url);
const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");
const routes = JSON.parse(read("tests/operations-shell-migration-routes.json"));

test("consolidated integration routes remain discoverable in global navigation", () => {
  const navigation = read("lib/ui-navigation-admin.ts");
  for (const file of routes.filter((file) => file.includes("/integration-") || file.includes("/exchange-reconciliation/"))) {
    const href = file.replace(/^app/, "").replace(/\/page\.tsx$/, "");
    assert.ok(navigation.includes(`href: "${href}"`), `${href}: missing navigation`);
  }
});

test("family appointment shortcuts require active, identified, consented access", () => {
  const source = read("app/family/page.tsx");
  assert.match(source, /item\.status\s*===\s*"active"\s*&&\s*item\.subjectUserId\s*&&\s*item\.appointmentsAccess\s*&&/);
  for (const destination of ["appointments", "providers"]) {
    assert.ok(source.includes(`/${destination}?subjectUserId=\${encodeURIComponent(item.subjectUserId)}`));
  }
});

function workspace(locale) {
  const exports = {};
  const code = ts.transpileModule(read("app/components/AdminOperationsWorkspace.tsx"), {
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS },
  }).outputText;
  runInNewContext(code, {
    exports,
    require(name) {
      if (name.endsWith(".module.css")) return { default: new Proxy({}, { get: (_, key) => String(key) }) };
      if (name.endsWith("ReyatiLocaleProvider")) return { useReyatiLocale: () => ({ lang: locale }) };
      if (name.endsWith("/Workspace")) return {
        Workspace: ({ children }) => React.createElement("div", { "data-qv-workspace": true }, children),
        PageHeading: ({ title, description, actions }) => React.createElement("header", null, React.createElement("h1", null, title), description, actions),
        ActionLink: ({ href, children }) => React.createElement("a", { href }, children),
        InlineNote: ({ children }) => React.createElement("aside", { "data-note": true }, children),
      };
      return require(name);
    },
  });
  return exports;
}

test("78 remaining role routes have one shared main and no hidden duplicate navigation", () => {
  assert.equal(routes.length, 78);
  for (const file of routes) {
    const source = read(file);
    assert.match(source, /<(?:AdminOperationsWorkspace|OperationsWorkspace)\b/, file);
    assert.doesNotMatch(source, /<main\b|<h1\b|setLang|setLocale/, file);
    assert.match(source, /\/api\//, `${file}: API-backed workflow must remain`);
    if (file.startsWith("app/partner/")) assert.match(source, /role="partner"/, file);
  }
});

test("shared shell supplies a single skip target, scoped home link, and optional boundaries", () => {
  const { default: Admin } = workspace("en");
  const html = renderToStaticMarkup(React.createElement(Admin, { title: "Operations", summary: React.createElement("b", null, "12 records") }, "Content"));
  assert.equal((html.match(/<main/g) ?? []).length, 1);
  assert.equal((html.match(/<h1/g) ?? []).length, 1);
  assert.match(html, /id="main-content"/);
  assert.match(html, /href="\/admin"/);
  assert.match(html, /12 records/);
  assert.doesNotMatch(html, /data-note|undefined/);
  const withBoundary = renderToStaticMarkup(React.createElement(Admin, { title: "Review", boundaryTitle: "Human approval", boundaryDescription: "No external effects" }));
  assert.match(withBoundary, /data-note/);
  assert.match(withBoundary, /Human approval/);
  assert.match(withBoundary, /No external effects/);
});

test("partner shell follows global Arabic and never links to admin as its home", () => {
  const { OperationsWorkspace } = workspace("ar");
  const html = renderToStaticMarkup(React.createElement(OperationsWorkspace, { role: "partner", title: "مساحة الشريك" }, "Synthetic content"));
  assert.match(html, /dir="rtl"/);
  assert.match(html, /href="\/partner"/);
  assert.match(html, /data-ui-partner-operations/);
  assert.doesNotMatch(html, /href="\/admin"|data-ui-admin-operations/);
});

test("content remains container-aware without a hardcoded width or nested rail", () => {
  const css = read("app/components/admin-operations-workspace.module.css");
  assert.match(css, /min-inline-size: 0/);
  assert.match(css, /@container qv-workspace/);
  assert.match(css, /flex-wrap: wrap/);
  assert.doesNotMatch(css, /!important|#[a-fA-F0-9]{3,8}\b/);
  for (const file of ["appointment-journey", "clinical-services", "care-operations", "admin-governance", "payment-operations"]) {
    assert.match(read(`app/${file}.module.css`), /@container qv-workspace/, file);
  }
  assert.match(read("app/ui/Workspace.tsx"), /<h1 id="qivaya-page-content" tabIndex=\{-1\}>/);
  assert.match(read("app/ui/workspace.module.css"), /\.workspace :where\(article, section\) > header \{ height: auto; min-height: 0; \}/);
});

test("every retained CSS module reference in the migrated routes resolves", () => {
  for (const file of routes) {
    const source = read(file);
    for (const [, alias, specifier] of source.matchAll(/import\s+(\w+)\s+from\s+"([^"]+\.module\.css)"/g)) {
      const cssPath = specifier.startsWith("@/") ? specifier.slice(2) : join(dirname(file), specifier);
      const selectors = new Set([...read(cssPath).matchAll(/\.([a-zA-Z][\w-]*)/g)].map((match) => match[1]));
      for (const [, selector] of source.matchAll(new RegExp(`\\b${alias}\\.(\\w+)`, "g"))) {
        assert.ok(selectors.has(selector), `${file}: missing ${alias}.${selector} in ${cssPath}`);
      }
    }
  }
});
