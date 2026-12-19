import Image from "next/image";
import Link from "next/link";
import { getCatalog, getCategories, getProduct } from "@/lib/catalog";
import { formatIDR } from "@/lib/format";
import { recommendSize, checkoutChannels } from "@/lib/sizes";
import { waUrl } from "@/lib/whatsapp";
import ProductCard from "@/components/product-card";
import AskAssistantButton from "@/components/ask-assistant-button";
import Chapters, { type ChapterData } from "@/components/chapters";
import AssistantShowcase from "@/components/assistant-showcase";
import TypedText from "@/components/typed-text";
import TypedOnView from "@/components/typed-on-view";
import Reveal from "@/components/reveal";
import { ProductCheckoutButtons } from "@/components/checkout-buttons";

const CHAPTER_DEFS: {
  time: string;
  term: string;
  story: string;
  productIds: string[];
}[] = [
  {
    time: "05.30",
    term: "> init perlengkapan",
    story: "Kaus kaki bersol bantalan, topi berventilasi. Siap keluar pintu.",
    productIds: ["ping-socks", "patch-cap"],
  },
  {
    time: "Km 1",
    term: "> payload dikirim",
    story: "Kaus mesh yang cepat kering, celana dengan inner liner. Ringan dari langkah pertama.",
    productIds: ["payload-tee", "decrypt-shorts"],
  },
  {
    time: "Km 5",
    term: "> firewall aktif",
    story: "Angin dan gerimis datang. Jaket ripstop berlapis water-repellent, bisa dilipat ke sakunya sendiri.",
    productIds: ["firewall-jacket"],
  },
  {
    time: "Pendinginan",
    term: "> rootkit terpasang: kebiasaan baru",
    story: "Napas mulai teratur. Hoodie cotton fleece 380 gsm untuk pendinginan.",
    productIds: ["rootkit-hoodie"],
  },
  {
    time: "Pulang",
    term: "> cache disimpan",
    story: "Sepatu basah masuk tas. Panel mesh berventilasi, muat sampai EU 46.",
    productIds: ["cache-bag"],
  },
];

const OPENING_TEXT = [
  "05.29 — alarm bunyi.",
  "> sistem mendeteksi: malas",
  "> memulai pemulihan...",
].join("\n");

export default function HomePage() {
  const { products } = getCatalog();
  const categories = getCategories();
  const featured = getProduct("rootkit-hoodie") ?? products[0];
  const featuredColor = featured.colors[0];

  const chapters: ChapterData[] = CHAPTER_DEFS.map((c) => ({
    time: c.time,
    term: c.term,
    story: c.story,
    products: c.productIds
      .map((id) => getProduct(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        id: p.id,
        name: p.name,
        price_idr: p.price_idr,
        image: p.colors[0].image,
        colorName: p.colors[0].name,
      })),
  }));

  // Real recommendation powers the showcase reply (must match recommendSize).
  const showcaseProduct = getProduct("rootkit-hoodie")!;
  const rec = recommendSize({
    productId: "rootkit-hoodie",
    heightCm: 170,
    weightKg: 68,
    fit: "relaxed",
  })!;
  const stockNote = showcaseProduct.colors
    .map((c) => `${c.name}: ${rec.stockByColor[c.name] ?? 0}`)
    .join(", ");
  const showcaseUser =
    "Tinggi 170, berat 68 kg, suka longgar, Rootkit Hoodie ukuran apa?";
  const showcaseReply = `${rec.reason}\n\nRekomendasi: ${showcaseProduct.name} size ${rec.size}. Stok per warna — ${stockNote}. Mau aku buatkan ringkasan pesanannya? Nanti bisa checkout lewat WhatsApp, Shopee, Tokopedia, atau TikTok Shop.`;

  const closingChannels = checkoutChannels(
    waUrl("Halo RUNsomeWEAR! Saya mau tanya tentang produk."),
  );

  return (
    <div>
      {/* 1. Hero */}
      <section className="relative bg-obsidian text-bone">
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
              Untuk kamu yang lari rutin: ringan saat training, tetap stylish di jalan.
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
            <TypedText
              text="> booting RUNsomeWEAR_"
              start
              className="mt-6 block font-mono text-sm text-taupe"
            />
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
        <div className="flex justify-center pb-6" aria-hidden>
          <span className="scroll-cue text-2xl text-taupe">↓</span>
        </div>
      </section>

      {/* 2. Opening — one left-aligned terminal block, centered */}
      <section className="flex min-h-[60vh] items-center justify-center bg-obsidian px-4">
        <div className="w-full max-w-xl rounded-xl border border-taupe/20 bg-obsidian/60 p-6 text-left font-mono text-base text-bone sm:text-lg">
          <TypedOnView
            text={OPENING_TEXT}
            charDelay={40}
            className="block"
          />
        </div>
      </section>

      {/* 3. Five chapters */}
      <Chapters chapters={chapters} />

      {/* 4. AI assistant showcase */}
      <section className="bg-bone px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Bingung ukuran? Tanya asisten.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-obsidian/70">
              Asisten kami hitung ukuranmu dari tinggi, berat, dan preferensi fit —
              langsung dari data katalog.
            </p>
          </Reveal>
          <Reveal className="mt-8" delay={150}>
            <AssistantShowcase userText={showcaseUser} reply={showcaseReply} />
          </Reveal>
        </div>
      </section>

      {/* 5. Brand story + marquee */}
      <section className="bg-olive text-bone">
        <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
          <Reveal>
            <h2 className="max-w-2xl text-2xl font-extrabold tracking-tight sm:text-3xl">
              Kami meretas rasa malasmu.
            </h2>
            <p className="mt-4 max-w-2xl text-bone">
              Setiap produk dinamai dari dunia keamanan siber. Kami jaga mileage-mu
              seperti data.
            </p>
          </Reveal>
        </div>
        <div className="marquee mt-8 overflow-hidden pb-16">
          <div className="marquee-track flex w-max">
            {[0, 1].map((copy) => (
              <div
                key={copy}
                aria-hidden={copy === 1 || undefined}
                className="flex gap-3 pr-3"
              >
                {products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.id}`}
                    tabIndex={copy === 1 ? -1 : undefined}
                    className="group relative block aspect-[3/4] w-36 shrink-0 overflow-hidden rounded-xl bg-bone/10 p-3 sm:w-44"
                  >
                    <Image
                      src={`/${p.colors[0].image}`}
                      alt={copy === 0 ? p.name : ""}
                      fill
                      sizes="(max-width: 640px) 144px, 176px"
                      className="object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Categories + all products */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <Reveal>
          <div className="flex flex-wrap items-center gap-2">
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
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 80}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
        <Reveal className="mt-8 text-center">
          <Link
            href="/shop"
            className="text-sm font-bold text-olive hover:underline"
          >
            Lihat semua produk →
          </Link>
        </Reveal>
      </section>

      {/* 7. Closing */}
      <section className="bg-obsidian px-4 py-16 text-center text-bone sm:px-6">
        <TypedOnView
          text="> akses diberikan"
          className="font-mono text-sm text-lime"
        />
        <Reveal delay={200}>
          <h2 className="mt-4 text-3xl font-extrabold tracking-tight">
            Siap untuk run berikutnya?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm text-bone/70">
            Tanya asisten kami soal ukuran dan produk, lalu checkout di tempat
            favoritmu: WhatsApp, Shopee, Tokopedia, atau TikTok Shop.
          </p>
          <div className="mx-auto mt-6 max-w-md">
            <ProductCheckoutButtons
              channels={closingChannels}
              disabled={false}
              primaryLabel="Pesan via WhatsApp"
              onDark
            />
          </div>
          <div className="mt-4 flex justify-center">
            <AskAssistantButton onDark />
          </div>
        </Reveal>
      </section>
    </div>
  );
}
