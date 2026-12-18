// Conversation-context test — run with: npx tsx tests/chat-flow.test.ts
import assert from "node:assert/strict";
import { demoReply } from "../lib/demo-assistant";

const history: { role: string; content: string }[] = [];

function turn(userText: string) {
  const result = demoReply({ message: userText, history: [...history] });
  history.push({ role: "user", content: userText });
  history.push({ role: "assistant", content: result.text });
  return result;
}

// Turn 1: size recommendation
const r1 = turn("Tinggi 170, berat 68 kg, suka longgar, Rootkit Hoodie ukuran apa?");
assert.match(r1.text, /size XL/, "turn 1 should recommend XL");
assert.ok(!r1.order, "turn 1 should not build an order");
console.log("turn 1 ->", r1.text.split("\n").pop());

// Turn 2: order confirmation relying on conversation state
const r2 = turn("aku pesan 1 yang warna taupe");
console.log("turn 2 ->", r2.text);

assert.ok(r2.order, "turn 2 should produce an order payload");
assert.equal(r2.order!.channels.length, 4, "should offer 4 checkout channels");
assert.deepEqual(
  r2.order!.channels.map((c) => c.id),
  ["whatsapp", "shopee", "tokopedia", "tiktokshop"],
);
assert.match(r2.order!.message, /Rootkit Hoodie, taupe, XL, 1 pcs — Rp299\.000/);
assert.match(r2.text, /Rootkit Hoodie/);
assert.match(r2.text, /taupe/);
assert.match(r2.text, /XL/);

// Turn 3: stock check on the OOS variant discussed earlier
const r3 = turn("Rootkit Hoodie obsidian ukuran L ada?");
console.log("turn 3 ->", r3.text);
assert.ok(!r3.order, "stock question must not produce an order");
assert.match(r3.text, /obsidian L: habis/i);
assert.match(r3.text, /XL/, "should suggest obsidian XL");
assert.match(r3.text, /taupe/, "should suggest taupe alternative");

// Turn 4: follow-up variant — taupe L is in stock (10 pcs)
const r4 = turn("kalau taupe L?");
console.log("turn 4 ->", r4.text);
assert.match(r4.text, /taupe L: stok 10 pcs/i);

// Turn 5: different product, fully-OOS color
const r5 = turn("Cache Bag olive ada?");
console.log("turn 5 ->", r5.text);
assert.match(r5.text, /olive.*habis/i);
assert.match(r5.text, /obsidian/i, "should suggest obsidian");

// Turn 6: color + price question must include the price
const r6 = turn("Patch Cap ada warna apa aja? harganya berapa");
console.log("turn 6 ->", r6.text);
assert.match(r6.text, /obsidian/i, "should list obsidian");
assert.match(r6.text, /taupe/i, "should list taupe");
assert.match(r6.text, /Rp99\.000/, "must include the price");

console.log("\nchat-flow test passed.");
