"use client";

export default function AskAssistantButton({ onDark = false }: { onDark?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("rws:ask", { detail: {} }))}
      className={`inline-block rounded-lg px-8 py-3.5 text-sm font-bold transition-colors focus-visible:outline-lime ${
        onDark
          ? "border-2 border-bone text-bone hover:bg-bone hover:text-obsidian"
          : "bg-obsidian text-bone hover:bg-olive"
      }`}
    >
      Tanya asisten
    </button>
  );
}
