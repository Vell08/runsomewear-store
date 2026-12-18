"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Channel = { id: string; label: string; url: string };
type OrderPayload = { message: string; channels: Channel[] };
type Msg = {
  role: "user" | "assistant";
  text: string;
  order?: OrderPayload | null;
};

const WELCOME: Msg = {
  role: "assistant",
  text: "Halo! Aku asisten belanja RUNsomeWEAR. Aku bisa bantu cari ukuran, rekomendasi produk, cek stok & harga, atau merangkai pesananmu.",
};

function ChannelButtons({ order }: { order: OrderPayload }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2">
      {order.channels.map((c) => {
        const external = c.url.startsWith("http");
        return (
          <a
            key={c.id}
            href={c.url}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            className="rounded-lg border border-obsidian bg-bone px-3 py-2 text-center text-xs font-bold text-obsidian transition-colors hover:bg-obsidian hover:text-bone focus-visible:outline-lime"
          >
            {c.label}
          </a>
        );
      })}
    </div>
  );
}

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [productId, setProductId] = useState<string | undefined>();
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const send = useCallback(
    async (text: string, ctxProductId?: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;
      const userMsg: Msg = { role: "user", text: trimmed };
      const history = [...messages, userMsg].map((m) => ({ role: m.role, content: m.text }));
      setMessages((m) => [...m, userMsg]);
      setInput("");
      setLoading(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: history.slice(-20),
            productId: ctxProductId ?? productId,
          }),
        });
        const data = await res.json();
        const reply = data.reply ?? "Maaf, ada gangguan. Coba lagi ya.";
        const order = (data.order as OrderPayload | null) ?? null;
        setMessages((m) => [...m, { role: "assistant", text: reply, order }]);
      } catch {
        setMessages((m) => [
          ...m,
          { role: "assistant", text: "Maaf, koneksi ke asisten terputus. Coba lagi ya." },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages, productId],
  );

  useEffect(() => {
    const onAsk = (e: Event) => {
      const detail =
        (e as CustomEvent<{ productId?: string; prompt?: string }>).detail ?? {};
      setProductId(detail.productId);
      setOpen(true);
      if (detail.prompt) send(detail.prompt, detail.productId);
    };
    window.addEventListener("rws:ask", onAsk);
    return () => window.removeEventListener("rws:ask", onAsk);
  }, [send]);

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Tutup asisten belanja" : "Buka asisten belanja"}
        aria-expanded={open}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-obsidian text-2xl text-lime shadow-lg transition-transform hover:scale-105 focus-visible:outline-lime"
      >
        {open ? (
          "✕"
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Asisten belanja RUNsomeWEAR"
          className="fixed bottom-24 right-4 z-50 flex h-[480px] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-taupe/40 bg-olive/10 shadow-2xl sm:right-5"
        >
          <div className="bg-obsidian px-4 py-3 text-bone">
            <p className="text-sm font-bold">Asisten RUNsomeWEAR</p>
            <p className="text-xs text-bone/60">Online — bantu pilih produk & ukuran</p>
          </div>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-3">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    m.role === "user"
                      ? "rounded-br-sm bg-obsidian text-bone"
                      : "rounded-bl-sm bg-bone text-obsidian shadow-sm"
                  }`}
                >
                  {m.text}
                  {m.order && <ChannelButtons order={m.order} />}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm bg-bone px-3.5 py-2.5 text-sm text-obsidian/75 shadow-sm">
                  Mengetik…
                </div>
              </div>
            )}
          </div>

          <form
            className="flex gap-2 border-t border-taupe/30 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tanya produk, ukuran, stok…"
              maxLength={500}
              aria-label="Pesan untuk asisten"
              className="min-w-0 flex-1 rounded-lg border border-taupe/50 bg-bone px-3 py-2 text-sm focus-visible:outline-lime"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="rounded-lg bg-obsidian px-4 py-2 text-sm font-bold text-lime disabled:opacity-40 focus-visible:outline-lime"
            >
              Kirim
            </button>
          </form>
        </div>
      )}
    </>
  );
}
