#!/usr/bin/env node
// CI guard: (1) src/ rebuilds byte-identical to index.html,
// (2) the honesty claims the prototype relies on are still true.
"use strict";
const fs = require("fs");
const path = require("path");
const { build } = require("./build");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
let failed = 0;
const fail = m => { failed++; console.error("FAIL  " + m); };
const ok = m => console.log("ok    " + m);

if (build() === html) ok("src/ rebuilds byte-identical to index.html");
else fail("src/ is out of sync with index.html. Run: npm run split");

// Phrases that were deliberately removed because they were false.
const forbidden = ["bcrypt", "zero-knowledge", "Zero-Knowledge", "encrypted proxy", "Gemini", "server-verified"];
for (const p of forbidden) html.includes(p) ? fail(`forbidden claim present: "${p}"`) : ok(`no "${p}" claim`);

// Disclosures that must stay visible.
const required = [
  "SYNTHETIC DEMO DATA", "Synthetic Demo Sandbox", "insufficient evidence",
  "Rule-based fallback (no AI)", "Illustrative, not guaranteed",
  "How these ratings are calculated", "No real email is sent", "unsalted SHA-256",
];
for (const p of required) html.includes(p) ? ok(`disclosure present: "${p}"`) : fail(`missing disclosure: "${p}"`);

if (!/window\.CREDBLOOM_API_BASE\s*=\s*"";/.test(html)) fail('committed index.html must ship with window.CREDBLOOM_API_BASE="" (no hard-coded backend)');
else ok("no backend URL hard-coded");

process.exit(failed ? 1 : 0);
