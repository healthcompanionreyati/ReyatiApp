import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";

const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const lock = JSON.parse(readFileSync(new URL("../package-lock.json", import.meta.url), "utf8"));
const require = createRequire(import.meta.url);
const versionParts = (version) => version.split(".").map(Number);
const atLeast = (version, minimum) => {
  const actual = versionParts(version);
  const floor = versionParts(minimum);
  for (let index = 0; index < 3; index += 1) {
    if (actual[index] !== floor[index]) return actual[index] > floor[index];
  }
  return true;
};

test("React and both renderers remain aligned on the patched 19.2 release line", () => {
  const versions = ["react", "react-dom", "react-server-dom-webpack"].map((name) => {
    const declared = manifest.dependencies[name] ?? manifest.devDependencies[name];
    const locked = lock.packages[`node_modules/${name}`].version;
    assert.equal(locked, declared);
    assert.match(locked, /^19\.2\.\d+$/);
    assert.ok(atLeast(locked, "19.2.8"), `${name} must include the RSC security patch`);
    return locked;
  });
  assert.equal(new Set(versions).size, 1);
});

test("Cloudflare and Vite security updates remain present in the lockfile", () => {
  for (const [name, minimum] of [["@cloudflare/vite-plugin", "1.54.3"], ["wrangler", "4.128.0"], ["vite", "8.2.2"]]) {
    const locked = lock.packages[`node_modules/${name}`].version;
    assert.equal(locked, manifest.devDependencies[name]);
    assert.ok(atLeast(locked, minimum), `${name} is below the reviewed security floor`);
  }
});

test("every esbuild copy avoids the known development-server vulnerable ranges", () => {
  const entries = Object.entries(lock.packages).filter(([path]) => path.endsWith("node_modules/esbuild"));
  assert.ok(entries.length > 0);
  for (const [path, entry] of entries) {
    assert.ok(atLeast(entry.version, "0.25.0"), `${path} has the old cross-origin dev-server issue`);
    assert.ok(!atLeast(entry.version, "0.27.3") || atLeast(entry.version, "0.28.1"), `${path} has the Windows file-read issue`);
  }
});

test("the scoped legacy-loader esbuild override still transforms TypeScript in both module formats", async () => {
  const previousCacheSetting = process.env.ESBK_DISABLE_CACHE;
  process.env.ESBK_DISABLE_CACHE = "1";
  try {
    const loader = require("@esbuild-kit/core-utils");
    const source = "export const value: number = 42;";
    const cjs = loader.transformSync(source, "dependency-security-check.cts");
    const commonJsModule = { exports: {} };
    runInNewContext(cjs.code, { module: commonJsModule, exports: commonJsModule.exports });
    assert.equal(commonJsModule.exports.value, 42);
    const esm = await loader.transform(source, "dependency-security-check.mts");
    const evaluated = await import(`data:text/javascript;base64,${Buffer.from(esm.code).toString("base64")}`);
    assert.equal(evaluated.value, 42);
  } finally {
    if (previousCacheSetting === undefined) delete process.env.ESBK_DISABLE_CACHE;
    else process.env.ESBK_DISABLE_CACHE = previousCacheSetting;
  }
});
