import { getProduct, searchProducts, stockFor } from "./catalog";
import type { Product } from "./catalog";
import { recommendSize, buildWhatsAppOrder } from "./sizes";
import type { OrderItem } from "./sizes";
import { formatIDR } from "./format";

export function summarizeProduct(p: Product) {
  return {
    id: p.id,
    name: p.name,
    category: p.category,
    price: formatIDR(p.price_idr),
    price_idr: p.price_idr,
    material: p.material,
    care: p.care,
    sizes: p.sizes,
    colors: p.colors.map((c) => ({
      name: c.name,
      stock: c.stock,
    })),
  };
}

export function toolSearchProducts(opts: {
  category?: string;
  color?: string;
  maxPrice?: number;
  activity?: string;
}) {
  return searchProducts(opts).map(summarizeProduct);
}

export function toolGetProduct(id: string) {
  const p = getProduct(id);
  return p ? summarizeProduct(p) : null;
}

export function toolRecommendSize(input: {
  productId: string;
  heightCm: number;
  weightKg: number;
  fit: string;
}) {
  const fit =
    /longgar|relaxed|loose|kendor/.test(input.fit)
      ? "relaxed"
      : /pas|ketat|fitted|slim/.test(input.fit)
        ? "fitted"
        : "regular";
  const result = recommendSize({
    productId: input.productId,
    heightCm: input.heightCm,
    weightKg: input.weightKg,
    fit: fit as "fitted" | "regular" | "relaxed",
  });
  return result;
}

export function toolBuildWhatsAppOrder(items: OrderItem[]) {
  return buildWhatsAppOrder(items);
}

export function toolStock(productId: string, color: string, size: string): number {
  const p = getProduct(productId);
  if (!p) return 0;
  return stockFor(p, color, size);
}
