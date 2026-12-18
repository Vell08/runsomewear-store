// Guardrail unit test — run with: node tests/guardrail.test.ts
// Node 24+ strips TypeScript types natively.
import assert from "node:assert/strict";
import {
  emptyFacts,
  addProductFacts,
  addSizeFacts,
  verifyAnswer,
  safeReply,
} from "../lib/guardrail";
import { getProduct } from "../lib/catalog";
import { recommendSize } from "../lib/sizes";

let passed = 0;
function ok(cond: boolean, name: string) {
  assert.ok(cond, name);
  passed++;
  console.log(`  ok - ${name}`);
}

const hoodie = getProduct("rootkit-hoodie")!;

// Build facts the way the chat route does for a size recommendation.
const facts = emptyFacts();
addProductFacts(facts, hoodie);
const rec = recommendSize({
  productId: "rootkit-hoodie",
  heightCm: 170,
  weightKg: 68,
  fit: "relaxed",
});
assert.ok(rec);
addSizeFacts(facts, rec.size, rec.stockByColor);

// 1. Demo acceptance case: 170cm / 68kg / longgar -> XL
ok(rec.size === "XL", "recommendSize returns XL for 170cm/68kg/relaxed");
ok(rec.reason.length > 10, "recommendSize returns a reason");

// 2. A correct answer passes the guardrail
const good = `Rekomendasi: Rootkit Hoodie size ${rec.size}. Harga ${"Rp299.000"}. Stok warna obsidian untuk size itu ${rec.stockByColor.obsidian}.`;
const g1 = verifyAnswer(good, facts);
ok(g1.ok, `guardrail accepts fact-based answer (mismatches: ${JSON.stringify(g1.mismatches)})`);

// 3. Wrong price is caught
const badPrice = verifyAnswer("Rootkit Hoodie harganya Rp250.000 ya.", facts);
ok(!badPrice.ok && badPrice.mismatches.some((m) => m.kind === "price"), "guardrail rejects wrong price");

// 4. Size not present in this turn's tool facts is caught
const badSize = verifyAnswer("Coba Rootkit Hoodie ukuran 39-42.", facts);
ok(!badSize.ok && badSize.mismatches.some((m) => m.kind === "size"), "guardrail rejects unknown size");

// 5. Wrong stock number is caught
const badStock = verifyAnswer("Stok Rootkit Hoodie obsidian XL masih 99.", facts);
// note: "99" after "Stok ... masih" -> matched by STOCK_RE
ok(!badStock.ok && badStock.mismatches.some((m) => m.kind === "stock"), "guardrail rejects wrong stock count");

// 6. Safe fallback only contains catalog facts
const fallback = safeReply(facts);
ok(fallback.includes("Rp299.000") && fallback.includes("Rootkit Hoodie"), "safeReply uses tool facts only");

// 7. Out-of-stock combos from catalog are really 0
import { stockFor } from "../lib/catalog";
const cases: [string, string, string][] = [
  ["payload-tee", "bone", "XL"],
  ["decrypt-shorts", "olive", "XXL"],
  ["firewall-jacket", "olive", "M"],
  ["rootkit-hoodie", "obsidian", "L"],
  ["ping-socks", "obsidian", "43-46"],
  ["cache-bag", "olive", "One size"],
];
for (const [pid, color, size] of cases) {
  const p = getProduct(pid)!;
  ok(stockFor(p, color, size) === 0, `OOS: ${pid} ${color} ${size}`);
}

console.log(`\n${passed} assertions passed.`);
