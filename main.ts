// main.ts — entrypoint for make.fun news-image-20261128 v4.
// Copies the pre-rendered broadsheet (repo/entry.png) to the output
// directory make.fun asks for. Node 22 stdlib only, no network.
// The image is deterministic: two runs produce byte-identical output.
// SPDX-License-Identifier: MIT
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const SOURCE = join(__dirname, "entry.png");
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const LIMIT = 1048576;

function fail(message: string): never {
  console.error(`main.ts: error: ${message}`);
  process.exit(1);
}

const outDir = resolve(OUT_DIR);
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.png");

// Fail fast on a bad source before copying anything: a truncated or
// non-JPEG entry.png must never produce a silent bad output.
if (!existsSync(SOURCE)) fail(`source entry.png is missing at ${SOURCE}`);
const srcStat = statSync(SOURCE);
if (!srcStat.isFile()) fail(`source at ${SOURCE} is not a regular file`);
if (srcStat.size === 0) fail("source entry.png is empty");
const srcHead = readFileSync(SOURCE);
if (srcHead[0] !== 0xff || srcHead[1] !== 0xd8 || srcHead[2] !== 0xff) {
  fail("source entry.png does not start with the JPEG magic bytes ff d8 ff");
}
if (srcHead[srcHead.length - 2] !== 0xff || srcHead[srcHead.length - 1] !== 0xd9) {
  fail("source entry.png does not end with the JPEG end marker ff d9");
}

copyFileSync(SOURCE, outPath);

if (!existsSync(outPath)) fail(`output was not created at ${outPath}`);
const st = statSync(outPath);
if (!st.isFile()) fail(`output at ${outPath} is not a regular file`);
if (st.size === 0) fail("output is empty");
if (st.size > LIMIT) fail(`output is ${st.size} bytes, over the 1,048,576 limit`);
const out = readFileSync(outPath);
if (out[0] !== 0xff || out[1] !== 0xd8 || out[2] !== 0xff) {
  fail("output does not start with the JPEG magic bytes ff d8 ff");
}
if (out[out.length - 2] !== 0xff || out[out.length - 1] !== 0xd9) {
  fail("output does not end with the JPEG end marker ff d9");
}
const src = readFileSync(SOURCE);
if (!out.equals(src)) fail("output bytes differ from repo/entry.png");
console.log(`main.ts: wrote ${outPath} (${st.size} bytes)`);
