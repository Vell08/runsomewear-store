"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Scripted mini-chat that plays once when scrolled into view.
 * `reply` is generated server-side from the real recommendSize() tool.
 */
export default function AssistantShowcase({
  userText,
  reply,
}: {
  userText: string;
  reply: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0); // 0 idle,1 user,2 typing,3 reply

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setStep(1);
        const t1 = setTimeout(() => setStep(2), 900);
        const t2 = setTimeout(() => setStep(3), 2400);
        return () => {
          clearTimeout(t1);
          clearTimeout(t2);
        };
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="mx-auto w-full max-w-md rounded-2xl border border-obsidian/15 bg-bone p-4 shadow-xl"
    >
      <div className="min-h-[220px] space-y-3">
        {step >= 1 && (
          <div className="flex justify-end">
            <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-obsidian px-3.5 py-2.5 text-sm text-bone">
              {userText}
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-taupe/15 px-3.5 py-2.5 text-sm text-obsidian/60">
              <span className="inline-flex gap-1" aria-label="Mengetik">
                <span className="term-cursor">●</span>
                <span className="term-cursor" style={{ animationDelay: ".2s" }}>●</span>
                <span className="term-cursor" style={{ animationDelay: ".4s" }}>●</span>
              </span>
            </div>
          </div>
        )}
        {step >= 3 && (
          <div className="flex justify-start">
            <div className="max-w-[85%] whitespace-pre-line rounded-2xl rounded-bl-sm bg-taupe/15 px-3.5 py-2.5 text-sm leading-relaxed text-obsidian">
              {reply}
            </div>
          </div>
        )}
        {step === 0 && (
          <p className="py-16 text-center text-sm text-obsidian/50">
            Gulir ke sini untuk melihat demo asisten…
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() =>
          window.dispatchEvent(
            new CustomEvent("rws:ask", {
              detail: {
                productId: "rootkit-hoodie",
                prompt: userText,
              },
            }),
          )
        }
        className="mt-3 w-full rounded-lg bg-lime px-4 py-2.5 text-sm font-bold text-obsidian transition-colors hover:bg-bone focus-visible:outline-lime"
      >
        Coba asisten
      </button>
    </div>
  );
}
