# 02 Receipts and barcodes (live, tag step-2b-edges)

```
Using #file:SPEC.md lines 13 to 15, add POST /api/parse and POST /api/scan to server/index.js and create server/extract.js. For parse, redact PII before calling the model; read LLM_BASE_URL, LLM_MODEL and LLM_API_KEY from the environment; with no key, use a mock that splits on new lines; ask the model for a JSON array of item names only, validate it, and fall back to the mock on bad output. For scan, look the UPC up in server/data/products.json and return 404 for an unknown code. Classify every item with eligibility.js. Add an npm start script that runs node --env-file-if-exists=.env index.js.
```
