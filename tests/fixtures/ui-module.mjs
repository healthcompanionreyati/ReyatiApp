import { readFileSync, existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const root = fileURLToPath(new URL("../../", import.meta.url));
const nativeRequire = createRequire(import.meta.url);
const cache = new Map();

// Render the actual shared primitives, rather than maintaining incomplete copies
// of their accessible states in every controller test. No effects run during SSR.
export function uiModule(file) {
  let path = resolve(root, file);
  if (!existsSync(path)) path += existsSync(`${path}.tsx`) ? ".tsx" : ".ts";
  if (cache.has(path)) return cache.get(path);
  const exports = {};
  cache.set(path, exports);
  const code = ts.transpileModule(readFileSync(path, "utf8"), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
  } }).outputText;
  runInNewContext(code, { exports, require(name) {
    if (name.endsWith(".module.css")) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
    if (name.startsWith("@/")) return uiModule(name.slice(2));
    if (name.startsWith(".")) return uiModule(resolve(dirname(path), name));
    return nativeRequire(name);
  } });
  return exports;
}
