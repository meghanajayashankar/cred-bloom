#!/usr/bin/env node
// Rebuilds a single-file HTML from src/ into dist/index.html.
// Optional: CREDBLOOM_API_BASE=https://your-backend npm run build
// injects the AI proxy URL. Leave it unset for the rule-based (no AI) default.
"use strict";
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");

function build({ apiBase } = {}) {
  let config = read("config.js");
  if (apiBase) {
    let u;
    try { u = new URL(apiBase); } catch { throw new Error("CREDBLOOM_API_BASE is not a valid URL"); }
    if (!/^https?:$/.test(u.protocol)) throw new Error("CREDBLOOM_API_BASE must be http(s)");
    const safe = JSON.stringify(u.origin + u.pathname.replace(/\/$/, "")).replace(/</g, "\\u003c");
    const next = config.replace(/window\.CREDBLOOM_API_BASE\s*=\s*"[^"]*";/, () => `window.CREDBLOOM_API_BASE=${safe};`);
    if (next === config) throw new Error("Could not locate CREDBLOOM_API_BASE assignment in src/config.js");
    config = next;
  }
  // Function replacers avoid "$&"-style patterns inside minified code being interpreted.
  return read("index.template.html")
    .replace("{{CONFIG_JS}}", () => config)
    .replace("{{APP_JS}}", () => read("app.js"))
    .replace("{{STYLES_CSS}}", () => read("styles.css"));
}

module.exports = { build };

if (require.main === module) {
  const out = build({ apiBase: process.env.CREDBLOOM_API_BASE });
  fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true });
  fs.writeFileSync(path.join(ROOT, "dist/index.html"), out);
  console.log("Wrote dist/index.html (" + Buffer.byteLength(out) + " bytes)" +
    (process.env.CREDBLOOM_API_BASE ? " with AI proxy " + process.env.CREDBLOOM_API_BASE : " (rule-based fallback, no AI proxy)"));
}
