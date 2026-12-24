# Hack_NCState workshop: demo runbook and backup steps

Updated 24 Dec 2026. Saturday Feb 6, one-hour talk and hands-on build, presented by Dylan Perry.
`specs/SPEC.md` and `specs/UI-SPEC.md` in this repo are the versions to use on stage. The deck's QR code points to this repo.

## The lab in one line
The backend is built live from an empty folder with SPEC.md. The Angular UI comes prebuilt, and UI-SPEC.md, the spec that produced it, is shown beside it. The live UI moment is changing one line of UI-SPEC.md and regenerating just the component.

## Before the event
- Make this repo public before the event. It is private until you do, so the QR code won't open for students.
- Build the UI ahead of time: `npx @angular/cli@22 new hsa-host --skip-tests --skip-git --ssr=false --style=css --defaults`, then generate `hsa-checker.component.ts` from UI-SPEC.md with prompt 3. Keep the prompt, the spec and the result together in the repo so students can see spec → UI. Cache `node_modules`.
- Create `server/data/products.json` with the barcodes you'll scan. The codes below are placeholders; replace them with the codes printed on the items you bring:
  ```json
  {
    "000000000017": "Adhesive bandages, 30 count",
    "000000000024": "Teeth whitening strips",
    "000000000031": "Massage gun",
    "000000000048": "Sunscreen SPF 30"
  }
  ```
- A USB barcode scanner types the digits and presses Enter, so it works in the UPC box with no extra code. Test it on the venue laptop.
- Clone this repo to `../hsa-checker-backup`. It has the tags: `step-1-spec`, `step-2-backend`, `step-2b-edges`, `step-3-ui`, `step-3b-ui-change`, `step-4-tests`, `step-5-curveball`.
- Put the model settings in `server/.env` (`LLM_BASE_URL`, `LLM_MODEL`, `LLM_API_KEY`) and make sure `.env` is in `.gitignore`.
- Record a 5-minute screen capture of the full build. Keep it on your phone and a USB stick.

## Hook: watch it break first (slide 3, about 3 minutes)
- In a scratch folder, give your agent one fuzzy prompt: "Build me an HSA eligibility checker API in Express." Run it, then send two inputs: "Advil, SSN 123-45-6789" and "gym membership".
- Then send the same two inputs to the spec-first build in the backup repo (`git checkout step-4-tests`).
- What the vibe-coded build gets wrong varies run to run. Capture real output in your dry run and keep a screenshot as backup. Fake data only.

## Interrogation prompt (slide 15)
"Read #file:SPEC.md. Before writing any code, list every ambiguity, missing edge case and conflicting rule as numbered questions. Ask. Don't code." Run it live on SPEC.md, pick one or two questions, and add the answers to the spec.

## Prompts, in order (your agent or tool of choice)
1. Backend (live): "Using #file:SPEC.md, scaffold a minimal Node.js + Express backend in a /server folder. Create package.json, eligibility.js (pure functions for classification and PII redaction), and index.js (Express server on port 3000 with CORS and POST /api/check). Follow the spec exactly. Export the Express app from index.js and only call app.listen when the file is run directly, so tests can import it."
2. Receipts and barcodes (live): "Using #file:SPEC.md lines 13 to 15, add POST /api/parse and POST /api/scan to server/index.js and create server/extract.js. For parse, redact PII before calling the model; read LLM_BASE_URL, LLM_MODEL and LLM_API_KEY from the environment; with no key, use a mock that splits on new lines; ask the model for a JSON array of item names only, validate it, and fall back to the mock on bad output. For scan, look the UPC up in server/data/products.json and return 404 for an unknown code. Classify every item with eligibility.js. Add an npm start script that runs node --env-file-if-exists=.env index.js."
3. UI (prebuilt, then one live change): "Using #file:UI-SPEC.md and #file:server/index.js, generate the Angular standalone component hsa-checker.component.ts exactly as the spec describes. Also add provideHttpClient() to src/app/app.config.ts and replace the starter page in app.ts with the component. The app is zoneless, so store every value the template reads (results, loading, errors) in signals and set them with .set() inside the HTTP callbacks." Live: add line 11 to UI-SPEC.md ("Show a count of the eligible items from the receipt.") and run: "#file:UI-SPEC.md changed. Update hsa-checker.component.ts to match, and nothing else."
4. Tests (live): "Using #file:SPEC.md, write a node:test suite in server/eligibility.test.js covering eligible, ineligible, needs-LMN, empty input, a request body that is not valid JSON, and PII redaction, plus a test that extract.js falls back to the mock on invalid JSON and a test that /api/scan finds a known UPC and returns 404 for an unknown one. Add a test script to package.json."
5. Curveball (live): edit SPEC.md first (prescription sunglasses ELIGIBLE, non-prescription INELIGIBLE, or the room's rule), then: "#file:SPEC.md changed. Update eligibility.js and eligibility.test.js to match, and nothing else."

## Live checks
- `cd server && npm install && npm start` (`npm start` loads `server/.env`; with no `.env` it runs in mock mode)
- `curl -X POST http://localhost:3000/api/check -H "Content-Type: application/json" -d '{"item":"Advil for John Doe SSN 123-45-6789"}'` → ELIGIBLE, SSN shown as [REDACTED].
- `curl -X POST http://localhost:3000/api/scan -H "Content-Type: application/json" -d '{"upc":"000000000017"}'` → ELIGIBLE (use one of your real codes on stage).
- Paste this made-up receipt into the receipt box, first with no key (mock), then with the key:
  ```
  CVS #4471  01/22
  Band-Aid flexible 30ct
  Teeth whitening strips
  Theragun mini
  Contact: jane.doe@example.com  919-555-0142
  ```
- Scan the items you brought: green, red and amber badges.
- `npm test`, then break the SSN regex, rerun to show a red test, and undo.

## Red-team talking points (slide 22)
- Prompt injection: text printed on a receipt is input. The model only returns item names; rules decide; its JSON is validated.
- Redaction limits: the regex misses spaced numbers, names and addresses. Say so.
- Hallucinated packages: check every package the agent suggests before installing; commit the lockfile.
- Secrets: keys in .env, .env in .gitignore, never pasted into a prompt or shown on screen.

## Spec sprint (slide 24, 7 minutes)
Timer on screen. Teams open SPEC-TEMPLATE.md from the QR code: 0–2 min goal and interface, 2–4 examples and rules, 4–6 non-goals and tests, 6–7 run the interrogation prompt. Shorten to 5 minutes before cutting it.

## QR code
Point it at this repo once it's public: `specs/` holds SPEC.md, UI-SPEC.md and SPEC-TEMPLATE.md, and `prompts/` holds every prompt. Add a short link. Put the short link in the deck's amber placeholders (slides 19 and 26), regenerate the QR code, and test it signed out on a phone.

## If something breaks
Rule of thumb: if a step stalls for more than 60 seconds, jump to the next tag and keep talking.

| What breaks | What you do | What you say |
|---|---|---|
| Copilot output is wrong or slow | `cd ../hsa-checker-backup && git checkout <next tag>` | "Here's one I made earlier, and that's why you tag checkpoints." |
| Model call fails or Wi-Fi drops | Unset `LLM_API_KEY`, rerun in mock mode, switch to your phone hotspot | "This is why there's a mock. Your demo should never depend on Wi-Fi." |
| Model returns bad JSON | Let the fallback run and point at it | "Validation just saved us." |
| Barcode scanner doesn't type | Type the UPC by hand, or curl /api/scan | "The scanner is just a keyboard." |
| UI regenerate breaks the component | `git checkout step-3-ui` and show the diff instead | "The spec is the source; the code can always be rebuilt." |
| npm install or Angular build fails | Use the cached backup repo, or demo with curl | "The API is the product; the UI is a skin." |
| Laptop or projector dies | Play the recorded video from your phone or USB stick | Narrate over it as if live. |
| Running behind | Cut the curveball first, then the "Where to go next" slide | — |

## 45-minute version
Merge the opening slides, keep one WI slide, skip the live UI change (show `step-3b-ui-change`), drop the curveball, merge "Where to go next" into the habits slide, and keep 5 minutes of Q&A.
