import Image from "next/image";
import Link from "next/link";
import { getCatalog, getCategories } from "@/lib/catalog";
import { formatIDR } from "@/lib/format";
import ProductCard from "@/components/product-card";

export default function HomePage() {
  const { products } = getCatalog();
  const categories = getCategories();
  const featured = products.find((p) => p.id === "rootkit-hoodie") ?? products[0];
  const featuredColor = featured.colors[0];
  const runPicks = products.filter((p) =>
    ["payload-tee", "decrypt-shorts", "ping-socks", "cache-bag"].includes(p.id),
  );

  return (
    <div>
      {/* Hero */}
      <section className="bg-obsidian text-bone">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-taupe">
              Streetwear · Lari
            </p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
              Lock the <span className="text-lime">Pace.</span>
              <br />
              Own the <span className="text-lime">Space.</span>
              <br />
              Set the <span className="text-lime">Race.</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-bone/80">
              RUNsomeWEAR merancang pakaian untuk orang yang lari konsisten — ringan untuk
              training, cukup bold untuk harimu di luar lintasan.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="rounded-lg bg-lime px-6 py-3 text-sm font-bold text-obsidian transition-colors hover:bg-bone focus-visible:outline-lime"
              >
                Lihat koleksi
              </Link>
              <Link
                href={`/product/${featured.id}`}
                className="rounded-lg border-2 border-bone px-6 py-3 text-sm font-bold text-bone transition-colors hover:bg-bone hover:text-obsidian focus-visible:outline-lime"
              >
                Featured: {featured.name}
              </Link>
            </div>
          </div>
          <Link
            href={`/product/${featured.id}`}
            className="group relative block aspect-[3/4] max-h-[480px] w-full overflow-hidden rounded-2xl bg-bone p-6"
          >
            <Image
              src={`/${featuredColor.image}`}
              alt={`${featured.name} warna ${featuredColor.name}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-contain transition-transform duration-500 group-hover:scale-105"
            />
            <span className="absolute bottom-4 left-4 rounded-full bg-lime px-3 py-1 text-xs font-bold text-obsidian">
              {featured.name} · {formatIDR(featured.price_idr)}
            </span>
          </Link>
        </div>
      </section>

      {/* Category strip */}
      <section className="border-y border-taupe/30 bg-olive/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-4 sm:px-6">
          <span className="mr-2 text-xs font-bold uppercase tracking-widest text-obsidian/75">
            Kategori
          </span>
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/shop?category=${encodeURIComponent(cat)}`}
              className="rounded-full border border-taupe/50 px-4 py-1.5 text-sm font-semibold transition-colors hover:border-obsidian hover:bg-obsidian hover:text-bone focus-visible:outline-lime"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* Best for your next run */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="flex items-end justify-between">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Terbaik untuk lari berikutnya
          </h2>
          <Link href="/shop" className="text-sm font-bold text-olive hover:underline">
            Lihat semua →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {runPicks.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      {/* Brand story */}
      <section className="bg-olive text-bone">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Dibuat untuk lari, dipakai di mana pun.
            </h2>
            <p className="mt-4 text-bone">
              RUNsomeWEAR adalah brand UMKM yang percaya performance gear tidak harus
              terlihat teknis. Setiap piece didesain untuk training harian — dari jalan
              pagi di kota sampai long run di weekend.
            </p>
            <p className="mt-3 text-bone">
              Nama-nama produk kami mengambil inspirasi dari dunia keamanan siber:
              Payload, Decrypt, Firewall, Rootkit — karena data dan mileage sama-sama
              perlu dilindungi.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {products.slice(0, 3).map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.id}`}
                className="relative aspect-[3/4] overflow-hidden rounded-xl bg-bone/10 p-3"
              >
                <Image
                  src={`/${p.colors[0].image}`}
                  alt={p.name}
                  fill
                  sizes="(max-width: 1024px) 30vw, 15vw"
                  className="object-contain"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
        <h2 className="text-3xl font-extrabold tracking-tight">Siap untuk run berikutnya?</h2>
        <p className="mx-auto mt-3 max-w-md text-obsidian/70">
          Pesan langsung lewat WhatsApp — asisten kami siap bantu pilih ukuran dan rangkai
          pesananmu.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-block rounded-lg bg-obsidian px-8 py-3.5 text-sm font-bold text-bone transition-colors hover:bg-olive focus-visible:outline-lime"
        >
          Mulai belanja
        </Link>
      </section>
    </div>
  );
}
