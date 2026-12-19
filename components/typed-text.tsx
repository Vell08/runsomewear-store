"use client";

import { useEffect, useRef, useState } from "react";

type Phase = "idle" | "reset" | "play" | "done";

/**
 * Types `text` character-by-character (~35ms/char) once `start` becomes true.
 * The full text is always in the DOM (SEO / screen readers); animation is
 * visual only. With prefers-reduced-motion the text appears instantly.
 */
export default function TypedText({
  text,
  start = false,
  forceDone = false,
  charDelay = 35,
  className = "",
  cursor = true,
}: {
  text: string;
  start?: boolean;
  /** Show the full line immediately (e.g. user scrolled past mid-typing). */
  forceDone?: boolean;
  charDelay?: number;
  className?: string;
  cursor?: boolean;
}) {
  const [phase, setPhase] = useState<Phase>("idle");
  const effectivePhase: Phase = forceDone ? "done" : phase;
  const startedRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!start || startedRef.current) return;
    startedRef.current = true;
    let inner = 0;
    const outer = requestAnimationFrame(() => {
      if (reduced || !text) {
        setPhase("done");
        return;
      }
      setPhase("reset");
      inner = requestAnimationFrame(() => setPhase("play"));
    });
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, [start, text]);

  useEffect(() => {
    if (phase !== "play") return;
    timerRef.current = setTimeout(
      () => setPhase("done"),
      text.length * charDelay + 250,
    );
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [phase, text.length, charDelay]);

  const lines = text.split("\n");
  let charIndex = 0;

  return (
    <span className={className}>
      {lines.map((line, li) => (
        <span key={li} className="block">
          {line.split("").map((ch, ci) => {
            const i = charIndex++;
            const style =
              effectivePhase === "reset"
                ? { opacity: 0, transition: "none" }
                : effectivePhase === "play"
                  ? {
                      opacity: 1,
                      transition: "opacity .1s ease, transform .1s ease",
                      transitionDelay: `${i * charDelay}ms`,
                      transform: "none",
                    }
                  : undefined;
            return (
              <span key={ci} style={style}>
                {ch === " " ? "\u00A0" : ch}
              </span>
            );
          })}
          {cursor && li === lines.length - 1 && effectivePhase !== "idle" && (
            <span className="term-cursor" aria-hidden>
              ▌
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
