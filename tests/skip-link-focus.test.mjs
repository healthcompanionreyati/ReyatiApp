import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(new URL("../app/components/AccessibilitySync.tsx", import.meta.url), "utf8");
const block = source.match(/const main = document\.querySelector<HTMLElement>\("main"\);[\s\S]*?(?=\n      document\.querySelectorAll<HTMLElement>\("nav"\))/)?.[0];
assert.ok(block, "Actual skip-link setup must exist");
const code = ts.transpile(block);
const element = (id = "", tabIndex) => ({ id, tabIndex, hasAttribute(name) { return name === "tabindex" && this.tabIndex !== undefined; } });
function run({ heading = element(), mainId = "", existingTabIndex } = {}) {
  const main = { ...element(mainId, existingTabIndex), querySelector: selector => selector === "h1" ? heading : null };
  const skipLink = { hash: "#main-content" };
  vm.runInNewContext(code, { document: { querySelector: () => main }, skipLink });
  return { main, heading, skipLink };
}
test("skip link targets the focusable heading after navigation inside main", () => {
  const { main, heading, skipLink } = run();
  assert.equal(main.id, "main-content");
  assert.equal(heading.id, "qivaya-page-content");
  assert.equal(heading.tabIndex, -1);
  assert.equal(skipLink.hash, heading.id);
});
test("existing heading IDs and explicit focus behavior are preserved", () => {
  const heading = element("patient-records-title", 0);
  const { skipLink } = run({ heading });
  assert.equal(skipLink.hash, "patient-records-title");
  assert.equal(heading.tabIndex, 0);
});
test("heading-free routes use the actual main ID with native anchor focus", () => {
  const { main, skipLink } = run({ heading: null, mainId: "custom-workspace" });
  assert.equal(skipLink.hash, "custom-workspace");
  assert.equal(main.tabIndex, -1);
});
test("missing main or skip link is safe during route transitions", () => {
  vm.runInNewContext(code, { document: { querySelector: () => null }, skipLink: null });
});
test("focused skip destinations clear the sticky navigation in either direction", () => {
  const css = readFileSync(new URL("../app/quality.css", import.meta.url), "utf8");
  assert.match(css, /body :is\(h1, main\)\[tabindex="-1"\] \{ scroll-margin-block-start: 7rem; \}/);
});
