import { Suspense } from "react";
import type { Metadata } from "next";
import { getProducts } from "@/lib/catalog";
import ProductCard from "@/components/product-card";
import ShopFilters from "@/components/shop-filters";

export const metadata: Metadata = {
  title: "Semua Produk",
  description: "Jelajahi seluruh koleksi RUNsomewear: kaos lari, celana pendek, windbreaker, hoodie, dan aksesori.",
};

type SP = Promise<{ category?: string; color?: string; sort?: string }>;

export default async function ShopPage({ searchParams }: { searchParams: SP }) {
  const { category, color, sort } = await searchParams;
  let products = getProducts();

  if (category) products = products.filter((p) => p.category === category);
  if (color)
    products = products.filter((p) =>
      p.colors.some((c) => c.name.toLowerCase() === color.toLowerCase()),
    );

  if (sort === "price-asc") products = [...products].sort((a, b) => a.price_idr - b.price_idr);
  if (sort === "price-desc") products = [...products].sort((a, b) => b.price_idr - a.price_idr);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Semua Produk</h1>
      <p className="mt-2 text-sm text-obsidian/75">
        {products.length} produk{category ? ` · ${category}` : ""}
        {color ? ` · warna ${color}` : ""}
      </p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[240px_1fr]">
        <Suspense>
          <ShopFilters />
        </Suspense>
        {products.length ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-taupe/50 p-10 text-center text-obsidian/75">
            Tidak ada produk yang cocok dengan filter. Coba reset filter ya.
          </div>
        )}
      </div>
    </div>
  );
}
