"use strict";

function redactPII(value) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED]")
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[REDACTED]")
    .replace(/(?:\+1[\s.-]*)?(?:\(\d{3}\)[\s.-]*|\b\d{3}[\s.-]*)\d{3}[\s.-]*\d{4}\b/g, "[REDACTED]")
    .replace(/\b\d{10}\b/g, "[REDACTED]");
}

function classifyExpense(item, notes = "") {
  if (typeof item !== "string") {
    return { status: "NEEDS_LMN", reason: "The expense needs a Letter of Medical Necessity before it can be confirmed." };
  }

  const text = `${item} ${typeof notes === "string" ? notes : ""}`.toLowerCase();

  const ineligible = [
    "cosmetic surgery",
    "teeth whitening",
    "standard gym membership",
    "general vitamins",
    "non-prescription sunglasses",
  ];
  if (ineligible.some((term) => text.includes(term))) {
    return {
      status: "INELIGIBLE",
      reason: "This expense is generally not eligible for HSA/FSA reimbursement.",
    };
  }

  const needsLMN = [
    "massage gun",
    "ergonomic chair",
    "fitness tracker",
    "weight-loss program",
  ];
  if (needsLMN.some((term) => text.includes(term))) {
    return {
      status: "NEEDS_LMN",
      reason: "This expense may qualify with a Letter of Medical Necessity.",
    };
  }

  const eligible = [
    "prescription medication",
    "bandages",
    "band-aid",
    "contact lens solution",
    "advil",
    "ibuprofen",
    "prescription sunglasses",
  ];
  if (eligible.some((term) => text.includes(term))) {
    return {
      status: "ELIGIBLE",
      reason: "This expense is generally eligible for HSA/FSA reimbursement.",
    };
  }

  const hasSunscreen = text.includes("sunscreen");
  const hasSPF15OrHigher = /spf\s*(?:15|[2-9]\d|\d{3,})\b|\b(?:15|[2-9]\d|\d{3,})\s*\+\s*spf\b/.test(text);
  if (hasSunscreen && hasSPF15OrHigher) {
    return {
      status: "ELIGIBLE",
      reason: "Sunscreen with SPF 15 or higher is generally eligible.",
    };
  }

  if (text.includes("vitamin") && /prescription|prescribed|doctor/.test(text)) {
    return {
      status: "ELIGIBLE",
      reason: "A prescribed vitamin is generally eligible for HSA/FSA reimbursement.",
    };
  }

  return {
    status: "NEEDS_LMN",
    reason: "This expense needs a Letter of Medical Necessity before it can be confirmed.",
  };
}

module.exports = {
  redactPII,
  sanitizePII: redactPII,
  classifyExpense,
  classifyEligibility: classifyExpense,
};
