import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));
const packageRoot = resolve(projectRoot, "node_modules/image-size");
const hash = (source) => createHash("sha256").update(source).digest("hex");

// Exact MIT-licensed upstream image-size@2.0.2 distribution bytes. Updating the
// dependency requires review; neither a version rename nor advisory suppression
// is a security fix. See docs/runbooks/image-parser-security.md.
export const upstreamHashes = {
  "dist/detector.cjs": "1b7ac8a58c4da82b41d8ad3bc6379cc51f8747df5c675fd465edbf7bbc4c5f82",
  "dist/detector.mjs": "4e74352113a6edcb31b71bf8a43a720da70f3de509ba596c2d46ffabc3d66ca7",
  "dist/fromFile.cjs": "24af84a96ff69ed79e612dea086fba450bc44bb2ca8a9f4be7d23078a4d184c0",
  "dist/fromFile.mjs": "e451c80dec9fe6e496b6aa4a0227e38c9af395be7c2404067fc614acb017e068",
  "dist/index.cjs": "aeb11b9ec9d0d670c40d66dcb4fc7032aa32722499f6740b715e21a20eab1b62",
  "dist/index.mjs": "4cd2d0d738b99a976127d7e9738153839961a08b0b39f91c2655de018615bb37",
  "dist/lookup.cjs": "b8aa629b98f5b77d8c02399e9b83c2c944e5e9a333e3e904b5bcb4a05146c4f1",
  "dist/lookup.mjs": "e83f3039e2d4083a5791a3c5db044f21c60520f9cc1f73385e78ae8cda29256e",
  "dist/types/heif.cjs": "5b49c7ec1997d13961cb54f1f3bfffbf7d81e9938e620f4a0dd938dbac623180",
  "dist/types/heif.mjs": "8e4fa983236f95c98f5987c313a955a8288b9b1320719085ac8a3eac69489280",
  "dist/types/icns.cjs": "38603bdc01743c7d4545d7cf76c88a4b2c8686f1fc3db1b6b92b3625f3dbfcac",
  "dist/types/icns.mjs": "8727eda9b8ae19549d8d1880fffabf6e0aa1eb6029ca6bc887010194533fdafe",
  "dist/types/index.cjs": "7f1c345a88f64d6e33b1b8793c4fdb171a3e093d14775243b11e0bdf3f2a1fd2",
  "dist/types/index.mjs": "02b03f05a44a87b8bdf0142a0bccca4cbc1e5a085b47bccf1aec527643dd4676",
  "dist/types/jp2.cjs": "49dc087c964a0c2800fdb5b05b45b185f8313a8b45932f5d2c907d54c2ee5ab1",
  "dist/types/jp2.mjs": "c6fc4d672b3471f63c53c1a76dd45b009b573b72298e9d5a5b4fcbc0a1fee35b",
  "dist/types/jxl.cjs": "c9078df9004eaa657bf8dd9a8d5c5f72a20f2f4bf4002e24d942e6468928abc8",
  "dist/types/jxl.mjs": "35d829b747d47500ade32e5b44c5dcf485a9931c3d577d6a81e59fdfe8402445",
  "dist/types/utils.cjs": "a8db7068d5451cd90a77a33b1184bfaeffecf658e347b8f4d0c2295f6d8cf957",
  "dist/types/utils.mjs": "ff6f487e714d313988ee3803821cf8f656dae9b9e3ecf47d59d510e0120d1a0d",
};

export const parserPatchRules = [
  [
    "  if (input.length - offset < 4) return;\n  const boxSize = readUInt32BE(input, offset);\n  if (input.length - offset < boxSize) return;",
    "  // Qivaya: a returned box must advance by at least its complete header.\n  if (!Number.isSafeInteger(offset) || offset < 0) throw new TypeError(\"Invalid image box offset\");\n  const remaining = input.length - offset;\n  if (remaining < 8) return;\n  const declaredSize = readUInt32BE(input, offset);\n  // ISO BMFF size zero extends to EOF. Extended-size boxes were not supported\n  // by this parser; reject them rather than interpret their payload as a header.\n  const boxSize = declaredSize === 0 ? remaining : declaredSize;\n  if (boxSize < 8) throw new TypeError(\"Invalid image box size\");\n  if (boxSize > remaining) return;",
  ],
  [
    "    const fileLength = readUInt32BE(input, FILE_LENGTH_OFFSET);\n    let imageOffset = SIZE_HEADER;",
    "    const fileLength = readUInt32BE(input, FILE_LENGTH_OFFSET);\n    if (fileLength < SIZE_HEADER || fileLength > inputLength) throw new TypeError(\"Invalid ICNS length\");\n    let imageOffset = SIZE_HEADER;",
  ],
  [
    "      const imageHeader = readImageHeader(input, imageOffset);",
    "      if (fileLength - imageOffset < SIZE_HEADER) throw new TypeError(\"Truncated ICNS entry\");\n      const imageHeader = readImageHeader(input, imageOffset);\n      if (imageHeader[1] < SIZE_HEADER || imageHeader[1] > fileLength - imageOffset) throw new TypeError(\"Invalid ICNS entry length\");",
  ],
  [
    "    if (!jxlpBox) break;\n    partialStreams.push(",
    "    if (!jxlpBox) break;\n    if (jxlpBox.size < 12) throw new TypeError(\"Invalid JXL partial stream\");\n    partialStreams.push(",
  ],
  [
    "      if (!ispeBox) break;\n      const rawWidth",
    "      if (!ispeBox) break;\n      if (ispeBox.size < 20 || ispeBox.offset + ispeBox.size > ipcoBox.offset + ipcoBox.size) throw new TypeError(\"Invalid HEIF spatial extent\");\n      const rawWidth",
  ],
];

export function patchParserSource(file, source) {
  const expected = upstreamHashes[file];
  if (!expected) throw new Error("Unreviewed image-size file");
  let original = source;
  if (hash(original) !== expected) {
    // Reverse only the exact approved edits, then verify every upstream byte.
    for (const [before, after] of [...parserPatchRules].reverse()) original = original.replaceAll(after, before);
    if (hash(original) !== expected) throw new Error(`Unreviewed image-size contents: ${file}`);
  }
  let patched = original;
  for (const [before, after] of parserPatchRules) patched = patched.replaceAll(before, after);
  if (patched === original) throw new Error(`Missing image-size patch target: ${file}`);
  if (source !== original && source !== patched) throw new Error(`Partially patched image-size file: ${file}`);
  return { source: patched, needsPatch: source !== patched };
}

export function secureImageSize({ apply = false } = {}) {
  if (lstatSync(packageRoot).isSymbolicLink() || realpathSync(packageRoot) !== packageRoot) {
    throw new Error("image-size must be installed inside this checkout, without linked paths");
  }
  const manifest = JSON.parse(readFileSync(resolve(packageRoot, "package.json"), "utf8"));
  if (manifest.name !== "image-size" || manifest.version !== "2.0.2") throw new Error("image-size version requires a new security review");
  const vinextRequire = createRequire(resolve(projectRoot, "node_modules/vinext/package.json"));
  if (dirname(realpathSync(vinextRequire.resolve("image-size"))) !== resolve(packageRoot, "dist")) {
    throw new Error("Vinext resolves an unreviewed image-size copy");
  }
  const plans = [];
  // Every bundled copy is reviewed, not only the public default entry point.
  for (const item of readdirSync(resolve(packageRoot, "dist"), { recursive: true })) {
    if (!/\.(?:cjs|mjs)$/.test(item)) continue;
    const file = `dist/${item.replaceAll("\\", "/")}`;
    const absolute = resolve(packageRoot, file);
    if (lstatSync(absolute).isSymbolicLink() || realpathSync(absolute) !== absolute) throw new Error("Linked parser files are not supported");
    const source = readFileSync(absolute, "utf8");
    if (!/function readBox|const imageHeader = readImageHeader/.test(source) && !upstreamHashes[file]) continue;
    plans.push({ file, absolute, ...patchParserSource(file, source) });
  }
  if (plans.length !== Object.keys(upstreamHashes).length) throw new Error("Incomplete image-size security coverage");
  if (!apply && plans.some((plan) => plan.needsPatch)) throw new Error("image-size security patch is missing; run npm ci with lifecycle scripts enabled");
  // Validate all targets before the first mechanical dependency-file rewrite.
  if (apply) for (const plan of plans) if (plan.needsPatch) writeFileSync(plan.absolute, plan.source);
  return { reviewedFiles: plans.length, changedFiles: apply ? plans.filter((plan) => plan.needsPatch).length : 0 };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.argv[2];
  if (!["--apply", "--verify"].includes(mode) || process.argv.length !== 3) throw new Error("Use --apply or --verify");
  const result = secureImageSize({ apply: mode === "--apply" });
  console.log(`image-size security: ${result.reviewedFiles} parser files verified; ${result.changedFiles} patched`);
}
