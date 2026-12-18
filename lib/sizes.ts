import { getCatalog, getColor, getProduct, stockFor } from "./catalog";


const APPAREL_SIZES = ["S", "M", "L", "XL", "XXL"];

function clampIndex(idx: number, max: number): number {
  return Math.max(0, Math.min(idx, max));
}

/**
 * Deterministic size recommendation based on size_guide.body_ranges + fit_rule.
 * fit: "fitted" | "regular" | "relaxed" (longgar => relaxed).
 */
export function recommendSize(input: {
  productId: string;
  heightCm: number;
  weightKg: number;
  fit: "fitted" | "regular" | "relaxed";
}): {
  size: string;
  reason: string;
  stockByColor: Record<string, number>;
} | null {
  const product = getProduct(input.productId);
  if (!product) return null;
  const guide = getCatalog().size_guide;

  // Non-apparel products (one-size or sock sizes): no height/weight mapping.
  const isApparel = product.sizes.every((s) => APPAREL_SIZES.includes(s));
  if (!isApparel) {
    const size = product.sizes.includes("One size")
      ? "One size"
      : product.sizes[Math.floor(product.sizes.length / 2)];
    const stockByColor: Record<string, number> = {};
    for (const c of product.colors) stockByColor[c.name] = c.stock[size] ?? 0;
    return {
      size,
      reason: `Produk ini tidak memakai size S–XXL; rekomendasi ${size} berdasarkan panduan produk.`,
      stockByColor,
    };
  }

  // Approved fit_rule: pick the larger of the height-based and
  // weight-based size; 'relaxed' = one size up, 'fitted' = one size down.
  const ranges = guide.body_ranges;
  const sizeIndexFor = (value: number, key: "height_cm" | "weight_kg"): number => {
    let best = 0;
    let bestDist = Infinity;
    APPAREL_SIZES.forEach((s, i) => {
      const r = ranges[s];
      if (!r) return;
      const [lo, hi] = r[key];
      const dist = value < lo ? lo - value : value > hi ? value - hi : 0;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    });
    return best;
  };
  const heightIdx = sizeIndexFor(input.heightCm, "height_cm");
  const weightIdx = sizeIndexFor(input.weightKg, "weight_kg");
  const baseIdx = Math.max(heightIdx, weightIdx);

  const fitShift = input.fit === "fitted" ? -1 : input.fit === "relaxed" ? 1 : 0;
  const desiredIdx = baseIdx + fitShift;
  const sizeIdx = clampIndex(desiredIdx, APPAREL_SIZES.length - 1);
  const size = APPAREL_SIZES[sizeIdx];
  const hitEdge = desiredIdx !== sizeIdx;
  if (!product.sizes.includes(size)) {
    // product lacks this size; pick nearest available
    const fallback = product.sizes
      .map((s) => APPAREL_SIZES.indexOf(s))
      .filter((i) => i >= 0)
      .sort((a, b) => Math.abs(a - sizeIdx) - Math.abs(b - sizeIdx))[0];
    const fbSize = APPAREL_SIZES[fallback];
    const stockByColor: Record<string, number> = {};
    for (const c of product.colors) stockByColor[c.name] = c.stock[fbSize] ?? 0;
    return {
      size: fbSize,
      reason: `Size ${size} tidak tersedia untuk produk ini; ${fbSize} adalah yang paling mendekati.`,
      stockByColor,
    };
  }

  const baseSize = APPAREL_SIZES[baseIdx];
  const reason = hitEdge
    ? input.fit === "fitted"
      ? `${baseSize} sudah ukuran terkecil, jadi tetap ${size}.`
      : `${baseSize} sudah ukuran terbesar, jadi tetap ${size}.`
    : input.fit === "relaxed"
      ? `Tinggi ${input.heightCm} cm dan berat ${input.weightKg} kg masuk size dasar ${baseSize}; karena kamu suka longgar, naik satu ke ${size}.`
      : input.fit === "fitted"
        ? `Tinggi ${input.heightCm} cm dan berat ${input.weightKg} kg masuk size dasar ${baseSize}; karena kamu suka pas, turun satu ke ${size}.`
        : `Tinggi ${input.heightCm} cm dan berat ${input.weightKg} kg sesuai size ${size} dengan fit regular.`;

  const stockByColor: Record<string, number> = {};
  for (const c of product.colors) stockByColor[c.name] = stockFor(product, c.name, size);
  return { size, reason, stockByColor };
}

export type OrderItem = { productId: string; color: string; size: string; qty: number };

export type CheckoutChannel = {
  id: "whatsapp" | "shopee" | "tokopedia" | "tiktokshop";
  label: string;
  url: string;
};

function marketplaceUrl(envValue: string | undefined): string {
  return envValue && envValue.trim() ? envValue : "/toko-demo";
}

export function checkoutChannels(whatsappUrl: string): CheckoutChannel[] {
  return [
    { id: "whatsapp", label: "WhatsApp", url: whatsappUrl },
    { id: "shopee", label: "Shopee", url: marketplaceUrl(process.env.NEXT_PUBLIC_SHOPEE_URL) },
    {
      id: "tokopedia",
      label: "Tokopedia",
      url: marketplaceUrl(process.env.NEXT_PUBLIC_TOKOPEDIA_URL),
    },
    {
      id: "tiktokshop",
      label: "TikTok Shop",
      url: marketplaceUrl(process.env.NEXT_PUBLIC_TIKTOKSHOP_URL),
    },
  ];
}

export function buildOrderSummary(items: OrderItem[]): {
  message: string;
  channels: CheckoutChannel[];
} | null {
  const lines: string[] = [];
  let total = 0;
  for (const item of items) {
    const product = getProduct(item.productId);
    if (!product) continue;
    const color = getColor(product, item.color);
    if (!color) continue;
    const stock = color.stock[item.size] ?? 0;
    if (stock < item.qty) continue;
    const subtotal = product.price_idr * item.qty;
    total += subtotal;
    lines.push(
      `- ${product.name}, ${item.color}, ${item.size}, ${item.qty} pcs — Rp${product.price_idr.toLocaleString("id-ID")}`,
    );
  }
  if (!lines.length) return null;
  const message = [
    "Halo RUNsomeWEAR! Saya mau pesan:",
    ...lines,
    `Total: Rp${total.toLocaleString("id-ID")}`,
    "Terima kasih!",
  ].join("\n");
  const number = process.env.NEXT_PUBLIC_WA_NUMBER || "6281234567899";
  const whatsappUrl = `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  return { message, channels: checkoutChannels(whatsappUrl) };
}
