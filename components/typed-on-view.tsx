"use client";

import { useEffect, useRef, useState } from "react";
import TypedText from "./typed-text";

/** TypedText that starts when the element scrolls into view. */
export default function TypedOnView({
  text,
  className = "",
  charDelay = 35,
  cursor = true,
}: {
  text: string;
  className?: string;
  charDelay?: number;
  cursor?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [start, setStart] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setStart(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <span ref={ref} className={className}>
      <TypedText text={text} start={start} charDelay={charDelay} cursor={cursor} />
    </span>
  );
}
