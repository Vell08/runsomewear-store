"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import TypedText from "./typed-text";
import Reveal from "./reveal";
import { formatIDR } from "@/lib/format";

export type ChapterProduct = {
  id: string;
  name: string;
  price_idr: number;
  image: string;
  colorName: string;
};

export type ChapterData = {
  time: string;
  term: string;
  story: string;
  products: ChapterProduct[];
};

// Background shifts obsidian (dawn) -> olive across the five chapters.
const BG_STOPS = ["#1C1B19", "#25241F", "#2F2D27", "#3B382F", "#495444"];

function Dots({
  count,
  active,
  onSelect,
}: {
  count: number;
  active: number;
  onSelect?: (i: number) => void;
}) {
  return (
    <div className="flex items-center justify-center gap-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect?.(i)}
          aria-label={`Bab ${i + 1}`}
          className={`h-1.5 rounded-full transition-all duration-500 ${
            i === active ? "w-6 bg-lime" : "w-1.5 bg-bone/30 hover:bg-bone/60"
          }`}
        />
      ))}
    </div>
  );
}

export default function Chapters({ chapters }: { chapters: ChapterData[] }) {
  const [active, setActive] = useState(0);
  const [activated, setActivated] = useState<Set<number>>(new Set());
  const refs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const idx = Number((e.target as HTMLElement).dataset.idx);
            setActive(idx);
            setActivated((prev) => {
              if (prev.has(idx)) return prev;
              const next = new Set(prev);
              next.add(idx);
              return next;
            });
          }
        }
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0 },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  const scrollTo = (i: number) =>
    refs.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" });

  return (
    // NOTE: no overflow-hidden here — it breaks position:sticky for the
    // pinned image column. The bg layer is absolute inset-0 and needs no clip.
    <section className="relative">
      <div
        className="absolute inset-0 transition-[background-color] duration-700"
        style={{ backgroundColor: BG_STOPS[active] }}
        aria-hidden
      />
      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        {/* Mobile progress dots */}
        <div className="pt-8 lg:hidden">
          <Dots count={chapters.length} active={active} onSelect={scrollTo} />
        </div>

        <div className="lg:grid lg:grid-cols-2 lg:gap-12">
          {/* Sticky image column (desktop) — capped to viewport height so the
              card + dots are never cut off */}
          <div className="hidden lg:block">
            <div className="sticky top-24 flex max-h-[calc(100vh-128px)] flex-col pb-6">
              <div className="relative mx-auto aspect-[3/4] w-[min(100%,calc((100vh-192px)*0.75))] shrink-0">
                {chapters.map((ch, i) => (
                  <div
                    key={i}
                    className={`absolute inset-0 flex items-center justify-center gap-3 transition-opacity duration-700 ${
                      i === active ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                    aria-hidden={i !== active}
                  >
                    {ch.products.map((p) => (
                      <div
                        key={p.id}
                        className="relative h-full min-w-0 flex-1 overflow-hidden rounded-2xl bg-bone/10 p-5"
                      >
                        <Image
                          src={`/${p.image}`}
                          alt={p.name}
                          fill
                          sizes="(max-width: 1024px) 45vw, 22vw"
                          className="object-contain"
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <div className="mt-4 shrink-0">
                <Dots count={chapters.length} active={active} onSelect={scrollTo} />
              </div>
            </div>
          </div>

          {/* Scrolling text column */}
          <div>
            {chapters.map((ch, i) => (
              <div
                key={i}
                data-idx={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="flex min-h-[60vh] flex-col justify-center py-8 lg:min-h-[85vh] lg:py-10"
              >
                {/* Mobile image row */}
                <div className="mb-6 flex gap-3 lg:hidden">
                  {ch.products.map((p) => (
                    <div
                      key={p.id}
                      className="relative h-36 flex-1 overflow-hidden rounded-xl bg-bone/10 p-3"
                    >
                      <Image
                        src={`/${p.image}`}
                        alt={p.name}
                        fill
                        sizes="45vw"
                        className="object-contain"
                      />
                    </div>
                  ))}
                </div>

                <Reveal>
                  <p className="font-mono text-xs font-bold tracking-widest text-bone/60">
                    {ch.time}
                  </p>
                  <TypedText
                    text={ch.term}
                    start={active === i}
                    forceDone={activated.has(i) && active !== i}
                    charDelay={30}
                    className="mt-2 block font-mono text-lg text-lime sm:text-xl"
                  />
                  <p className="mt-4 max-w-md text-base leading-relaxed text-bone">
                    {ch.story}
                  </p>
                  <ul className="mt-5 space-y-1.5">
                    {ch.products.map((p) => (
                      <li key={p.id} className="text-sm">
                        <Link
                          href={`/product/${p.id}`}
                          className="group inline-flex items-baseline gap-2 font-semibold text-bone hover:text-lime focus-visible:outline-lime"
                        >
                          {p.name}
                          <span className="font-normal text-bone/60">
                            {formatIDR(p.price_idr)}
                          </span>
                          <span className="text-xs font-bold text-lime opacity-0 transition-opacity group-hover:opacity-100">
                            Lihat produk →
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
