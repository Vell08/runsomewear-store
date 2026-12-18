import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCatalog, getProduct, getProducts } from "@/lib/catalog";
import { formatIDR } from "@/lib/format";
import ProductDetail from "@/components/product-detail";
import ProductCard from "@/components/product-card";

export function generateStaticParams() {
  return getProducts().map((p) => ({ id: p.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) return { title: "Produk tidak ditemukan" };
  const color = product.colors[0];
  return {
    title: product.name,
    description: `${product.name} — ${product.category}. ${product.material}. Harga ${formatIDR(product.price_idr)}. Checkout via WhatsApp, Shopee, Tokopedia, atau TikTok Shop.`,
    openGraph: {
      title: `${product.name} | RUNsomeWEAR`,
      description: `${product.category} · ${formatIDR(product.price_idr)}`,
      images: [`/${color.image}`],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = getProduct(id);
  if (!product) notFound();

  const { size_guide } = getCatalog();
  const related = getProducts()
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: `${product.name} — ${product.category}. ${product.material}`,
    image: product.colors.map((c) => `/${c.image}`),
    brand: { "@type": "Brand", name: "RUNsomeWEAR" },
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: product.price_idr,
      availability: "https://schema.org/InStock",
      url: `/product/${product.id}`,
    },
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <nav aria-label="Breadcrumb" className="text-sm text-obsidian/75">
        <Link href="/" className="hover:underline">Beranda</Link>
        <span aria-hidden> / </span>
        <Link href="/shop" className="hover:underline">Shop</Link>
        <span aria-hidden> / </span>
        <span className="text-obsidian">{product.name}</span>
      </nav>

      <div className="mt-6">
        <ProductDetail product={product} guide={size_guide} />
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-xl font-extrabold tracking-tight">Sering dibeli bersama</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
