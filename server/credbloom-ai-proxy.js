// Minimal secure backend for CredBloom AI advice. Node 18+, no dependencies.
//
//   ANTHROPIC_API_KEY=sk-... ALLOWED_ORIGIN=https://your-site.example node server/credbloom-ai-proxy.js
//
// Then build/serve the front end with window.CREDBLOOM_API_BASE="https://your-backend"
// (see README: `CREDBLOOM_API_BASE=https://your-backend npm run build`).
//
// The API key stays on the server. The browser sends only the user's own question and
// figures, and only after the user opts in under Settings -> AI advice.
"use strict";
const http = require("http");

const SYSTEM =
  "You are a cautious budgeting explainer inside an educational prototype. Use ONLY the figures provided. " +
  "Never say or imply a loan will be approved, that a lender will accept the user, or that any action will raise a credit score. " +
  "State uncertainty, note that figures are self-declared and unverified, and suggest speaking to a lender or a human adviser for decisions. Keep answers under 250 words.";

const MAX_FIGURE = 1e8;
// Non-negative amounts (income, rent, EMI, ...).
const amount = v => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_FIGURE;
// Derived facts such as "surplus" can legitimately be negative (a monthly deficit).
const signed = v => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= MAX_FIGURE;
const cleanLabel = s => s.replace(/[^\p{L}\p{N} .,&()/'%+-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);

function createServer(env = process.env) {
  const {
    ANTHROPIC_API_KEY,
    ALLOWED_ORIGIN = "",
    MODEL = "claude-sonnet-5-5",
    ANTHROPIC_API_URL = "https://api.anthropic.com/v1/messages",
    TRUST_PROXY = "",
    RATE_LIMIT_PER_MIN = "10",
  } = env;
  if (!ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY is required");
  const limit = Math.max(1, Number(RATE_LIMIT_PER_MIN) || 10);

  // --- naive in-memory rate limiter (per process; use a shared store if you scale out) ---
  const hits = new Map();
  const limited = ip => {
    const n = Date.now();
    const a = (hits.get(ip) || []).filter(t => n - t < 6e4);
    a.push(n);
    hits.set(ip, a);
    return a.length > limit;
  };
  const prune = setInterval(() => {
    const n = Date.now();
    for (const [ip, a] of hits) if (!a.some(t => n - t < 6e4)) hits.delete(ip);
  }, 6e4);
  prune.unref();

  const clientIp = req =>
    TRUST_PROXY ? String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress : req.socket.remoteAddress;

  async function ask(prompt) {
    const r = await fetch(ANTHROPIC_API_URL, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: MODEL, max_tokens: 700, system: SYSTEM, messages: [{ role: "user", content: prompt }] }),
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error("model error " + r.status);
    const j = await r.json();
    return { text: j.content.filter(c => c.type === "text").map(c => c.text).join("\n"), model: j.model || MODEL };
  }

  const server = http.createServer(async (req, res) => {
    const send = (code, body) => {
      res.writeHead(code, {
        "content-type": "application/json",
        "access-control-allow-origin": ALLOWED_ORIGIN || "null",
        "access-control-allow-methods": "POST, OPTIONS",
        "access-control-allow-headers": "content-type",
        vary: "Origin",
        "x-content-type-options": "nosniff",
        "cache-control": "no-store",
      });
      res.end(code === 204 ? undefined : JSON.stringify(body));
    };
    const path = (req.url || "").split("?")[0];

    if (req.method === "GET" && path === "/healthz") return send(200, { ok: true });
    if (req.method === "OPTIONS") return send(204, {});
    if (req.method !== "POST") return send(405, { error: "POST only" });
    if (limited(clientIp(req))) return send(429, { error: "Too many requests" });

    let raw = "";
    for await (const c of req) {
      raw += c;
      if (raw.length > 2e4) { send(413, { error: "Too large" }); return req.destroy(); }
    }
    let b;
    try { b = JSON.parse(raw); } catch { return send(400, { error: "Invalid JSON" }); }
    if (!b || typeof b !== "object") return send(400, { error: "Invalid JSON" });

    try {
      if (path === "/api/copilot") {
        const q = String(b.question || "").slice(0, 500);
        if (q.length < 2) return send(400, { error: "Question too short" });
        const facts = (Array.isArray(b.facts) ? b.facts : [])
          .slice(0, 20)
          .filter(f => f && typeof f.label === "string" && signed(f.val))
          .map(f => `${cleanLabel(f.label)}: ${f.val}`)
          .join("\n");
        const r = await ask(`User figures (self-declared, unverified):\n${facts || "none"}\n\nQuestion: ${q}`);
        return send(200, { answer: r.text, isFallback: false, modelUsed: r.model });
      }
      if (path === "/api/money-coach") {
        const { income, rent, emiAmount, essentials, balance } = b;
        if (![income, rent, emiAmount, essentials, balance].every(amount)) return send(400, { error: "Invalid financial figures" });
        const r = await ask(
          `Write a short resilience review (liquidity, debt capacity, next steps) for these self-declared monthly figures in INR: income ${income}, rent ${rent}, existing EMI ${emiAmount}, essentials ${essentials}, savings balance ${balance}.`
        );
        return send(200, { analysis: r.text, isFallback: false, modelUsed: r.model });
      }
      send(404, { error: "Not found" });
    } catch {
      // Never leak upstream details to the browser; the front end falls back to rule-based advice.
      send(502, { error: "AI backend unavailable" });
    }
  });
  server.on("close", () => clearInterval(prune));
  return server;
}

module.exports = { createServer, SYSTEM, cleanLabel };

if (require.main === module) {
  const { PORT = 8787, ALLOWED_ORIGIN = "" } = process.env;
  if (!ALLOWED_ORIGIN) console.warn("WARNING: ALLOWED_ORIGIN is not set; browsers will be blocked by CORS.");
  createServer().listen(PORT, () => console.log("CredBloom AI proxy on :" + PORT));
}
