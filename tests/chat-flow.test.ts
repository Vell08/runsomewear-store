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

// Turn 3: out-of-stock variant should explain + suggest, not build order
const r3 = demoReply({
  message: "pesan Rootkit Hoodie obsidian L 1 pcs",
  history: [],
});
assert.ok(!r3.order, "OOS combo must not produce an order");
assert.match(r3.text, /habis/i);
console.log("turn 3 (oos) ->", r3.text.slice(0, 120));

// Turn 4: insufficient quantity vs stock
const r4 = demoReply({
  message: "pesan Payload Tee bone XL 2 pcs",
  history: [],
});
assert.ok(!r4.order, "bone XL is OOS, must not produce an order");
console.log("turn 4 (oos) ->", r4.text.slice(0, 120));

console.log("\nchat-flow test passed.");
