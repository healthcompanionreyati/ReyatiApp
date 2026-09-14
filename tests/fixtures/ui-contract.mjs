import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Source-level UX contracts must follow the component that owns the behavior,
// not require a second language switcher or navigation rail in every route.
export const uiSource = (source) => source.replace(/\s+/g, " ");

export function assertGlobalNavigation() {
  const chrome = readFileSync(new URL("../../app/ui/GlobalChrome.tsx", import.meta.url), "utf8");
  assert.match(chrome, /العربية/);
  assert.match(chrome, /English/);
  assert.match(chrome, /aria-current=\{isActiveRoute\(path, item.href\) \? "page" : undefined\}/);
}

export function assertRouteDirection(source) {
  if (/<(?:AdminOperationsWorkspace|OperationsWorkspace|ProviderClinicalWorkspace)\b/.test(source)) {
    assert.match(source, /arabic=\{ar\}/);
    const shell = readFileSync(new URL("../../app/components/AdminOperationsWorkspace.tsx", import.meta.url), "utf8");
    assert.match(shell, /dir=\{arabic \? "rtl" : "ltr"\}/);
    assertGlobalNavigation();
    return;
  }
  assert.match(source, /dir=\{ar\s*\?\s*"rtl"\s*:\s*"ltr"\}/);
}

export function assertAccessibleError(source) {
  if (/role="alert"/.test(source)) return;
  assert.match(source, /<WorkspaceState\s+tone="error"/);
  const primitive = readFileSync(new URL("../../app/ui/Workspace.tsx", import.meta.url), "utf8");
  assert.match(primitive, /tone === "restricted" \|\| tone === "error"/);
  assert.match(primitive, /role=\{urgent \? "alert" : "status"\}/);
}
