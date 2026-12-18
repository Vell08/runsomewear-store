import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Fails if any product fact in data/catalog.json differs from the approved
// source catalog (tests/fixtures/catalog-approved.json).
const ours = JSON.parse(readFileSync(join(__dirname, "../data/catalog.json"), "utf8"));
const approved = JSON.parse(
  readFileSync(join(__dirname, "fixtures", "catalog-approved.json"), "utf8"),
);

assert.deepEqual(ours.brand, approved.brand, "brand block differs");
assert.deepEqual(
  ours.products,
  approved.products,
  "products differ from approved catalog (price, sizes, colors, stock, material, care)",
);
assert.deepEqual(
  ours.size_guide,
  approved.size_guide,
  "size_guide differs from approved catalog",
);

console.log("catalog matches approved source exactly (products + size_guide)");
