#!/usr/bin/env node
//
// Decides whether this run may read Appwrite, and records a recovery attempt when it needs one.
//
// USAGE
//   node claim.mjs <siteDir>
//
// Writes `mode=normal|recover|wait` and `max_rows=` to $GITHUB_OUTPUT. On `recover` it also writes
// `recovery.json` into the site, which the workflow pushes before the archiver reads a row.

import fs from "node:fs";
import path from "node:path";
import { readPlan, rowCap } from "./src/archive.js";

const root = path.resolve(process.argv[2] ?? "");
if (!process.argv[2]) {
  console.error("usage: node claim.mjs <siteDir>");
  process.exit(1);
}
const read = (name) => {
  try {
    return JSON.parse(fs.readFileSync(path.join(root, name), "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
};

const now = Date.now();
const manifest = read("manifest.json");
const mode = readPlan(manifest, read("recovery.json"), now);
if (mode === "recover") {
  fs.writeFileSync(path.join(root, "recovery.json"), JSON.stringify({ at: new Date(now).toISOString() }));
}
const out = `mode=${mode}\nmax_rows=${rowCap(mode, manifest) ?? ""}\n`;
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, out);
process.stdout.write(out);
