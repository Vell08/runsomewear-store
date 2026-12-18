import assert from "node:assert/strict";
import { buildOrderSummary, checkoutChannels } from "../lib/sizes";

let passed = 0;
function ok(name: string, fn: () => void) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

ok("buildOrderSummary returns 4 channels incl. WhatsApp wa.me link", () => {
  const res = buildOrderSummary([{ productId: "rootkit-hoodie", color: "taupe", size: "XL", qty: 1 }]);
  assert.ok(res);
  const ids = res.channels.map((c) => c.id);
  assert.deepEqual(ids, ["whatsapp", "shopee", "tokopedia", "tiktokshop"]);
  const wa = res.channels.find((c) => c.id === "whatsapp")!;
  assert.ok(wa.url.startsWith("https://wa.me/"));
  assert.ok(wa.url.includes(encodeURIComponent("Rootkit Hoodie")));
});

ok("marketplace channels fall back to /toko-demo when env unset", () => {
  const channels = checkoutChannels("https://wa.me/x?text=hi");
  for (const id of ["shopee", "tokopedia", "tiktokshop"] as const) {
    const c = channels.find((ch) => ch.id === id)!;
    assert.equal(c.url, "/toko-demo", `${id} should fall back to /toko-demo`);
  }
});

ok("buildOrderSummary returns null for out-of-stock variant", () => {
  const res = buildOrderSummary([{ productId: "rootkit-hoodie", color: "obsidian", size: "L", qty: 1 }]);
  assert.equal(res, null);
});

console.log(`\n${passed} checkout tests passed`);
