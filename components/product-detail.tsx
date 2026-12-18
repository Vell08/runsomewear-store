"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Product, SizeGuide } from "@/lib/catalog";
import { formatIDR } from "@/lib/format";
import { buildOrderSummary, checkoutChannels } from "@/lib/sizes";
import { ProductCheckoutButtons } from "@/components/checkout-buttons";

export default function ProductDetail({
  product,
  guide,
}: {
  product: Product;
  guide: SizeGuide;
}) {
  const [colorName, setColorName] = useState(product.colors[0].name);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [guideOpen, setGuideOpen] = useState(false);

  const color = product.colors.find((c) => c.name === colorName) ?? product.colors[0];
  const stock = (s: string) => color.stock[s] ?? 0;
  const selectedStock = size ? stock(size) : null;
  const canOrder = size !== null && selectedStock !== null && selectedStock >= qty;
  const order = canOrder
    ? buildOrderSummary([{ productId: product.id, color: color.name, size, qty }])
    : null;
  const channels = order?.channels ?? checkoutChannels("");
  const disabledHint = !size
    ? "Pilih ukuran dulu"
    : selectedStock === 0
      ? "Ukuran ini habis untuk warna ini."
      : "Stok tidak cukup untuk jumlah ini.";

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-taupe/20">
        <Image
          key={color.image}
          src={`/${color.image}`}
          alt={`${product.name} warna ${color.name}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className="object-contain p-6"
        />
      </div>

      <div>
        <p className="text-sm font-bold uppercase tracking-widest text-olive">
          {product.category}
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
          {product.name}
        </h1>
        <p className="mt-2 text-2xl font-extrabold">{formatIDR(product.price_idr)}</p>
        <p className="mt-4 text-sm leading-relaxed text-obsidian/70">{product.material}</p>

        {/* Color switcher */}
        <div className="mt-6">
          <span className="text-sm font-bold">Warna: <span className="capitalize">{color.name}</span></span>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Pilih warna">
            {product.colors.map((c) => {
              const active = c.name === color.name;
              const anyStock = Object.values(c.stock).some((v) => v > 0);
              return (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => {
                    setColorName(c.name);
                    setSize(null);
                  }}
                  aria-pressed={active}
                  className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold capitalize transition-colors ${
                    active
                      ? "border-obsidian bg-obsidian text-bone"
                      : "border-taupe/50 hover:border-obsidian"
                  }`}
                >
                  <span
                    className="inline-block h-4 w-4 rounded-full border border-obsidian/20"
                    style={{ backgroundColor: c.hex }}
                    aria-hidden
                  />
                  {c.name}
                  {!anyStock && <span className="text-xs opacity-70">(habis)</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Size selector */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">Pilih ukuran</span>
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="text-sm font-semibold text-olive underline underline-offset-2 hover:text-obsidian"
            >
              Panduan ukuran
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Pilih ukuran">
            {product.sizes.map((s) => {
              const sStock = stock(s);
              const disabled = sStock === 0;
              const active = size === s;
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  aria-pressed={active}
                  onClick={() => setSize(s)}
                  className={`min-w-12 rounded-lg border px-3 py-2 text-sm font-bold transition-colors ${
                    disabled
                      ? "cursor-not-allowed border-taupe/30 bg-taupe/10 text-obsidian/40"
                      : active
                        ? "border-obsidian bg-obsidian text-lime"
                        : "border-taupe/50 hover:border-obsidian"
                  }`}
                >
                  <span className={disabled ? "line-through" : ""}>{s}</span>
                  {disabled && (
                    <span className="ml-1 block text-[10px] font-medium not-italic">
                      Habis
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {size && selectedStock !== null && (
            <p className="mt-2 text-xs text-obsidian/75" aria-live="polite">
              {selectedStock > 0
                ? `Stok warna ${color.name}: ${selectedStock}`
                : "Ukuran ini habis untuk warna ini."}
            </p>
          )}
        </div>

        {/* Quantity */}
        <div className="mt-5 flex items-center gap-3">
          <label htmlFor="qty" className="text-sm font-bold">
            Jumlah
          </label>
          <select
            id="qty"
            value={qty}
            onChange={(e) => setQty(Number(e.target.value))}
            className="rounded-lg border border-taupe/50 bg-bone px-3 py-2 text-sm focus-visible:outline-lime"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>

        {/* Actions */}
        <div className="mt-6">
          <ProductCheckoutButtons
            channels={channels}
            disabled={!canOrder}
            primaryLabel={`Pesan via WhatsApp — ${formatIDR(product.price_idr * qty)}`}
            hint={disabledHint}
          />
          <button
            type="button"
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent("rws:ask", {
                  detail: {
                    productId: product.id,
                    prompt: `Bantu aku pilih ukuran ${product.name} ya.`,
                  },
                }),
              )
            }
            className="mt-3 w-full rounded-lg border-2 border-obsidian px-6 py-3.5 text-sm font-bold transition-colors hover:bg-obsidian hover:text-bone focus-visible:outline-lime"
          >
            Tanya asisten
          </button>
        </div>

        <p className="mt-4 text-xs text-obsidian/75">Perawatan: {product.care}</p>
      </div>

      {guideOpen && <SizeGuide product={product} guide={guide} onClose={() => setGuideOpen(false)} />}
    </div>
  );
}

function SizeGuide({
  product,
  guide,
  onClose,
}: {
  product: Product;
  guide: SizeGuide;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    ref.current?.querySelector<HTMLElement>("button")?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const chart = guide.charts[product.id];
  const sizes = product.sizes;
  const METRIC_LABELS: Record<string, string> = {
    chest_cm: "Lingkar dada (cm)",
    length_cm: "Panjang badan (cm)",
    waist_cm: "Lingkar pinggang (cm)",
    inseam_cm: "Panjang inseam (cm)",
    eu_shoe: "Ukuran sepatu (EU)",
  };
  const FIT_LABELS: Record<string, string> = {
    relaxed: "longgar",
    regular: "reguler",
    fitted: "pas",
  };
  const metricLabel = (k: string) =>
    METRIC_LABELS[k] ?? k.replace(/_cm$/, " (cm)").replace(/_/g, " ");
  // Metric columns = chart keys whose value is a per-size map; scalars render as notes.
  const metricCols = chart
    ? Object.entries(chart).filter(
        ([k, v]) => k !== "fit" && v !== null && typeof v === "object",
      )
    : [];
  const notes = chart
    ? Object.entries(chart).filter(
        ([k, v]) => k !== "fit" && (v === null || typeof v !== "object"),
      )
    : [];
  const fitNote =
    chart && typeof chart.fit === "string"
      ? `Potongan: ${FIT_LABELS[chart.fit] ?? chart.fit}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-obsidian/60 sm:items-center sm:p-6"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label="Panduan ukuran"
        className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-bone p-6 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <h2 className="text-xl font-extrabold tracking-tight">Panduan Ukuran</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panduan ukuran"
            className="rounded-lg border border-taupe/50 px-2.5 py-1 text-sm font-bold hover:bg-obsidian hover:text-bone"
          >
            ✕
          </button>
        </div>

        <h3 className="mt-5 text-sm font-bold uppercase tracking-wider text-olive">
          Rentang badan
        </h3>
        {guide.note && (
          <p className="mt-2 text-xs text-obsidian/75">{guide.note}</p>
        )}
        <table className="mt-2 w-full text-sm">
          <thead>
            <tr className="border-b border-taupe/40 text-left text-xs text-obsidian/75">
              <th className="py-1.5 pr-2">Size</th>
              <th className="py-1.5 pr-2">Tinggi (cm)</th>
              <th className="py-1.5">Berat (kg)</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(guide.body_ranges).map(([size, r]) => (
              <tr key={size} className="border-b border-taupe/20">
                <td className="py-1.5 pr-2 font-bold">{size}</td>
                <td className="py-1.5 pr-2">{r.height_cm.join("–")}</td>
                <td className="py-1.5">{r.weight_kg.join("–")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs text-obsidian/75">{guide.fit_rule}</p>

        {metricCols.length > 0 && (
          <>
            <h3 className="mt-5 text-sm font-bold uppercase tracking-wider text-olive">
              Tabel ukuran garment
            </h3>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-taupe/40 text-left text-xs text-obsidian/75">
                    <th className="py-1.5 pr-3">Size</th>
                    {metricCols.map(([k]) => (
                      <th key={k} className="py-1.5 pr-3">
                        {metricLabel(k)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sizes.map((s) => (
                    <tr key={s} className="border-b border-taupe/20">
                      <td className="py-1.5 pr-3 font-bold">{s}</td>
                      {metricCols.map(([k, v]) => {
                        const map = v as Record<string, unknown>;
                        const cell = map[s] ?? map[Object.keys(map)[0]];
                        return (
                          <td key={k} className="py-1.5 pr-3">
                            {typeof cell === "object" && cell !== null
                              ? JSON.stringify(cell)
                              : String(cell ?? "—")}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        {fitNote && <p className="mt-2 text-xs text-obsidian/75">{fitNote}</p>}
        {notes.map(([k, v]) => (
          <p key={k} className="mt-1 text-xs text-obsidian/75">
            {metricLabel(k)}: {String(v)}
          </p>
        ))}
        {!chart && (
          <p className="mt-4 text-sm text-obsidian/75">
            Produk ini tidak punya tabel garment khusus — lihat rentang badan di atas.
          </p>
        )}
      </div>
    </div>
  );
}
