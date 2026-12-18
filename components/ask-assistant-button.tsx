"use client";

export default function AskAssistantButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent("rws:ask", { detail: {} }))}
      className="inline-block rounded-lg bg-obsidian px-8 py-3.5 text-sm font-bold text-bone transition-colors hover:bg-olive focus-visible:outline-lime"
    >
      Tanya asisten
    </button>
  );
}
