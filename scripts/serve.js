#!/usr/bin/env node
// Tiny static server for local development (no dependencies).
// Needed because the Web Crypto API (used for sign-in hashing) requires https://, localhost or file://.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const ROOT = path.resolve(__dirname, "..");
const file = process.env.SERVE_FILE || "index.html";
const port = Number(process.env.PORT || 8080);
http.createServer((req, res) => {
  const p = req.url.split("?")[0];
  if (p !== "/" && p !== "/index.html") { res.writeHead(404); return res.end("Not found"); }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8", "x-content-type-options": "nosniff" });
  fs.createReadStream(path.join(ROOT, file)).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`CredBloom prototype: http://localhost:${port}`));
