import catalog from "../data/catalog.json" with { type: "json" };

export type ProductColor = {
  name: string;
  hex: string;
  image: string;
  stock: Record<string, number>;
};

export type Product = {
  id: string;
  name: string;
  category: string;
  price_idr: number;
  material: string;
  care: string;
  sizes: string[];
  colors: ProductColor[];
};

export type SizeGuide = {
  note?: string;
  body_ranges: Record<
    string,
    { height_cm: [number, number]; weight_kg: [number, number] }
  >;
  fit_rule: string;
  // keyed by product id; per-metric objects map size -> measurement
  charts: Record<string, Record<string, unknown>>;
};

export type Catalog = {
  brand: {
    name: string;
    note: string;
    palette: Record<string, string>;
  };
  products: Product[];
  size_guide: SizeGuide;
};

const data = catalog as unknown as Catalog;

export function getCatalog(): Catalog {
  return data;
}

export function getProducts(): Product[] {
  return data.products;
}

export function getProduct(id: string): Product | undefined {
  return data.products.find((p) => p.id === id);
}

export function getCategories(): string[] {
  return [...new Set(data.products.map((p) => p.category))];
}

export function getProductColors(product: Product): ProductColor[] {
  return product.colors;
}

export function getColor(product: Product, colorName: string): ProductColor | undefined {
  return product.colors.find((c) => c.name.toLowerCase() === colorName.toLowerCase());
}

export function stockFor(product: Product, colorName: string, size: string): number {
  const color = getColor(product, colorName);
  if (!color) return 0;
  return color.stock[size] ?? 0;
}

export function totalStock(product: Product, colorName?: string): number {
  const colors = colorName ? [getColor(product, colorName)].filter(Boolean) : product.colors;
  return colors.reduce(
    (sum, c) => sum + Object.values(c!.stock).reduce((a, b) => a + b, 0),
    0,
  ) as number;
}

export function searchProducts(opts: {
  category?: string;
  color?: string;
  maxPrice?: number;
  activity?: string;
}): Product[] {
  return data.products.filter((p) => {
    if (opts.category && p.category !== opts.category) return false;
    if (opts.maxPrice !== undefined && p.price_idr > opts.maxPrice) return false;
    if (opts.color && !p.colors.some((c) => c.name.toLowerCase() === opts.color!.toLowerCase()))
      return false;
    if (opts.activity) {
      const a = opts.activity.toLowerCase();
      const hay = `${p.category} ${p.name} ${p.material}`.toLowerCase();
      const keywords: string[] = [];
      if (/race|kompetisi|perlombaan/.test(a)) keywords.push("lari", "kompresi", "ringan");
      if (/easy| santai|jogging|pemanasan/.test(a)) keywords.push("lari", "kaos", "pendek");
      if (/gym|olahraga|fitness|angkat/.test(a)) keywords.push("hoodie", "tee", " fleece");
      if (/harian|daily|sehari|kuliah|kerja|jalan/.test(a))
        keywords.push("kaos", "hoodie", "topi", "tas");
      if (keywords.length && !keywords.some((k) => hay.includes(k))) return false;
    }
    return true;
  });
}
