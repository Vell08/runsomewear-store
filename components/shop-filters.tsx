"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { getCategories, getCatalog } from "@/lib/catalog";

const COLORS = ["obsidian", "bone", "olive", "taupe"];
const SORTS = [
  { value: "featured", label: "Unggulan" },
  { value: "price-asc", label: "Harga: rendah → tinggi" },
  { value: "price-desc", label: "Harga: tinggi → rendah" },
];

export default function ShopFilters() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const categories = getCategories();
  const { brand } = getCatalog();

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`${pathname}?${next.toString()}`);
  };

  const current = (k: string) => params.get(k) ?? "";

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-taupe/30 bg-taupe/10 p-4">
      <div>
        <label htmlFor="f-category" className="text-xs font-bold uppercase tracking-wider text-obsidian/75">
          Kategori
        </label>
        <select
          id="f-category"
          value={current("category")}
          onChange={(e) => update("category", e.target.value)}
          className="mt-1 w-full rounded-lg border border-taupe/50 bg-bone px-3 py-2 text-sm focus-visible:outline-lime"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <fieldset>
        <legend className="text-xs font-bold uppercase tracking-wider text-obsidian/75">
          Warna
        </legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => update("color", "")}
            aria-pressed={!current("color")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${
              !current("color")
                ? "border-obsidian bg-obsidian text-bone"
                : "border-taupe/50 hover:border-obsidian"
            }`}
          >
            Semua
          </button>
          {COLORS.map((c) => {
            const hex = brand.palette[c] ?? "#A09D91";
            const active = current("color") === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => update("color", active ? "" : c)}
                aria-pressed={active}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold capitalize ${
                  active ? "border-obsidian bg-obsidian text-bone" : "border-taupe/50 hover:border-obsidian"
                }`}
              >
                <span
                  className="inline-block h-3 w-3 rounded-full border border-obsidian/20"
                  style={{ backgroundColor: hex }}
                  aria-hidden
                />
                {c}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="f-sort" className="text-xs font-bold uppercase tracking-wider text-obsidian/75">
          Urutkan
        </label>
        <select
          id="f-sort"
          value={current("sort") || "featured"}
          onChange={(e) => update("sort", e.target.value === "featured" ? "" : e.target.value)}
          className="mt-1 w-full rounded-lg border border-taupe/50 bg-bone px-3 py-2 text-sm focus-visible:outline-lime"
        >
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
