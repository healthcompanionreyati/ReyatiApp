import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const read = file => readFileSync(resolve(root, file), "utf8");
const cache = new Map();
function component(file) {
  const filename = resolve(root, file);
  if (cache.has(filename)) return cache.get(filename);
  const exports = {};
  cache.set(filename, exports);
  const code = ts.transpileModule(readFileSync(filename, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
  runInNewContext(code, { exports, require: name => name.endsWith(".module.css") ? new Proxy({}, { get: (_, key) => key === "__esModule" ? false : String(key) }) : name.startsWith(".") ? component(resolve(dirname(filename), `${name}.tsx`)) : require(name) });
  return exports;
}
const Inbox = component("app/ui/NotificationInbox.tsx").default;
const { Workspace } = component("app/ui/Workspace.tsx");
const noop = () => {};
const defaults = { ar: false, items: [], unreadCount: 0, filter: "all", loading: false, loadingMore: false, saving: false, error: "", notice: "", hasMore: false, onFilter: noop, onRefresh: noop, onRead: noop, onReadAll: noop, onMore: noop, onDismiss: noop };
const render = props => renderToStaticMarkup(React.createElement(Inbox, { ...defaults, ...props }));
const sample = { id: "test-only", title: "A <test> update", body: "Test layout content", type: "appointment", status: "unread", actionPath: "/appointments", createdAt: "2026-09-02T10:00:00Z", readAt: null, resourceId: null, resourceType: null };

test("Qivaya palette and typography follow the supplied guide rather than legacy brand literals", () => {
  const tokens = read("app/ui/tokens.css");
  for (const [name, hex] of [["brand-cyan", "009bb6"], ["brand-amber", "fbad3b"], ["brand-ink", "133b45"], ["brand-mist", "bac9d3"], ["bg", "f7f9fa"]]) assert.match(tokens, new RegExp(`--qv-${name}: #${hex}`, "i"));
  assert.match(tokens, /--qv-font-heading:.*Sora/);
  assert.match(tokens, /--qv-font-body:.*Manrope/);
  const sidebarNotes = [...read("app/ui/navigation.module.css").matchAll(/\.sidebar > small\s*\{([^}]+)\}/g)];
  assert.ok(sidebarNotes.length);
  for (const [, declarations] of sidebarNotes) assert.match(declarations, /color: var\(--qv-inverse-muted\)/);
  for (const file of ["workspace.module.css", "inbox.module.css", "care.module.css"]) assert.doesNotMatch(read(`app/ui/${file}`), /#[\da-f]{3,8}\b|!important/i);
});

test("migrated patient screens use shared product headings without competing navigation or hero decoration", () => {
  for (const file of ["app/page.tsx", "app/providers/page.tsx", "app/wallet/page.tsx"]) {
    const source = read(file);
    assert.match(source, /<Workspace>/);
    assert.match(source, /<PageHeading/);
    assert.doesNotMatch(source, /PatientHeader|className="(?:wallet-hero|home-hero-v2|providers-hero)"/);
  }
  assert.match(read("app/layout.tsx"), /<GlobalChrome\s*\/>/);
  assert.match(read("app/notifications/page.tsx"), /<NotificationInbox/);
  assert.doesNotMatch(read("app/notifications/page.tsx"), /PatientHeader|notification-hero|notification-inbox/);
});

test("empty inbox has one heading, a useful next step and expandable privacy details", () => {
  const html = render();
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /No updates just yet/);
  assert.match(html, /href="\/appointments"/);
  assert.match(html, /<details><summary[^>]*>How this works/);
  assert.match(html, /Notifications do not contain diagnoses, test results, clinical notes, or verification evidence/);
  assert.doesNotMatch(html, /Mark all read|Show more updates/);
  for (const href of [...html.matchAll(/href="([^"#?]+)"/g)].map(match => match[1])) assert.ok(existsSync(resolve(root, `app${href}/page.tsx`)), href);
});

test("loading and failed inboxes never claim the empty success state", () => {
  const loading = render({ loading: true, unreadCount: null });
  assert.match(loading, /Loading your updates/);
  assert.match(loading, /aria-busy="true"/);
  assert.doesNotMatch(loading, /All caught up|No updates just yet/);
  const error = render({ error: "Unavailable", unreadCount: null });
  assert.match(error, /role="alert"/);
  assert.match(error, /Try again/);
  assert.match(error, /Your updates couldn/);
  assert.doesNotMatch(error, /No updates just yet/);
});

test("unread and populated inboxes preserve real data and explicit accessible actions", () => {
  const html = render({ items: [sample], unreadCount: 7, hasMore: true });
  assert.match(html, /7 unread/);
  assert.match(html, /A &lt;test&gt; update/);
  assert.match(html, /<time dateTime="2026-09-02T10:00:00Z"/);
  assert.match(html, /data-unread="true"/);
  assert.match(html, /Mark as read/);
  assert.match(html, /Mark all read/);
  assert.match(html, /Show more updates/);
  const unread = render({ filter: "unread" });
  assert.match(unread, /View all updates/);
  assert.match(unread, /aria-pressed="true"/);
});

test("inbox actions call the supplied controller and cannot change filters mid-save", () => {
  const calls = [];
  function elements(node) {
    if (!node || typeof node !== "object") return [];
    if (Array.isArray(node)) return node.flatMap(elements);
    // This controller test inspects real action components. Workspace lifecycle
    // hooks run in React/browser acceptance, not during manual tree traversal.
    if (node.type === Workspace) return elements(node.props.children);
    if (typeof node.type === "function") return elements(node.type(node.props));
    return [node, ...elements(node.props?.children)];
  }
  const nodes = elements(React.createElement(Inbox, { ...defaults, items: [sample], unreadCount: 1, onFilter: filter => calls.push(filter), onRefresh: () => calls.push("refresh"), onRead: item => calls.push(item.id) }));
  for (const node of nodes.filter(node => node.type === "button" && ["Unread", "Refresh", "Mark as read"].some(text => JSON.stringify(node.props.children).includes(text)))) node.props.onClick();
  assert.deepEqual(calls.sort(), ["refresh", "test-only", "unread"]);
  const savingNodes = elements(React.createElement(Inbox, { ...defaults, items: [sample], unreadCount: 1, saving: true, hasMore: true }));
  assert.ok(savingNodes.filter(node => node.type === "button").every(node => node.props.disabled));
});

test("Arabic content and responsive structure remain shared with the English inbox", () => {
  const html = render({ ar: true });
  assert.match(html, /الإشعارات/);
  assert.match(html, /صندوق الوارد/);
  assert.match(html, /تفضيلات التواصل/);
  const css = read("app/ui/inbox.module.css");
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\) minmax\(16rem, var\(--qv-aside\)\)/);
  assert.match(css, /@container qv-workspace \(max-width: 58rem\)[^{]*\{\s*\.layout\s*\{\s*grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /width: 100%; min-width: 0/);
  assert.doesNotMatch(css, /word-break: break-all|width: 28[0-9]px/);
});

test("notification controller keeps ownership API and aborts obsolete filter reads", () => {
  const page = read("app/notifications/page.tsx");
  assert.match(page, /controller\.abort\(\)/);
  assert.match(page, /load\(controller\.signal\)/);
  assert.match(page, /cache: "no-store"/);
  assert.match(page, /action: "mark_read", notificationId: item\.id/);
  assert.match(page, /action: "mark_all_read"/);
  assert.match(page, /filter === "unread" \? current\.filter/);
  assert.match(page, /nextCursor: filter === "unread" \? null/);
  assert.doesNotMatch(page, /clerk_test|example\.com|Layout sample|test-only/);
});

test("care filters and provider cards own their hydrated layout without legacy route selectors", () => {
  const page = read("app/providers/page.tsx");
  assert.doesNotMatch(page, /className="filter-row"|className="provider-result"|className="provider-name"/);
  assert.match(page, /className=\{ui\.filters\}/);
  assert.match(page, /className=\{ui\.providerCard\}/);
  assert.match(page, /<label>\{ar \? "التخصص" : "Specialty"\}<select/);
  assert.match(page, /<label>\{ar \? "الجنس" : "Gender"\}<select/);
  assert.match(page, /reyatiNumber\(service\.feeQar, lang\)/);
  assert.match(page, /onClick=\{\(\) => openProvider\(provider\)\}/);
  assert.match(read("app/ui/care.module.css"), /@container qv-workspace \(max-width: 48rem\)[^{]*\{\s*\.providerCard\s*\{\s*grid-template-columns: 3rem minmax\(0, 1fr\)/);
  assert.match(read("app/ui/workspace.module.css"), /\.pageHeading > div \{ margin: 0; padding: 0/);
  assert.match(read("app/ui/workspace.module.css"), /\.pageHeading \{[^}]*height: auto;[^}]*padding: var\(--qv-space-5\) 0 var\(--qv-space-6\); border: 0;/);
});
