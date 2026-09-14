import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("third-party identity forms do not become unsaved application drafts", () => {
  const guard = readFileSync(new URL("../app/components/UnsavedChangesGuard.tsx", import.meta.url), "utf8");
  assert.match(guard, /!form\.closest\("\.cl-rootBox, \[data-clerk-component\]"\)/);
  assert.match(guard, /form && isMeaningfulForm\(form\)/);
  assert.match(guard, /textarea, input\[required\], select\[required\]/);
});

test("verification and sign-in instructions retain Clerk's native headings", () => {
  for (const page of ["sign-in/[[...sign-in]]", "sign-up/[[...sign-up]]"]) {
    const source = readFileSync(new URL(`../app/${page}/page.tsx`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /clerk-native-heading/);
    assert.match(source, /appearance=\{authAppearance\}/);
  }
  const shared = readFileSync(new URL("../app/components/AuthEntry.tsx", import.meta.url), "utf8");
  assert.match(shared, /rootBox: styles\.widget/);
  assert.match(shared, /headerTitle: styles\.widgetTitle/);
  const css = readFileSync(new URL("../app/components/auth-entry.module.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /\.widgetTitle\s*\{[^}]*display:\s*none/);
});
