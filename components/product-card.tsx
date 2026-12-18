import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/catalog";
import { formatIDR } from "@/lib/format";

export default function ProductCard({ product }: { product: Product }) {
  const img = product.colors[0];
  return (
    <Link
      href={`/product/${product.id}`}
      className="group block rounded-xl bg-taupe/15 p-3 transition-transform hover:-translate-y-0.5 focus-visible:outline-lime"
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-taupe/25">
        <Image
          src={`/${img.image}`}
          alt={`${product.name} warna ${img.name}`}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-contain p-2 transition-transform duration-300 group-hover:scale-105"
        />
      </div>
      <div className="mt-3 flex items-start justify-between gap-2 px-1">
        <div>
          <h3 className="text-sm font-bold leading-tight">{product.name}</h3>
          <p className="text-xs text-obsidian/75">{product.category}</p>
        </div>
        <p className="shrink-0 text-sm font-bold">{formatIDR(product.price_idr)}</p>
      </div>
    </Link>
  );
}
