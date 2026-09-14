import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import { runInNewContext } from "node:vm";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { uiModule } from "./fixtures/ui-module.mjs";

const require = createRequire(import.meta.url);
const source = readFileSync(new URL("../app/provider/page.tsx", import.meta.url), "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;

// Exercise the real page's handlers and render branches without production sessions
// or a browser. Effects are suppressed; load() drives the page's fetch callback.
function harness(locale = "en") {
  const state = [];
  let cursor = 0;
  let load;
  let response = () => Promise.resolve(Response.json({ appointments: [] }));
  const redirects = [];
  const requests = [];
  const exports = {};
  const hooks = {
    ...React,
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = typeof initial === "function" ? initial() : initial;
      return [state[index], (next) => { state[index] = typeof next === "function" ? next(state[index]) : next; }];
    },
    useCallback(callback) { load = callback; return callback; },
    useMemo(callback) { return callback(); },
    useEffect() {},
  };
  runInNewContext(compiled, {
    exports,
    require(name) {
      if (name === "react") return hooks;
      if (name.endsWith("/ModalLayer")) return { default: ({ children }) => React.createElement("dialog", { open: true }, children) };
      if (name.endsWith("/ConfirmActionDialog")) return { default: () => null };
      if (name.endsWith("/useReyatiLocale")) return { useReyatiLocale: () => [locale, () => {}] };
      if (name.endsWith("/Icon")) return { default: () => React.createElement("svg"), navigationIcon: () => "records" };
      if (name.endsWith("/Workspace")) return {
        WorkspaceState: uiModule("app/ui/Workspace.tsx").WorkspaceState,
        Action: ({ children, variant, icon, ...props }) => React.createElement("button", props, children),
        ActionLink: ({ children, variant, icon, ...props }) => React.createElement("a", props, children),
        EmptyState: ({ title, description, children, busy }) => React.createElement("div", { role: "status", "aria-busy": busy }, title, description, children),
        PageHeading: ({ title, description, actions }) => React.createElement("header", null, title, description, actions),
        SectionHeading: ({ title, description, action }) => React.createElement("header", null, title, description, action),
        StatusBadge: ({ children }) => React.createElement("span", null, children),
        Surface: ({ children }) => React.createElement("section", null, children),
        Workspace: ({ children }) => React.createElement("div", null, children),
      };
      if (name.endsWith("/operations.module.css")) return { default: new Proxy({}, { get: (_, property) => String(property) }) };
      if (name.endsWith("/reyati-i18n")) return {
        reyatiLabel: (value) => value, reyatiNumber: (value) => String(value), reyatiDate: (value) => value,
      };
      if (name === "react/jsx-runtime") return require(name);
      throw new Error("Unexpected page dependency: " + name);
    },
    fetch: (...args) => { requests.push(args); return response(...args); },
    window: { location: { assign: (url) => redirects.push(url) } },
    DOMException, AbortController, Date, queueMicrotask,
  });
  function tree() { cursor = 0; return exports.default(); }
  tree();
  return {
    tree, html: () => renderToStaticMarkup(tree()), redirects, requests,
    respond(status, body) { response = () => Promise.resolve(Response.json(body, { status })); },
    fetchWith(callback) { response = callback; },
    load: (...args) => load(...args),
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

function noScheduleData(html) {
  assert.doesNotMatch(html, /class="statGrid"|class="tabList"|class="list"|class="drawer modal"/);
  assert.doesNotMatch(html, /Nothing needs a decision|No appointments here yet/);
}

const appointment = {
  id: "fixture-appointment", patientName: "Synthetic Test Patient", providerId: "fixture-provider",
  serviceLocationId: null, scheduledStart: "2026-09-01T09:00:00Z", scheduledEnd: "2026-09-01T09:30:00Z",
  mode: "in_person", status: "pending", version: 1,
};

test("initial loading has no invented zero counts or empty success state", () => {
  const page = harness();
  const html = page.html();
  assert.match(html, /Loading your schedule/);
  noScheduleData(html);
  assert.match(html, /<button disabled="">Refresh<\/button>/);
});

test("pending-provider denial presents setup recovery instead of an empty schedule", async () => {
  const page = harness();
  page.respond(403, { error: "forbidden" });
  await page.load();
  const html = page.html();
  noScheduleData(html);
  assert.match(html, /role="alert"/);
  assert.match(html, /Provider setup required/);
  assert.match(html, /href="\/provider\/services"[^>]*>Review provider setup/);
});

test("Arabic denial preserves RTL and the localized setup action", async () => {
  const page = harness("ar");
  page.respond(403, { error: "forbidden" });
  await page.load();
  const html = page.html();
  noScheduleData(html);
  assert.match(html, /dir="rtl"/);
  assert.match(html, /يلزم إكمال إعداد مقدم الرعاية/);
  assert.match(html, /مراجعة إعداد مقدم الرعاية/);
});

for (const [name, status, body] of [
  ["server failure", 503, { error: "service_unavailable" }],
  ["missing appointment payload", 200, {}],
  ["null payload", 200, null],
  ["non-array appointment payload", 200, { appointments: {} }],
]) {
  test(name + " is not represented as an empty successful schedule", async () => {
    const page = harness();
    page.respond(status, body);
    await page.load();
    noScheduleData(page.html());
    assert.match(page.html(), /Schedule unavailable/);
    assert.match(page.html(), /Try again/);
  });
}

test("network failure can recover to a genuine successful empty schedule", async () => {
  const page = harness();
  page.fetchWith(() => Promise.reject(new Error("Network unavailable")));
  await page.load();
  noScheduleData(page.html());
  page.respond(200, { appointments: [] });
  await page.load();
  assert.match(page.html(), /class="statGrid"/);
  assert.match(page.html(), /Nothing needs a decision/);
  assert.doesNotMatch(page.html(), /Schedule unavailable|Provider setup required/);
});

test("a denied refresh clears previously visible patient rows and the drawer", async () => {
  const page = harness();
  page.respond(200, { appointments: [appointment] });
  await page.load();
  find(page.tree(), (node) => node.props?.className === "row").props.onClick();
  assert.match(page.html(), /class="drawer modal"/);
  page.respond(403, { error: "forbidden" });
  await page.load();
  noScheduleData(page.html());
  assert.doesNotMatch(page.html(), /Synthetic Test Patient/);
});

test("expired sessions redirect without flashing a successful empty schedule", async () => {
  const page = harness();
  page.respond(401, { error: "authentication_required" });
  await page.load();
  assert.deepEqual(page.redirects, ["/sign-in?redirect_url=%2Fprovider"]);
  noScheduleData(page.html());
});

for (const status of [401, 403, 409]) {
  test("appointment action " + status + " preserves the correct recovery boundary", async () => {
    const page = harness();
    page.respond(200, { appointments: [appointment] });
    await page.load();
    find(page.tree(), (node) => node.props?.className === "row").props.onClick();
    page.respond(status, { error: "test_failure", message: "Refresh this appointment." });
    find(page.tree(), (node) => node.props?.children === "Confirm request").props.onClick();
    await setImmediate();
    const html = page.html();
    if (status === 409) {
      assert.match(html, /Refresh this appointment/);
      assert.match(html, /Synthetic Test Patient/);
      assert.match(html, /class="statGrid"/);
    } else {
      noScheduleData(html);
      assert.doesNotMatch(html, /Synthetic Test Patient/);
      if (status === 401) assert.deepEqual(page.redirects, ["/sign-in?redirect_url=%2Fprovider"]);
      else assert.match(html, /Provider setup required/);
    }
    assert.equal(page.requests.at(-1)[1].method, "PATCH");
  });
}
