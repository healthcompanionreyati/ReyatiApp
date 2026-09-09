import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("shared operations shells keep navigation and content in one fluid grid", () => {
  const css = read("app/ui/operations.module.css");
  const admin = read("app/admin/page.tsx");
  const provider = read("app/provider/page.tsx");
  assert.match(css, /\.page \{[\s\S]*?min-height: calc\(100dvh - var\(--qv-header-height\)\)/);
  assert.match(css, /\.twoColumn \{[\s\S]*?grid-template-columns: minmax\(0, 1\.25fr\) minmax\(18rem, \.75fr\)/);
  assert.match(css, /@container qv-workspace \(max-width: 64rem\)[\s\S]*?\.twoColumn \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  for (const page of [admin, provider]) {
    assert.match(page, /operations\.module\.css/);
    assert.match(page, /<Workspace>/);
    assert.doesNotMatch(page, /admin-shell|provider-shell|provider-sidebar/);
  }
});

test("system health route keeps a real bilingual document title", () => {
  const accessibility = read("app/components/AccessibilitySync.tsx");
  assert.match(accessibility, /"\/admin\/operations": "System health centre"/);
  assert.match(accessibility, /"\/admin\/operations": "مركز صحة النظام"/);
});

test("operations workspaces enforce readable headings and responsive metric grids", () => {
  const css = read("app/ui/operations.module.css");
  const primitives = read("app/ui/workspace.module.css");
  assert.match(css, /\.statGrid \{[\s\S]*?repeat\(auto-fit, minmax\(min\(100%, 12rem\), 1fr\)\)/);
  assert.match(css, /\.linkGrid \{[\s\S]*?repeat\(auto-fit, minmax\(min\(100%, 14rem\), 1fr\)\)/);
  assert.match(css, /@container qv-workspace \(max-width: 42rem\)[\s\S]*?\.row \{ grid-template-columns: auto minmax\(0, 1fr\)/);
  assert.match(primitives, /\.sectionHeading h2 \{[\s\S]*?font-size: var\(--qv-heading-3\)/);
});

test("account profile has a skip-link target and shared theme-aware workspace", () => {
  const page = read("app/account/profile/page.tsx");
  assert.match(page, /<main id="main-content"/);
  assert.match(page, /<Workspace>/);
  assert.match(page, /<PageHeading/);
  assert.match(page, /operations\.module\.css/);
  assert.doesNotMatch(page, /next\/image|patient-profile\.module\.css/);
});

test("core administrator routes use one responsive operations workspace", () => {
  const routes = [
    "app/admin/operations/page.tsx",
    "app/admin/organizations/page.tsx",
    "app/admin/verification/page.tsx",
    "app/admin/access/page.tsx",
    "app/admin/audit/page.tsx",
    "app/admin/finance/page.tsx",
    "app/admin/cases/page.tsx",
    "app/admin/moderation/page.tsx",
    "app/admin/communications/page.tsx",
  ];
  const css = read("app/components/admin-operations-workspace.module.css");
  assert.match(css, /@container qv-workspace \(max-width: 48rem\)/);
  assert.match(css, /min-inline-size: 0/);
  for (const route of routes) {
    const page = read(route);
    assert.match(page, /AdminOperationsWorkspace/);
    assert.doesNotMatch(page, /-(?:sidebar|top)"/);
  }
});

test("provider encounter uses the global clinical shell and local container geometry", () => {
  const page = read("app/provider/encounter/page.tsx");
  const css = read("app/provider/encounter/encounter.module.css");
  assert.match(page, /ProviderClinicalWorkspace/);
  assert.match(page, /WorkspaceState/);
  assert.doesNotMatch(page, /encounter-top|provider-logo|setLang/);
  assert.match(css, /@container qv-workspace \(max-width: 64rem\)/);
  assert.match(css, /@container qv-workspace \(max-width: 48rem\)/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
});

test("shared document operations workspace remains responsive and theme-aware", () => {
  const css = read("app/components/document-production-operations-workspace.module.css");
  const routes = [
    "app/admin/document-queue-watch/page.tsx",
    "app/admin/document-capacity-watch/page.tsx",
    "app/admin/document-runtime-controls/page.tsx",
    "app/admin/document-executive-assurance/page.tsx",
  ];
  assert.match(css, /@media \(max-width: 64rem\)[\s\S]*?\.hero, \.mainGrid \{ grid-template-columns: minmax\(0, 1fr\); \}/);
  assert.match(css, /@media \(max-width: 42rem\)/);
  assert.match(css, /var\(--qv-bg\)/);
  assert.doesNotMatch(css, /@layer legacy|#[0-9a-fA-F]{3,8}/);
  for (const route of routes) assert.match(read(route), /DocumentProductionOperationsWorkspace/);
});
