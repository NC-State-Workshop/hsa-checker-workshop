"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const app = require("./index");
const { classifyExpense, redactPII } = require("./eligibility");
const { extractItems } = require("./extract");

test("classifies eligible expenses", () => {
  for (const item of [
    "Prescription medication",
    "Bandages",
    "Band-Aid flexible 30ct",
    "Contact lens solution",
    "Sunscreen SPF 30",
    "Advil",
    "Prescription sunglasses",
  ]) {
    assert.equal(classifyExpense(item).status, "ELIGIBLE");
  }
});

test("classifies ineligible expenses", () => {
  for (const item of [
    "Cosmetic surgery",
    "Teeth whitening",
    "Standard gym membership",
    "General vitamins",
    "Non-prescription sunglasses",
  ]) {
    assert.equal(classifyExpense(item).status, "INELIGIBLE");
  }
});

test("classifies expenses needing a Letter of Medical Necessity", () => {
  for (const item of ["Massage gun", "Ergonomic chair", "Fitness tracker", "Weight-loss program"]) {
    assert.equal(classifyExpense(item).status, "NEEDS_LMN");
  }
});

test("rejects empty input in the check API", async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ item: "   " }),
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
});

test("rejects a request body that is not valid JSON", async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());

  const address = server.address();
  const response = await fetch(`http://127.0.0.1:${address.port}/api/check`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "not json",
  });

  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(typeof body.error, "string");
});

test("redacts SSNs, email addresses, and phone numbers", () => {
  const input =
    "Patient 123-45-6789, jane@example.com, (919) 555-0101";
  assert.equal(
    redactPII(input),
    "Patient [REDACTED], [REDACTED], [REDACTED]",
  );
});

test("extract falls back to mock extraction on invalid model JSON", async (t) => {
  const previousEnv = {
    LLM_API_KEY: process.env.LLM_API_KEY,
    LLM_BASE_URL: process.env.LLM_BASE_URL,
    LLM_MODEL: process.env.LLM_MODEL,
  };
  const previousFetch = global.fetch;

  process.env.LLM_API_KEY = "test-key";
  process.env.LLM_BASE_URL = "http://localhost/v1";
  process.env.LLM_MODEL = "test-model";
  global.fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: "not valid JSON" } }],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );

  t.after(() => {
    global.fetch = previousFetch;
    for (const [name, value] of Object.entries(previousEnv)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  });

  assert.deepEqual(await extractItems("Advil\nBandages"), ["Advil", "Bandages"]);
});

test("scan finds a known UPC and returns 404 for an unknown UPC", async (t) => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());

  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const knownResponse = await fetch(`${baseUrl}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ upc: "000000000017" }),
  });
  assert.equal(knownResponse.status, 200);
  const knownBody = await knownResponse.json();
  assert.equal(knownBody.status, "ELIGIBLE");
  assert.equal(knownBody.sanitizedInput, "Adhesive bandages, 30 count");

  const unknownResponse = await fetch(`${baseUrl}/api/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ upc: "999999999999" }),
  });
  assert.equal(unknownResponse.status, 404);
  const unknownBody = await unknownResponse.json();
  assert.match(unknownBody.error, /Unknown UPC code/);
});
