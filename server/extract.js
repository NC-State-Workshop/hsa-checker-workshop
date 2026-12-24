"use strict";

const { redactPII } = require("./eligibility");

function mockExtract(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function validateExtractedItems(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every((item) => typeof item === "string" && item.trim().length > 0)
  );
}

async function extractItems(text) {
  const sanitizedText = redactPII(text);
  const apiKey = process.env.LLM_API_KEY;

  if (!apiKey) {
    return mockExtract(sanitizedText);
  }

  const baseUrl = process.env.LLM_BASE_URL;
  const model = process.env.LLM_MODEL;
  if (!baseUrl || !model) {
    return mockExtract(sanitizedText);
  }

  const endpoint = baseUrl.replace(/\/+$/, "").endsWith("/chat/completions")
    ? baseUrl.replace(/\/+$/, "")
    : `${baseUrl.replace(/\/+$/, "")}/chat/completions`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);

    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content:
                "Extract only item names from the receipt text. Return a valid JSON array of strings. Do not include prices, quantities, explanations, or eligibility decisions.",
            },
            { role: "user", content: sanitizedText },
          ],
          temperature: 0,
        }),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      return mockExtract(sanitizedText);
    }

    const payload = await response.json();
    const content = payload?.choices?.[0]?.message?.content;
    if (typeof content !== "string") {
      return mockExtract(sanitizedText);
    }

    const parsed = JSON.parse(content.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    if (!validateExtractedItems(parsed)) {
      return mockExtract(sanitizedText);
    }

    return parsed.map((item) => redactPII(item.trim())).filter(Boolean);
  } catch {
    return mockExtract(sanitizedText);
  }
}

module.exports = {
  mockExtract,
  validateExtractedItems,
  extractItems,
};
