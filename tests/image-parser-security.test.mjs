import assert from "node:assert/strict";
import { lstatSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Worker } from "node:worker_threads";
import test from "node:test";
import { parserPatchRules, patchParserSource, secureImageSize, upstreamHashes } from "../scripts/image-size-security.mjs";

const packageRoot = fileURLToPath(new URL("../node_modules/image-size/", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
const box = (name, payload, size = payload.length + 8) => Buffer.concat([u32(size), Buffer.from(name), payload]);
const icns = (size = 8) => Buffer.concat([Buffer.from("icns"), u32(16), Buffer.from("icp4"), u32(size)]);
const jxl = (size = 16) => Buffer.concat([
  box("JXL ", Buffer.from([13, 10, 135, 10])), box("ftyp", Buffer.from("jxl \0\0\0\0jxl ")),
  box("jxlp", Buffer.concat([u32(0x80000000), Buffer.from([255, 10, 65, 0])]), size),
]);
const heif = (size = 20) => Buffer.concat([
  box("ftyp", Buffer.from("avif\0\0\0\0avif")),
  box("meta", Buffer.concat([u32(0), box("iprp", box("ipco", box("ispe", Buffer.concat([u32(0), u32(640), u32(480)]), size)))])),
]);

// Malformed parser execution is isolated from the test runner's event loop.
// An infinite-loop regression terminates this worker, never hangs the suite.
function inspectImages(cases, mode, files = []) {
  return new Promise((resolveResult, reject) => {
    const worker = new Worker(`
      const { parentPort, workerData } = require('node:worker_threads');
      const { pathToFileURL } = require('node:url');
      (async () => {
        const suffix = workerData.mode === 'esm' ? '.mjs' : '.cjs';
        const load = async (p) => suffix === '.mjs' ? import(pathToFileURL(p).href) : require(p);
        const parser = await load(workerData.root + '/dist/index' + suffix);
        const direct = {};
        for (const [name, key] of [['icns','ICNS'],['jxl','JXL'],['heif','HEIF']]) {
          direct[name] = (await load(workerData.root + '/dist/types/' + name + suffix))[key];
        }
        const results = [];
        for (const item of workerData.cases) {
          const input = Uint8Array.from(item.bytes);
          for (const calculate of [parser.imageSize, direct[item.format]?.calculate].filter(Boolean)) {
            try { const size = calculate(input); results.push({ id: item.id, width: size.width, height: size.height }); }
            catch { results.push({ id: item.id, rejected: true }); }
          }
        }
        const fromFile = await load(workerData.root + '/dist/fromFile' + suffix);
        for (const file of workerData.files) {
          try { const size = await fromFile.imageSizeFromFile(file.path); results.push({ id: file.id, width: size.width, height: size.height }); }
          catch { results.push({ id: file.id, rejected: true }); }
        }
        parentPort.postMessage(results);
      })().catch(() => { throw new Error('Image parser probe failed'); });
    `, { eval: true, workerData: { root: packageRoot, cases, mode, files }, resourceLimits: { maxOldGenerationSizeMb: 64 } });
    const timer = setTimeout(() => { void worker.terminate(); reject(new Error(`Image parser exceeded bounded execution time (${mode})`)); }, 3000);
    worker.once("error", (error) => { clearTimeout(timer); reject(error); });
    worker.once("message", (result) => { clearTimeout(timer); void worker.terminate(); resolveResult(result); });
    worker.once("exit", (code) => { if (code !== 0) { clearTimeout(timer); reject(new Error(`Image parser exited unexpectedly (${code})`)); } });
  });
}

test("every bundled parser copy is hash-verified, patched, and idempotent", () => {
  assert.deepEqual(secureImageSize(), { reviewedFiles: 20, changedFiles: 0 });
  for (const file of Object.keys(upstreamHashes)) {
    const source = readFileSync(join(packageRoot, file), "utf8");
    assert.equal(patchParserSource(file, source).needsPatch, false);
    let original = source;
    for (const [before, after] of [...parserPatchRules].reverse()) original = original.replaceAll(after, before);
    assert.deepEqual(patchParserSource(file, original), { source, needsPatch: true });
    assert.throws(() => patchParserSource(file, source + "\n// unexpected change"), /Unreviewed/);
  }
  assert.throws(() => patchParserSource("dist/unreviewed.mjs", ""), /Unreviewed/);
});

test("installation applies the mitigation and build/start gates cannot silently skip it", () => {
  assert.equal(manifest.scripts.postinstall, "node scripts/image-size-security.mjs --apply");
  for (const name of ["predev", "prebuild", "prestart", "prebuild:vercel"]) {
    assert.equal(manifest.scripts[name], "node scripts/image-size-security.mjs --verify");
  }
  assert.equal(manifest.devDependencies.vinext, "0.0.50", "Bundling the vulnerable parser in a beta is not a security fix");
});

for (const mode of ["esm", "cjs"]) {
  test(`${mode}: malformed ICNS/JXL/HEIF terminate and valid dimensions are preserved`, async (t) => {
    const cases = [];
    const add = (id, format, bytes, expect) => cases.push({ id, format, bytes: [...bytes], expect });
    add("icns-valid", "icns", icns(), [16, 16]);
    add("jxl-valid", "jxl", jxl(), [8, 8]);
    add("heif-valid", "heif", heif(), [640, 480]);
    add("jxl-eof-box", "jxl", jxl(0), [8, 8]);
    add("heif-eof-box", "heif", heif(0), [640, 480]);
    for (const size of [0, 1, 2, 3, 4, 5, 6, 7, 17, 0xffffffff]) add(`icns-invalid-${size}`, "icns", icns(size), "reject");
    for (const size of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0xffffffff]) add(`jxl-invalid-${size}`, "jxl", jxl(size), "reject");
    for (const size of [1, 2, 3, 4, 5, 6, 7, 8, 12, 16, 19, 0xffffffff]) add(`heif-invalid-${size}`, "heif", heif(size), "reject");
    for (const [format, input] of [["icns", icns()], ["jxl", jxl()], ["heif", heif()]]) {
      for (let length = 0; length < input.length; length++) add(`${format}-truncated-${length}`, format, input.subarray(0, length), "terminate");
    }
    const directory = realpathSync(mkdtempSync(join(tmpdir(), "qivaya-parser-fixture-")));
    const files = [
      { id: "file-icns-zero", bytes: icns(0), expect: "reject" },
      { id: "file-jxl-zero", bytes: jxl(0), expect: [8, 8] },
      { id: "file-heif-zero", bytes: heif(0), expect: [640, 480] },
    ].map((item, i) => ({ ...item, path: join(directory, `${i}.bin`) }));
    t.after(() => {
      // Only the three exact, test-owned regular files; no recursive cleanup.
      assert.equal(readdirSync(directory).length, files.length);
      for (const file of files) {
        assert.equal(realpathSync(file.path), resolve(directory, file.path));
        assert.ok(lstatSync(file.path).isFile() && !lstatSync(file.path).isSymbolicLink());
      }
      for (const file of files) unlinkSync(file.path);
      rmdirSync(directory);
    });
    for (const file of files) writeFileSync(file.path, file.bytes, { flag: "wx" });
    const results = await inspectImages(cases, mode, files);
    assert.equal(results.length, cases.length * 2 + files.length);
    const expectations = new Map([...cases, ...files].map((item) => [item.id, item.expect]));
    for (const result of results) {
      const expect = expectations.get(result.id);
      if (expect === "reject") assert.equal(result.rejected, true, result.id);
      else if (Array.isArray(expect)) assert.deepEqual([result.width, result.height], expect, result.id);
    }
  });
}

test("published brand assets remain readable through the installed parser", async () => {
  const { imageSize } = await import("image-size");
  const publicRoot = fileURLToPath(new URL("../public/", import.meta.url));
  const images = readdirSync(publicRoot, { recursive: true }).filter((file) => /\.(png|jpe?g|webp|gif|svg)$/i.test(file));
  assert.ok(images.length > 0);
  for (const file of images) {
    const size = imageSize(readFileSync(join(publicRoot, file)));
    assert.ok(size.width > 0 && size.height > 0, `Invalid dimensions: ${file}`);
  }
});
