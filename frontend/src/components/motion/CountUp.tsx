"use client";
// Counts a number up once, the first time it is on screen (1.1s, ease-out). With reduced motion — or before
// JavaScript runs — the final value is shown.
import React, { useEffect, useRef, useState } from "react";

interface Props {
  value: number;
  decimals?: number;
  duration?: number;
  locale?: string;
  className?: string;
  style?: React.CSSProperties;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export default function CountUp({ value, decimals = 0, duration = 1100, locale = "en", className, style }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const format = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-EG-u-nu-latn" : "en", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(n);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") return;
    let raf = 0;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShown(0);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          setShown(value * easeOut(t));
          if (t < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, duration]);

  return (
    <span ref={ref} className={className} style={style}>
      {/* Screen readers get the final number, not every frame. */}
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
