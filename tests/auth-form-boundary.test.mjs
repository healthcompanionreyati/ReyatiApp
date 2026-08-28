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
    assert.match(source, /rootBox: "clerk-qivaya-root"/);
  }
});
