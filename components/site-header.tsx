import Link from "next/link";
import MobileNav from "@/components/mobile-nav";

const NAV = [
  { href: "/", label: "Beranda" },
  { href: "/shop", label: "Semua Produk" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-taupe/20 bg-obsidian">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight text-bone">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/emblem-mark-lime.svg" alt="" className="h-7 w-auto" />
          <span>
            RUNsome<span className="text-lime">WEAR</span>
          </span>
        </Link>
        <nav aria-label="Navigasi utama">
          <ul className="flex items-center gap-5 text-sm font-medium">
            {NAV.map((item) => (
              <li key={item.href} className="hidden sm:list-item">
                <Link
                  href={item.href}
                  className="rounded px-1 py-1 text-bone/80 transition-colors hover:text-lime focus-visible:outline-lime"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="sm:hidden">
              <MobileNav />
            </li>
            <li>
              <Link
                href="/shop"
                className="rounded bg-lime px-3 py-1.5 font-bold text-obsidian transition-colors hover:bg-bone focus-visible:outline-lime"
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
