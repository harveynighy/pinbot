// SPDX-License-Identifier: AGPL-3.0-only
// Fails the build if the widget grows past its budget (KAN-23: under ~60 KB gzipped).
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const BUDGET = 60 * 1024;
const file = new URL("../dist/widget.js", import.meta.url);
const size = gzipSync(readFileSync(file)).length;
const kb = (size / 1024).toFixed(1);

if (size > BUDGET) {
  console.error(`widget.js is ${kb} KB gzipped, over the ${BUDGET / 1024} KB budget`);
  process.exit(1);
}
console.log(`widget.js is ${kb} KB gzipped (budget ${BUDGET / 1024} KB)`);
