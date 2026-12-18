import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Toko Demo",
  description: "Halaman toko demo untuk portofolio RUNsomeWEAR.",
};

export default function TokoDemoPage() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-extrabold tracking-tight">Toko Demo</h1>
      <p className="mt-3 text-obsidian/70">
        Ini toko demo untuk portofolio. Link marketplace belum aktif.
      </p>
      <Link
        href="/shop"
        className="mt-6 inline-block rounded-lg bg-obsidian px-6 py-3 text-sm font-bold text-bone transition-colors hover:bg-olive focus-visible:outline-lime"
      >
        Kembali ke shop
      </Link>
    </div>
  );
}
