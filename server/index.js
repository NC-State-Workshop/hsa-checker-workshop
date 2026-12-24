"use strict";

const express = require("express");
const cors = require("cors");
const { classifyExpense, redactPII } = require("./eligibility");
const { extractItems } = require("./extract");
const products = require("./data/products.json");

const app = express();

app.use(cors());
app.use(express.json());

app.post("/api/check", (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { item, notes } = body;

  if (typeof item !== "string" || item.trim().length === 0) {
    return res.status(400).json({
      error: "The item field is required and must be a non-empty string.",
    });
  }

  if (notes !== undefined && typeof notes !== "string") {
    return res.status(400).json({
      error: "The notes field must be a string.",
    });
  }

  const result = classifyExpense(item, typeof notes === "string" ? notes : "");

  return res.json({
    status: result.status,
    reason: result.reason,
    sanitizedInput: redactPII(item.trim()),
  });
});

app.post("/api/parse", async (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { text } = body;

  if (typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({
      error: "The text field is required and must be a non-empty string.",
    });
  }

  const sanitizedText = redactPII(text);
  const extractedItems = await extractItems(sanitizedText);
  const items = extractedItems.map((item) => {
    const safeItem = redactPII(item);
    const result = classifyExpense(safeItem);
    return {
      item: safeItem,
      status: result.status,
      reason: result.reason,
    };
  });

  return res.json({ items });
});

app.post("/api/scan", (req, res) => {
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const { upc } = body;

  if (typeof upc !== "string" || upc.trim().length === 0) {
    return res.status(400).json({
      error: "The upc field is required and must be a non-empty string.",
    });
  }

  const code = upc.trim();
  const productName = products[code];
  if (!productName) {
    return res.status(404).json({
      error: `Unknown UPC code: ${code}`,
    });
  }

  const safeName = redactPII(productName);
  const result = classifyExpense(safeName);

  return res.json({
    status: result.status,
    reason: result.reason,
    sanitizedInput: safeName,
  });
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({
      error: "The request body must be valid JSON.",
    });
  }
  return next(err);
});

if (require.main === module) {
  app.listen(3000, () => {
    console.log("HSA Checker API listening on port 3000");
  });
}

module.exports = app;
