export default function SiteFooter() {
  return (
    <footer className="border-t border-taupe/30 bg-obsidian text-bone">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <p className="flex items-center gap-2.5 text-lg font-extrabold tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/emblem-mark-lime.svg" alt="" className="h-7 w-auto" />
          <span>
            RUNsome<span className="text-lime">WEAR</span>
          </span>
        </p>
        <p className="mt-2 max-w-md text-sm text-bone/70">
          Streetwear untuk yang lari — kaos, celana, jaket, dan aksesori dengan performa
          yang serius, gaya yang santai.
        </p>
        <p className="mt-6 text-xs text-bone/50">
          Toko demo untuk portofolio. Brand, harga, dan stok fiktif.
        </p>
      </div>
    </footer>
  );
}
