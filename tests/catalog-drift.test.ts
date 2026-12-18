import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// Fails if any fact present in the approved source catalog
// (tests/fixtures/catalog-original.json) drifts from data/catalog.json.
const ours = JSON.parse(readFileSync(join(__dirname, "../data/catalog.json"), "utf8"));
const orig = JSON.parse(readFileSync(join(__dirname, "fixtures", "catalog-original.json"), "utf8"));

let failures = 0;
function check(path: string, a: unknown, b: unknown) {
  const sa = JSON.stringify(a);
  const sb = JSON.stringify(b);
  if (sa !== sb) {
    failures++;
    console.log(`DRIFT ${path}\n  ours: ${sa}\n  orig: ${sb}`);
  }
}

check("brand", ours.brand, orig.brand);
assert.equal(ours.products.length, orig.products.length, "product count differs");

for (const op of orig.products) {
  const p = ours.products.find((x: { id: string }) => x.id === op.id);
  assert.ok(p, `missing product ${op.id}`);
  const base = `products/${op.id}`;
  for (const key of ["name", "category", "price_idr", "sizes"] as const) {
    check(`${base}/${key}`, p[key], op[key]);
  }
  assert.equal(p.colors.length, op.colors.length, `${base} color count differs`);
  for (const oc of op.colors) {
    const c = p.colors.find((x: { name: string }) => x.name === oc.name);
    assert.ok(c, `${base} missing color ${oc.name}`);
    check(`${base}/colors/${oc.name}`, { name: c.name, hex: c.hex, image: c.image }, oc);
  }
}

if (failures) {
  console.log(`\n${failures} catalog drift(s) found`);
  process.exit(1);
}
console.log("catalog matches approved source for all shared fields");
