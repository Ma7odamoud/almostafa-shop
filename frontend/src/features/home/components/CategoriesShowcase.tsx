"use client";
// Section 1 — "Browse Our Fabrics" / "تصفح أقمشتنا"
// Desktop (>= 990px): single horizontal flex row with expanding active panel (flex: 2 vs flex: 1),
// persistent last-hovered state, subtle end-of-motion image zoom, bottom scrim + hover tint, delayed text reveal.
// Mobile (< 990px): single-column vertical sticky-stacking cards (4:5, radius 32px, sticky top: 50px)
// with scroll-driven opacity fade (1 -> 0) as the next card slides over it.
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Locale } from "@/lib/i18n";
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/Icons";
import { HOME_COPY as C, HOME_IMAGES as IMG } from "../home-content";

interface Props {
  locale: Locale;
}

export default function CategoriesShowcase({ locale }: Props) {
  const isAr = locale === "ar";
  const [activeIndex, setActiveIndex] = useState(0);
  const cardRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  // Mobile (< 990px) scroll-driven sticky stacking fade:
  // As card i+1 slides up over sticky-pinned card i, fade card i smoothly from opacity 1 -> 0.
  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 989px)");
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId = 0;

    const resetOpacities = () => {
      for (const el of cardRefs.current) {
        if (el) el.style.opacity = "";
      }
    };

    const updateStackFade = () => {
      rafId = 0;
      if (!mobileQuery.matches || reducedMotionQuery.matches) {
        resetOpacities();
        return;
      }

      const cards = cardRefs.current;
      for (let i = 0; i < cards.length; i++) {
        const current = cards[i];
        if (!current) continue;
        const next = cards[i + 1];
        if (!next) {
          current.style.opacity = "1";
          continue;
        }

        const currentRect = current.getBoundingClientRect();
        const nextRect = next.getBoundingClientRect();
        const cardHeight = currentRect.height || 1;
        // Overlap starts once next card crosses below current card's bottom edge and reaches 1 when aligned at top.
        const progress = Math.min(1, Math.max(0, (currentRect.bottom - nextRect.top) / cardHeight));
        const opacity = 1 - progress;
        current.style.opacity = opacity.toFixed(3);
      }
    };

    const scheduleUpdate = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateStackFade);
      }
    };

    updateStackFade();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });
    mobileQuery.addEventListener("change", scheduleUpdate);
    reducedMotionQuery.addEventListener("change", scheduleUpdate);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      mobileQuery.removeEventListener("change", scheduleUpdate);
      reducedMotionQuery.removeEventListener("change", scheduleUpdate);
      resetOpacities();
    };
  }, []);

  return (
    <section className="ds-section cats-section" aria-labelledby="cats-title">
      <div className="ds-container">
        <div className="cats-head">
          <h2 id="cats-title" className="ds-section-title cats-head__title" data-reveal="">
            {C.categories.title[locale]}
          </h2>
        </div>

        <div className="cat-panels">
          {C.categories.items.map((cat, index) => {
            const isActive = activeIndex === index;
            return (
              <Link
                key={cat.key}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                href={`/fabrics?category=${cat.key}`}
                className={`cat-panel on-image${isActive ? " active" : ""}`}
                style={{ zIndex: index + 1 }}
                onMouseEnter={() => setActiveIndex(index)}
                onFocus={() => setActiveIndex(index)}
              >
                <Image
                  src={IMG.categories[cat.key]}
                  alt={cat[locale]}
                  fill
                  sizes="(max-width: 989px) 94vw, 45vw"
                  className="cat-panel__img"
                />
                <span className="cat-panel__tint" aria-hidden="true" />
                <span className="cat-panel__scrim" aria-hidden="true" />
                <span className="cat-panel__content">
                  <span className="cat-panel__explore">{C.categories.explore[locale]}</span>
                  <span className="cat-panel__name accent-word">{cat[locale]}</span>
                  <span className="ds-btn ds-btn--paper ds-btn--sm cat-panel__btn">
                    {C.categories.shop[locale]}
                    {isAr ? <CaretLeftIcon size={12} /> : <CaretRightIcon size={12} />}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      <style jsx global>{`
        .cats-head {
          display: flex;
          justify-content: center;
          text-align: center;
          margin-bottom: clamp(28px, 3.5vw, 48px);
        }
        .cats-head__title {
          text-align: center;
        }

        /* ── Mobile (< 990px): single-column vertical sticky stack ── */
        .cat-panels {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
          position: relative;
        }

        .cat-panel {
          position: sticky;
          top: 50px;
          display: block;
          width: 100%;
          aspect-ratio: 4 / 5;
          border-radius: 32px;
          overflow: hidden;
          color: var(--paper);
          background: var(--ink);
          isolation: isolate;
          will-change: opacity;
        }
        .cat-panel:hover {
          color: var(--paper);
        }

        .cat-panel__img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center 20%;
          transform-origin: center 35%;
          transform: scale(1);
          transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0s;
          will-change: transform;
        }

        .cat-panel__tint {
          position: absolute;
          inset: 0;
          z-index: 1;
          background: rgba(0, 0, 0, 0.1);
          opacity: 0;
          transition: opacity 0.4s ease;
          pointer-events: none;
        }
        .cat-panel:hover .cat-panel__tint,
        .cat-panel.active .cat-panel__tint {
          opacity: 1;
        }

        .cat-panel__scrim {
          position: absolute;
          inset: 0;
          z-index: 2;
          background: linear-gradient(180deg, transparent 45%, rgba(0, 0, 0, 0.68) 90%);
          pointer-events: none;
        }

        .cat-panel__content {
          position: absolute;
          inset-inline: 0;
          bottom: 0;
          z-index: 3;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          padding: 28px 20px 32px;
          text-align: center;
          opacity: 1;
          transform: none;
        }

        .cat-panel__explore {
          font-size: 13px;
          color: color-mix(in srgb, var(--paper) 88%, transparent);
        }
        html[lang="en"] .cat-panel__explore {
          font-size: 11px;
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }
        .cat-panel__name {
          font-size: clamp(24px, 20px + 1vw, 32px);
          line-height: 1.15;
          margin-bottom: 12px;
          color: var(--paper);
        }
        html[lang="en"] .cat-panel__name {
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .cat-panel__btn {
          min-height: 38px !important;
          padding: 0 20px;
          font-size: 13px;
        }
        html[lang="en"] .cat-panel__btn {
          font-size: 11px;
          letter-spacing: 0.14em;
        }

        /* ── Desktop (>= 990px): expanding flex panels ── */
        @media (min-width: 990px) {
          .cat-panels {
            display: flex;
            flex-wrap: nowrap;
            gap: 8px;
          }

          .cat-panel {
            position: relative;
            top: auto;
            z-index: auto !important;
            aspect-ratio: auto;
            height: clamp(520px, 64vh, 680px);
            border-radius: 64px;
            flex: 1;
            min-width: 0;
            transition: flex 0.8s cubic-bezier(0.29, 0, 0.2, 1);
            opacity: 1 !important;
          }

          .cat-panel.active {
            flex: 2;
          }

          /* Subtle end-of-motion image zoom finishing smoothly right as expansion settles */
          .cat-panel.active .cat-panel__img {
            transform: scale(1.04);
            transition: transform 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.15s;
          }

          .cat-panel__content {
            opacity: 0;
            transform: translateY(5%);
            transition: opacity 0.28s ease 0s, transform 0.28s ease 0s;
            pointer-events: none;
            padding: 32px 24px 36px;
          }

          .cat-panel.active .cat-panel__content {
            opacity: 1;
            transform: none;
            transition: opacity 1s ease 0.45s, transform 1s ease 0.45s;
            pointer-events: auto;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .cat-panel,
          .cat-panel__img,
          .cat-panel__content,
          .cat-panel__tint {
            transition: none !important;
          }
          .cat-panel.active .cat-panel__img {
            transform: none;
          }
          .cat-panel {
            opacity: 1 !important;
          }
        }
      `}</style>
    </section>
  );
}
