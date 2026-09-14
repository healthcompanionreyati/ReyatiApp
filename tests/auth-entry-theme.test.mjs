import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { uiModule } from "./fixtures/ui-module.mjs";
const read = file => readFileSync(new URL(`../${file}`, import.meta.url), "utf8");

test("Clerk foregrounds and surfaces follow the same semantic theme", () => {
  const { authAppearance: { variables } } = uiModule("app/components/AuthEntry.tsx");
  for (const [name, token] of Object.entries({ colorForeground: "text", colorMutedForeground: "text-soft", colorBackground: "surface", colorInput: "surface", colorInputForeground: "text", colorPrimary: "primary", colorPrimaryForeground: "on-primary" })) {
    assert.equal(variables[name], `var(--qv-${token})`);
  }
});

test("sign-in and sign-up share appearance without changing routing or missing-key recovery", () => {
  for (const mode of ["sign-in", "sign-up"]) {
    const source = read(`app/${mode}/[[...${mode}]]/page.tsx`);
    assert.ok(source.includes(`<AuthEntry mode="${mode}">`));
    for (const expected of ['appearance={authAppearance}', 'routing="path"', 'fallbackRedirectUrl="/auth"', 'if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)']) assert.ok(source.includes(expected));
    assert.doesNotMatch(source, /clerk-auth-shell|#ffffff|#007a8f/);
  }
});

test("auth layout uses theme-appropriate logos and intrinsic, unobstructed card layout", () => {
  const source = read("app/components/AuthEntry.tsx");
  const css = read("app/components/auth-entry.module.css");
  assert.match(source, /qivaya-logo-reversed\.png/);
  assert.match(css, /\[data-theme="dark"\]/);
  assert.match(css, /grid-template-columns: minmax\(0, 1fr\)/);
  assert.match(css, /\.widgetHeader[^}]+height: auto/);
  assert.match(css, /:focus-visible/);
  assert.doesNotMatch(css, /::after|position: fixed|!important|#[0-9a-f]{3,8}\b/i);
});
