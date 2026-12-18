// Guardrail: verifies that an LLM answer only states facts that came from
// tool results in the same turn. Pure functions so they can be unit-tested.

export type ToolFacts = {
  products: { id: string; name: string; priceIdr: number; sizes: string[] }[];
  stockValues: number[];
  sizes: string[];
};

export function emptyFacts(): ToolFacts {
  return { products: [], stockValues: [], sizes: [] };
}

export function addProductFacts(facts: ToolFacts, product: {
  id: string;
  name: string;
  price_idr: number;
  sizes: string[];
  colors: { stock: Record<string, number> }[];
}): void {
  if (facts.products.some((p) => p.id === product.id)) return;
  facts.products.push({
    id: product.id,
    name: product.name,
    priceIdr: product.price_idr,
    sizes: product.sizes,
  });
  for (const s of product.sizes) if (!facts.sizes.includes(s)) facts.sizes.push(s);
  for (const c of product.colors)
    for (const v of Object.values(c.stock)) if (!facts.stockValues.includes(v)) facts.stockValues.push(v);
}

export function addSizeFacts(facts: ToolFacts, size: string, stockByColor: Record<string, number>): void {
  if (!facts.sizes.includes(size)) facts.sizes.push(size);
  for (const v of Object.values(stockByColor)) if (!facts.stockValues.includes(v)) facts.stockValues.push(v);
}

const SIZE_RE = /\b(XXL|XL|L|M|S|One size|\d{2}-\d{2})\b/g;
const PRICE_RE = /Rp\s?([\d.]+)/gi;
const STOCK_RE = /(?:stok|tersisa|tersedia|available|sisa|masih)[^\d]{0,60}(\d+)/gi;

type Mismatch = { kind: "price" | "size" | "stock" | "product"; value: string };

export function verifyAnswer(text: string, facts: ToolFacts): { ok: boolean; mismatches: Mismatch[] } {
  const mismatches: Mismatch[] = [];

  for (const m of text.matchAll(PRICE_RE)) {
    const value = Number(m[1].replace(/\./g, ""));
    if (!facts.products.some((p) => p.priceIdr === value)) {
      mismatches.push({ kind: "price", value: m[0] });
    }
  }

  const allowedNames = facts.products.map((p) => p.name.toLowerCase());
  // check every catalog-style product name that appears; also flag invented
  // "Product X" style claims is out of scope — names must come from tool data.
  for (const name of allowedNames) {
    // product is allowed; nothing to check unless absent
    void name;
  }

  // Product names: extract capitalized multi-word candidates is unreliable;
  // instead ensure any known product name mentioned belongs to allowed set is
  // trivially true. What we CAN check: if the text mentions a product-like
  // token not in facts — approximated by checking known catalog names passed
  // via facts.products only. To catch hallucinated products we additionally
  // scan for the word "produk" followed by a capitalized word.
  const productClaims = text.match(/(?:produk|item)\s+([A-Z][A-Za-z]+)/g) ?? [];
  for (const claim of productClaims) {
    const name = claim.replace(/^(?:produk|item)\s+/i, "");
    if (!facts.products.some((p) => p.name.toLowerCase().includes(name.toLowerCase()))) {
      mismatches.push({ kind: "product", value: claim });
    }
  }

  const allowedSizes = new Set(facts.sizes.map((s) => s.toLowerCase()));
  const sizeMatches = text.match(SIZE_RE) ?? [];
  for (const s of sizeMatches) {
    // skip sizes that are part of a price-like or range already counted
    if (!allowedSizes.has(s.toLowerCase())) {
      mismatches.push({ kind: "size", value: s });
    }
  }

  const allowedStock = new Set(facts.stockValues);
  // Strip prices and hyphenated size ranges (e.g. "39-42") so their digits
  // are not mistaken for stock counts.
  const stockText = text.replace(/Rp\s?[\d.]+/gi, " ").replace(/\b\d{2}-\d{2}\b/g, " ");
  for (const m of stockText.matchAll(STOCK_RE)) {
    const n = Number(m[1]);
    if (!allowedStock.has(n)) mismatches.push({ kind: "stock", value: m[1] });
  }

  return { ok: mismatches.length === 0, mismatches };
}

/** Deterministic fallback built only from tool data. */
export function safeReply(facts: ToolFacts, hint?: string): string {
  if (!facts.products.length) {
    return "Maaf, aku tidak menemukan data yang cocok. Coba sebutkan nama produk atau aktivitas yang kamu cari ya.";
  }
  const lines = facts.products.slice(0, 4).map((p) => {
    const price = `Rp${p.priceIdr.toLocaleString("id-ID")}`;
    const sizes = p.sizes.join("/");
    return `• ${p.name} — ${price}, ukuran ${sizes}`;
  });
  return [
    hint ? `${hint}\n` : "",
    "Ini ringkasan dari data katalog yang bisa kupastikan:",
    ...lines,
    "Detail lain bisa kamu cek di halaman produk atau tanyakan lagi ya.",
  ]
    .filter(Boolean)
    .join("\n");
}
