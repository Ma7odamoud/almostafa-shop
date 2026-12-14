"use client";
// Horizontal carousel built on native scrolling: snap points, touch swipe, mouse drag, and arrow buttons that move
// exactly one card. A hairline progress bar (scaleX) shows the position. Optional auto-advance (reviews only) pauses
// on hover, focus, touch, when off screen or the tab is hidden, and never runs with reduced motion.
// RTL: arrows and direction are mirrored automatically.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/Icons";

interface Props {
  children: React.ReactNode;
  rtl: boolean;
  trackClassName?: string;
  prevLabel: string;
  nextLabel: string;
  autoplayMs?: number;
  ariaLabel?: string;
  /** Hide the controls row (e.g. when everything fits). */
  controls?: boolean;
  staggerReveal?: boolean;
}

export default function Carousel({
  children,
  rtl,
  trackClassName = "",
  prevLabel,
  nextLabel,
  autoplayMs,
  ariaLabel,
  controls = true,
  staggerReveal = true,
}: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [visibleShare, setVisibleShare] = useState(1);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const paused = useRef(false);

  const measure = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pos = Math.abs(el.scrollLeft); // RTL scrollLeft is 0 → negative
    setAtStart(pos <= 2);
    setAtEnd(pos >= max - 2);
    setVisibleShare(el.scrollWidth > 0 ? Math.min(1, el.clientWidth / el.scrollWidth) : 1);
    setProgress(max > 0 ? pos / max : 0);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  const step = useCallback(
    (dir: 1 | -1, wrap = false) => {
      const el = trackRef.current;
      if (!el) return;
      const first = el.firstElementChild as HTMLElement | null;
      if (!first) return;
      const gap = parseFloat(getComputedStyle(el).columnGap || "0") || 0;
      const card = first.getBoundingClientRect().width + gap;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const behavior: ScrollBehavior = reduce ? "auto" : "smooth";
      const max = el.scrollWidth - el.clientWidth;
      const pos = Math.abs(el.scrollLeft);
      if (wrap && dir === 1 && pos >= max - 2) {
        el.scrollTo({ left: 0, behavior });
        return;
      }
      el.scrollBy({ left: dir * card * (rtl ? -1 : 1), behavior });
    },
    [rtl],
  );

  // Auto-advance (reviews)
  useEffect(() => {
    if (!autoplayMs) return;
    const el = trackRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let onScreen = false;
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    const id = window.setInterval(() => {
      if (paused.current || !onScreen || document.hidden) return;
      step(1, true);
    }, autoplayMs);
    return () => {
      window.clearInterval(id);
      io.disconnect();
    };
  }, [autoplayMs, step]);

  // Mouse drag (touch uses native scrolling)
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let startX = 0;
    let startScroll = 0;
    let dragging = false;
    let moved = false;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startScroll = el.scrollLeft;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 5) {
        moved = true;
        el.classList.add("is-dragging");
      }
      if (moved) el.scrollLeft = startScroll - dx;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      if (moved) {
        // Let snap settle on the nearest card.
        const left = el.scrollLeft;
        el.classList.remove("is-dragging");
        el.scrollLeft = left;
        const swallow = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        el.addEventListener("click", swallow, { capture: true, once: true });
        window.setTimeout(() => el.removeEventListener("click", swallow, { capture: true }), 0);
      }
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, []);

  const PrevIcon = rtl ? CaretRightIcon : CaretLeftIcon;
  const NextIcon = rtl ? CaretLeftIcon : CaretRightIcon;
  const barScale = visibleShare + (1 - visibleShare) * progress;

  return (
    <div
      onMouseEnter={() => (paused.current = true)}
      onMouseLeave={() => (paused.current = false)}
      onFocus={() => (paused.current = true)}
      onBlur={() => (paused.current = false)}
      onTouchStart={() => (paused.current = true)}
    >
      <div
        ref={trackRef}
        className={`ds-track ${trackClassName}`}
        role="region"
        aria-roledescription="carousel"
        aria-label={ariaLabel}
        tabIndex={0}
        data-stagger={staggerReveal ? "" : undefined}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "ArrowRight") { e.preventDefault(); step(rtl ? -1 : 1); }
          if (e.key === "ArrowLeft") { e.preventDefault(); step(rtl ? 1 : -1); }
        }}
      >
        {children}
      </div>
      {controls && (
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 20 }}>
          <div className="ds-progress" style={{ flex: 1, marginTop: 0 }} aria-hidden="true">
            <span style={{ "--p": barScale } as React.CSSProperties} />
          </div>
          <button type="button" className="ds-icon-btn ds-icon-btn--outline" onClick={() => step(-1)} disabled={atStart} aria-label={prevLabel}>
            <PrevIcon size={18} />
          </button>
          <button type="button" className="ds-icon-btn ds-icon-btn--outline" onClick={() => step(1)} disabled={atEnd} aria-label={nextLabel}>
            <NextIcon size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
