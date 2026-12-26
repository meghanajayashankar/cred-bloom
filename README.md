# CredBloom

**Alternative Credit Intelligence — an educational prototype**

## Live demo

Explore the deployed CredBloom dashboard: **[https://cred-bloom.vercel.app](https://cred-bloom.vercel.app)**

The live link opens the hosted HTML application. This repository contains the project files used to maintain and locally test the prototype; changes pushed to GitHub do not automatically update the Vercel deployment unless the repository is connected to the Vercel project and deployment settings are configured.

CredBloom explores how financial evidence beyond a conventional credit history can be organised and explained. It presents an evidence passport, assessment and uncertainty views, cash-flow insights, budgeting guidance and illustrative repayment simulations.

> **Important:** CredBloom is an educational/experimental prototype. It is not a lender, credit bureau, financial adviser or production underwriting system. It does not approve loans, verify a person's financial records, or guarantee credit-score changes. Demo data and user-entered figures must be treated as unverified unless a screen explicitly says otherwise.

## Features in this prototype

- Financial overview and financial-health presentation.
- Evidence Passport with source/status context.
- Assessment Lab and illustrative evidence-strength/uncertainty views.
- Flexi EMI and what-if simulations.
- Ledger-gap and cash-flow analysis.
- Money Coach / AI-advice interface with a rule-based fallback.
- Fairness, privacy and governance explanations.
- Synthetic demo profiles and local browser-side prototype data.

The exact functionality is determined by the checked-in application bundle in `src/app.js` and its HTML/CSS shell. Some integrations and workflows are demonstrations rather than live financial-service integrations.

## Technology and repository layout

This repository currently preserves the **compiled production application**, not the original React component source. The `src/` directory name is retained for the existing build pipeline; `src/app.js` is a bundled/minified application and `src/styles.css` is compiled CSS. The original editable component tree and source maps were not included in the files used to prepare this repository.

```text
credbloom/
├── index.html                    # Current canonical deployed HTML snapshot
├── package.json
├── README.md
├── .gitignore
├── .env.example
├── src/
│   ├── app.js                     # Bundled application JavaScript
│   ├── styles.css                 # Compiled CSS
│   ├── config.js                  # Browser runtime config (no secrets)
│   └── index.template.html        # HTML shell with build placeholders
├── scripts/
│   ├── split.js                   # Extracts index.html into src/
│   ├── build.js                   # Rebuilds dist/index.html from src/
│   ├── verify.js                  # Checks consistency and required disclosures
│   └── serve.js                   # Small local static server
└── server/
    ├── credbloom-ai-proxy.js      # Optional Node.js AI proxy
    └── test/
        └── proxy.test.js          # Automated proxy tests (mock upstream)
```

## Requirements

- Node.js 18 or newer
- npm (bundled with Node.js)
- An Anthropic API key only if you choose to run the optional AI proxy against the real Anthropic API

No third-party npm packages are required by the current scripts or proxy.

## Run the dashboard locally

```bash
npm start
```

Open <http://localhost:8080>.

The default local server serves the root `index.html`, which is the canonical snapshot and has the AI proxy URL left empty. The dashboard therefore uses its rule-based fallback unless you build/configure it with a proxy URL.

## Build from the split files

```bash
npm run build
```

This writes `dist/index.html`. To serve that generated build instead:

**Windows PowerShell**

```powershell
$env:SERVE_FILE="dist/index.html"
npm start
```

**macOS/Linux**

```bash
SERVE_FILE=dist/index.html npm start
```

To regenerate the split files from the canonical HTML snapshot:

```bash
npm run split
npm run verify
```

`split` overwrites the files in `src/` using `index.html`. Do not edit `src/` and then run `npm run split`, because those edits will be overwritten. `index.html` is currently the source of truth.

## Optional AI proxy

The optional proxy is a separate Node.js service. It keeps the Anthropic API key on the server and exposes `/api/copilot` and `/api/money-coach`. The browser must be configured with the proxy's public base URL for AI requests to use it; otherwise the frontend's rule-based fallback remains active.

### 1. Configure the proxy environment

Set environment variables in your hosting provider's secret/configuration settings. Do **not** commit `.env` or a real API key.

Required:

- `ANTHROPIC_API_KEY` — server-side API key.

Optional:

- `PORT` — port to listen on (default is defined by the server implementation).
- `ALLOWED_ORIGIN` — allowed browser origin; configure this to your deployed frontend origin.
- `MODEL` — Anthropic model name.
- `RATE_LIMIT_PER_MIN` — per-process request limit.
- `ANTHROPIC_API_URL` — alternate Anthropic-compatible API endpoint, if intentionally required.
- `TRUST_PROXY` — only enable when the service is behind a trusted reverse proxy and its forwarding headers are correctly configured.

Start locally after setting the required variables:

```bash
npm run proxy
```

The health endpoint is `/healthz`. The API endpoints are `/api/copilot` and `/api/money-coach`.

### 2. Configure the frontend build

Build with your deployed proxy base URL:

**Windows PowerShell**

```powershell
$env:CREDBLOOM_API_BASE="https://your-proxy.example.com"
npm run build
```

**macOS/Linux**

```bash
CREDBLOOM_API_BASE=https://your-proxy.example.com npm run build
```

Deploy `dist/index.html` using your static hosting provider. Do not put the Anthropic key in frontend code or in `CREDBLOOM_API_BASE`.

> The proxy's rate limiter is in-memory and process-local. If you run multiple instances, use a shared rate-limit store before treating the limit as global. The proxy tests use a mock upstream; passing them does not prove that a real API key, provider account or production deployment is configured.

## Checks and tests

Run the full local verification suite before committing:

```bash
npm run ci
```

This runs:

1. JavaScript syntax checks for the server and scripts.
2. `verify.js`, which checks that the split files rebuild byte-for-byte to `index.html` and checks required prototype disclosures.
3. Node's built-in test runner against the AI proxy using a mock upstream.

Run the proxy tests alone with:

```bash
npm test
```

## Git workflow

A simple workflow is sufficient:

```bash
git status
git add -A
git commit -m "Describe the change"
git push
```

For feature work, create a branch and open a pull request:

```bash
git switch -c feature/short-description
# make and test changes
npm run ci
git add -A
git commit -m "Add short description"
git push -u origin feature/short-description
```

Keep `index.html` and `src/` in sync. Run `npm run verify` before pushing changes that touch the app shell or bundle. Keep `.env`, API keys, deployment credentials and personal financial data out of Git.

## Known limitations

- The original React/Vite source components are not present in this repository snapshot; the frontend is a compiled bundle.
- The default frontend config has an empty API base URL, so AI features use a rule-based fallback unless a separately deployed proxy is configured.
- The AI proxy is optional and is not itself proof of a live AI integration.
- Account Aggregator / bank connectivity shown in the prototype is not a live production integration. Do not represent simulated flows as connected financial accounts.
- Browser-side storage and demo flows are not equivalent to production authentication, a secure database or multi-user isolation.
- No real underwriting, loan approval or bureau-score prediction should be inferred from the prototype.

## Responsible use

Use synthetic or non-sensitive test data in demos. Do not upload real bank statements, account credentials, identity documents or another person's financial information to an experimental deployment. Before any real-world financial use, the product would need substantial security, privacy, consent, data-retention, model-validation, accessibility and regulatory review.

---

Built as an experimental project to explore explainable alternative financial evidence and user-centred financial insights.
