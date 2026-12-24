# HSA/FSA eligibility checker

HSA/FSA eligibility checker, built spec-first with GitHub Copilot agent mode. Hack_NCState 2027 workshop.

> **Not advice.** This is a demo based on public IRS Publication 502 examples. It is not tax or benefits advice, and every product, receipt and barcode in it is made-up sample data.

## Before the workshop

Please set these up before you arrive. You don't need a model API key: the app runs in mock mode without one.

1. **GitHub account:** sign in, or create one. Verified students can get the free Copilot Student plan through [GitHub Education](https://education.github.com/); apply early, since verification can take a few days. Anyone else can use Copilot Free.
2. **VS Code with GitHub Copilot:** install [VS Code](https://code.visualstudio.com/), add the GitHub Copilot extension, sign in with GitHub, open Copilot Chat and check that **Agent** shows in the mode picker.
3. **Node.js 24 LTS and Git:** install both, then check them:

   ```bash
   node --version   # v24.x (v22.22.3 or newer also works)
   git --version
   ```

Copilot Free and Student pick the model for you, so your generated code won't match the demo line for line. That's expected: the spec stays the same, and the code is allowed to differ.

## How it was built

The specs came first: [`specs/SPEC.md`](specs/SPEC.md) for the API and [`specs/UI-SPEC.md`](specs/UI-SPEC.md) for the screen. Every piece of code after that came from one prompt in [`prompts/`](prompts/), run in Copilot agent mode, with one checkpoint tag per prompt. When a requirement changed, the spec changed first and the code was regenerated from it.

## Quick start (mock mode, no key)

Terminal 1, the API on port 3000:

```bash
cd server
npm install
npm start
```

Terminal 2, the UI on port 4200:

```bash
cd hsa-host
npm install
npx ng serve
```

Open http://localhost:4200 and try all three boxes: an item, a pasted receipt, and a barcode (UPC).

### Check the API with curl

```bash
# Eligible, with the SSN redacted
curl -X POST http://localhost:3000/api/check -H "Content-Type: application/json" \
  -d '{"item":"Advil for John Doe SSN 123-45-6789"}'

# Empty item: HTTP 400 with a JSON error
curl -X POST http://localhost:3000/api/check -H "Content-Type: application/json" -d '{"item":""}'

# Known barcode: ELIGIBLE
curl -X POST http://localhost:3000/api/scan -H "Content-Type: application/json" -d '{"upc":"000000000017"}'

# Unknown barcode: HTTP 404 with a clear message
curl -X POST http://localhost:3000/api/scan -H "Content-Type: application/json" -d '{"upc":"999"}'

# A pasted receipt, one item per line
curl -X POST http://localhost:3000/api/parse -H "Content-Type: application/json" \
  -d '{"text":"Band-Aid flexible 30ct\nTeeth whitening strips\nTheragun mini"}'
```

The sample barcodes are in [`server/data/products.json`](server/data/products.json).

### Run the tests

```bash
cd server
npm test
```

## Use a real model (optional)

`/api/parse` can call any OpenAI-compatible chat endpoint to pull item names out of a messy receipt. The model only extracts names; the rules in `server/eligibility.js` still decide eligibility.

```bash
cp server/.env.example server/.env
# then fill in LLM_BASE_URL, LLM_MODEL and LLM_API_KEY
```

`server/.env` is ignored by Git. Never commit it, and never paste a key into a prompt. With no key, or if the model returns bad JSON, the app falls back to mock mode.

## Walk the build

Each tag is one step of the workshop. Check one out to see the repo exactly as it was at that point:

```bash
git checkout step-3-ui
```

| Tag | What it adds | Prompt |
|---|---|---|
| `step-1-spec` | `SPEC.md`, `UI-SPEC.md`, the prompts, `.gitignore`, `.env.example` | none |
| `step-2-backend` | `server/` with `/api/check`, the rules and PII redaction | [01](prompts/01-backend.md) |
| `step-2b-edges` | `extract.js`, `/api/parse`, `/api/scan`, `npm start` | [02](prompts/02-receipts-and-barcodes.md) |
| `step-3-ui` | `hsa-host/` and the checker component | [03](prompts/03-ui.md) |
| `step-3b-ui-change` | `UI-SPEC.md` line 11 and the eligible-item count | [03b](prompts/03b-ui-change.md) |
| `step-4-tests` | `eligibility.test.js` and `npm test` | [04](prompts/04-tests.md) |
| `step-5-curveball` | The sunglasses rule in `SPEC.md`, then the rules and tests | [05](prompts/05-curveball.md) |

Run `npm install` again in `server/` and `hsa-host/` after you switch tags. Use `git checkout main` to come back.

`main` already includes the curveball. To try the curveball yourself, start from `git checkout -b my-curveball step-4-tests`.

## Try it yourself

1. Run [prompt 00](prompts/00-interrogate.md) on `specs/SPEC.md` and answer one of its questions in the spec.
2. Change a line of `SPEC.md`, then ask Copilot: `#file:SPEC.md changed. Update eligibility.js and eligibility.test.js to match, and nothing else.`
3. Run `npm test`.

One gap to start with: in mock mode, a receipt's store header and contact line come back as items and get `NEEDS_LMN`, because the spec doesn't say what a line that matches no rule should return. Decide in `SPEC.md`, then regenerate.

To write a spec for your own hackathon project, start from [`specs/SPEC-TEMPLATE.md`](specs/SPEC-TEMPLATE.md).

## Requirements

- Node.js 24 LTS or newer (22.22.3 or newer also works)
- Git
- VS Code with GitHub Copilot, for the prompts

## License

[MIT](LICENSE)
