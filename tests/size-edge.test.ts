// Size edge-clamp tests — run with: npx tsx tests/size-edge.test.ts
import assert from "node:assert/strict";
import { recommendSize } from "../lib/sizes";

// Base size S + fitted -> stays S with edge message
const small = recommendSize({
  productId: "rootkit-hoodie",
  heightCm: 150,
  weightKg: 40,
  fit: "fitted",
});
assert.ok(small);
assert.equal(small.size, "S");
assert.match(small.reason, /S sudah ukuran terkecil, jadi tetap S/);
console.log("ok - fitted at smallest size stays S");

// Base size XXL + relaxed -> stays XXL with edge message
const big = recommendSize({
  productId: "rootkit-hoodie",
  heightCm: 200,
  weightKg: 120,
  fit: "relaxed",
});
assert.ok(big);
assert.equal(big.size, "XXL");
assert.match(big.reason, /XXL sudah ukuran terbesar, jadi tetap XXL/);
console.log("ok - relaxed at largest size stays XXL");

// Sanity: mid-range still shifts normally
const mid = recommendSize({
  productId: "rootkit-hoodie",
  heightCm: 170,
  weightKg: 68,
  fit: "relaxed",
});
assert.ok(mid);
assert.equal(mid.size, "XL");
assert.match(mid.reason, /naik satu ke XL/);
console.log("ok - relaxed mid-range still steps up to XL");

console.log("\nsize-edge tests passed.");
