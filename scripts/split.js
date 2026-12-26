#!/usr/bin/env node
// Splits the single-file index.html into readable parts under src/ so that
// code review, blame and diffs on GitHub stay usable.
//   index.html  ->  src/index.template.html + src/config.js + src/app.js + src/styles.css
// index.html remains the source of truth; `npm run verify` proves the split
// rebuilds byte-for-byte to the same file.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function carve(source, openRe, close, token) {
  const m = openRe.exec(source);
  if (!m) throw new Error("Could not find " + openRe);
  const innerStart = m.index + m[0].length;
  const innerEnd = source.indexOf(close, innerStart);
  if (innerEnd < 0) throw new Error("Could not find " + close);
  return {
    inner: source.slice(innerStart, innerEnd),
    rest: source.slice(0, innerStart) + token + source.slice(innerEnd),
  };
}

let t = html;
const cfg = carve(t, /<script>(?=\/\* Set to the URL)/, "</script>", "{{CONFIG_JS}}");
t = cfg.rest;
const app = carve(t, /<script type="module" crossorigin>/, "</script>", "{{APP_JS}}");
t = app.rest;
const css = carve(t, /<style rel="stylesheet" crossorigin>/, "</style>", "{{STYLES_CSS}}");
t = css.rest;

fs.mkdirSync(path.join(ROOT, "src"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/index.template.html"), t);
fs.writeFileSync(path.join(ROOT, "src/config.js"), cfg.inner);
fs.writeFileSync(path.join(ROOT, "src/app.js"), app.inner);
fs.writeFileSync(path.join(ROOT, "src/styles.css"), css.inner);
console.log("Split index.html into src/ (template, config.js, app.js, styles.css)");
