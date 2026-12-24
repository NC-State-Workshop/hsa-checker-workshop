# HSA/FSA Expense Eligibility Checker (Public IRS Pub 502 Demo)

1. Goal: Classify a user-submitted expense description into `ELIGIBLE`, `INELIGIBLE`, or `NEEDS_LMN` (Letter of Medical Necessity).
2. API: `POST /api/check` accepting `{ "item": string, "notes"?: string }` and returning `{ "status": "ELIGIBLE" | "INELIGIBLE" | "NEEDS_LMN", "reason": string, "sanitizedInput": string }`.
3. Eligible examples: prescription medication, bandages (including Band-Aid), contact lens solution, sunscreen SPF 15+, Advil/ibuprofen, prescription sunglasses.
4. Ineligible examples: cosmetic surgery, teeth whitening, standard gym membership, general vitamins without prescription, non-prescription sunglasses.
5. Needs LMN examples: massage gun, ergonomic chair, fitness tracker, weight-loss program.
6. Guardrail (Zero-PII): Before logging or returning `sanitizedInput`, redact any SSN patterns (`XXX-XX-XXXX`), email addresses, or 10-digit phone numbers with `[REDACTED]`.
7. Validation: Reject empty `item` strings, and request bodies that are not valid JSON, with HTTP 400 and a clear JSON error message.
8. Backend: Node.js + Express (port 3000) with CORS enabled and pure-function rule engine in `eligibility.js` for unit testing.
9. Frontend: Prebuilt Angular standalone component, generated from `UI-SPEC.md`, calling the API with a color-coded status badge.
10. Tests: Automated unit tests covering eligible, ineligible, needs-LMN, empty or malformed input, PII redaction, mock fallback, and barcode lookup.
11. Non-Goal: No database. Runs locally with no API keys (mock mode).
12. Tone: Plain-English explanations suitable for a benefits member.
13. Parse: `POST /api/parse` accepts `{ "text": string }` (a pasted receipt) and returns `{ "items": [{ "item": string, "status", "reason" }] }`. Redact PII from `text` first. The model only extracts item names as a JSON array of strings; it never decides eligibility. Each item is then classified by `eligibility.js`.
14. Model config: Call any OpenAI-compatible chat endpoint set by `LLM_BASE_URL`, `LLM_MODEL` and `LLM_API_KEY`. If no key is set, use a mock extractor that splits the text on new lines. Validate the model's JSON; on bad output, fall back to the mock.
15. Scan: `POST /api/scan` accepts `{ "upc": string }`, looks up the product name in `data/products.json` (sample data, no outside calls), returns 404 with a clear message for an unknown code, and classifies the name with `eligibility.js`.
