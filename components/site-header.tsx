import Link from "next/link";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/shop", label: "Semua Produk" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-taupe/30 bg-bone/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="text-lg font-extrabold tracking-tight">
          RUNsome<span className="text-olive">WEAR</span>
        </Link>
        <nav aria-label="Navigasi utama">
          <ul className="flex items-center gap-5 text-sm font-medium">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="rounded px-1 py-1 hover:text-olive focus-visible:outline-lime"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/shop"
                className="rounded bg-obsidian px-3 py-1.5 text-bone transition-colors hover:bg-olive focus-visible:outline-lime"
              >
                Belanja
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}
