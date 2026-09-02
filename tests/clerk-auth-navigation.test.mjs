import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../app", import.meta.url));

function hasLegacyNavigation(source, file) {
  // The dock explicitly suppresses itself on old callback paths. That is not a
  // navigation destination. Exempt only this null-return guard, not the file:
  // legacy links, item hrefs, redirects, or calls elsewhere must still fail.
  const navigationSource = file.replaceAll("\\", "/") === "components/MobileDock.tsx"
    ? source.replace(/if \(!path \|\| \[[^\]]+\]\.some\(matchesRoute\)\) return null;/, "")
    : source;
  return /\/signin-with-chatgpt|\/signout-with-chatgpt/.test(navigationSource);
}

test("legacy-route suppression never exempts actual legacy auth links or redirects", () => {
  const guard = 'if (!path || ["/auth", "/signin-with-chatgpt"].some(matchesRoute)) return null;';
  assert.equal(hasLegacyNavigation(guard, "components/MobileDock.tsx"), false);
  for (const navigation of ['const item = { href: "/signin-with-chatgpt" };', 'location.assign("/signout-with-chatgpt");', '<a href="/signin-with-chatgpt">Sign in</a>']) {
    assert.equal(hasLegacyNavigation(guard + navigation, "components/MobileDock.tsx"), true);
  }
  assert.equal(hasLegacyNavigation(guard, "other.tsx"), true);
});

async function sourceFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(entries.map(async (entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return [".ts", ".tsx"].includes(extname(entry.name)) ? [path] : [];
  }));
  return nested.flat();
}

test("browser authentication redirects consistently use the Clerk sign-in route", async () => {
  const files = await sourceFiles(root);
  const failures = [];
  for (const file of files) {
    if (file.endsWith("chatgpt-auth.ts")) continue;
    const source = await readFile(file, "utf8");
    if (hasLegacyNavigation(source, relative(root, file))) failures.push(relative(root, file));
  }
  assert.deepEqual(failures, []);
});
