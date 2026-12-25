"use client";
// Home page — scroll order:
// 1 nav (layout) · 2 hero · 3 fabrics carousel (+ cart drawer) · 4 story · 5 categories (expanding / sticky)
// 6 monthly best fabrics (3-col showcase) · 7 captioned strip · 8 rating & reviews · 9 message (tailoring booking)
// 10 storefront & map 50/50 split · 11 footer (layout)
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import type { FabricSummary } from "@/features/catalog/types";
import ProductCard from "@/features/catalog/components/ProductCard";
import Carousel from "@/components/ui/Carousel";
import CountUp from "@/components/motion/CountUp";
import { SectionTitle, WordReveal, renderAccent } from "@/components/ui/Accent";
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/Icons";
import { HOME_COPY as C, HOME_IMAGES as IMG, REVIEWS } from "../home-content";
import CategoriesShowcase from "./CategoriesShowcase";
import MonthlyBestFabrics from "./MonthlyBestFabrics";
import StoreLocationSplit from "./StoreLocationSplit";

interface Props {
  initialFabrics: FabricSummary[];
  featuredFabrics: FabricSummary[];
  fabricCount: number;
  heroSrc: string;
  showroomSrc: string | null;
}

function Arrow({ rtl, size = 14 }: { rtl: boolean; size?: number }) {
  return rtl ? <CaretLeftIcon size={size} /> : <CaretRightIcon size={size} />;
}

export default function HomePage({ initialFabrics, featuredFabrics, fabricCount, heroSrc, showroomSrc }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const fabrics = initialFabrics;
  const [heroReady, setHeroReady] = useState(false);
  const monthlyFabrics = featuredFabrics.length > 0 ? featuredFabrics : fabrics.slice(0, 3);

  return (
    <div className="home">
      {/* ───────────── 2. HERO ───────────── */}
      <section className="hero on-image" aria-labelledby="hero-title">
        <Image
          src={heroSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className={`hero__img${heroReady ? " is-loaded" : ""}`}
          onLoad={() => setHeroReady(true)}
        />
        <div className="hero__scrim" aria-hidden="true" />
        <div className="ds-container hero__inner">
          <div className="hero__copy">
            <h1 id="hero-title" className="ds-hero-title">
              {C.hero.lines[locale].map((line, i) => (
                <span key={i} className="line ds-enter" style={{ "--i": i } as React.CSSProperties}>
                  {renderAccent(line)}
                </span>
              ))}
            </h1>
            <p className="hero__sentence ds-enter" style={{ "--i": 3 } as React.CSSProperties}>
              {C.hero.sentence[locale]}
            </p>
            <div className="ds-enter" style={{ "--i": 4 } as React.CSSProperties}>
              <Link href="/fabrics" className="ds-btn ds-btn--paper" style={{ minHeight: 52, paddingInline: 28 }}>
                {t(locale, "heroBrowseBtn")}
                <Arrow rtl={isAr} />
              </Link>
            </div>
          </div>

          {fabricCount > 0 && (
            <div className="hero__stat ds-frost-img ds-enter" style={{ "--i": 5 } as React.CSSProperties}>
              <CountUp value={fabricCount} locale={locale} className="ds-stat" />
              <span className="ds-label" style={{ display: "block", marginTop: 8, maxWidth: 140 }}>
                {C.hero.statLabel[locale]}
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ───────────── 3. FABRICS CAROUSEL ───────────── */}
      {fabrics.length > 0 && (
        <section className="ds-section" aria-labelledby="fabrics-title">
          <div className="ds-container">
            <div className="ds-section-head">
              <SectionTitle id="fabrics-title" lines={C.fabrics.title[locale]} />
              <Link href="/fabrics" className="ds-link home__more" data-reveal="fade">
                {t(locale, "browseMore")}
              </Link>
            </div>
            <Carousel
              rtl={isAr}
              trackClassName="ds-track--products"
              prevLabel={isAr ? "القماش السابق" : "Previous fabric"}
              nextLabel={isAr ? "القماش التالي" : "Next fabric"}
              ariaLabel={t(locale, "fabricPreviewTitle")}
            >
              {fabrics.map((fabric, i) => (
                <ProductCard key={fabric.id} fabric={fabric} eager={i === 0} />
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* ───────────── 4. STORY ───────────── */}
      <section className="ds-section-tight" aria-label={isAr ? "قصتنا" : "Our story"}>
        <div className="ds-container">
          <div className="story ds-media ds-media--panel on-image" data-reveal="fade">
            <Image src={IMG.story} alt="" fill sizes="(max-width: 1340px) 100vw, 1280px" style={{ objectFit: "cover" }} />
            <div className="story__scrim" aria-hidden="true" />
            <WordReveal text={C.story[locale]} className="story__text" />
          </div>
        </div>
      </section>

      {/* ───────────── 5. CATEGORIES (Expanding Panels / Sticky Stack) ───────────── */}
      <CategoriesShowcase locale={locale} />

      {/* ───────────── 6. THE BEST FABRICS THIS MONTH (3-Fabric Showcase) ───────────── */}
      <MonthlyBestFabrics locale={locale} fabrics={monthlyFabrics} />

      {/* ───────────── 7. CAPTIONED STRIP ───────────── */}
      <ImageStrip rtl={isAr} captions={C.strip[locale]} showroomSrc={showroomSrc} />

      {/* ───────────── 8. RATING & REVIEWS ───────────── */}
      <Reviews />

      {/* ───────────── 9. MESSAGE (tailoring booking) ───────────── */}
      <section className="ds-section message" aria-label={isAr ? "احجز موعد تفصيل" : "Book a tailoring appointment"}>
        <div className="ds-container">
          <div className="message__stack" data-reveal="fade">
            {IMG.message.map((src, i) => (
              <div key={src} className={`message__card message__card--${i} ds-tilt ds-media`}>
                <Image src={src} alt="" fill sizes="(max-width: 640px) 45vw, 240px" />
              </div>
            ))}
          </div>
          <WordReveal text={C.message.text[locale]} className="message__text" />
          <div className="message__actions" data-reveal="">
            <Link href="/contact?type=tailoring" className="ds-btn ds-btn--action" style={{ minHeight: 52, paddingInline: 28 }}>
              {C.message.cta[locale]}
            </Link>
            <Link href="/bespoke" className="ds-link home__more">
              {C.message.secondary[locale]}
            </Link>
          </div>
        </div>
      </section>

      {/* ───────────── 10. STOREFRONT & LOCATION MAP 50/50 SPLIT ───────────── */}
      <StoreLocationSplit locale={locale} showroomSrc={showroomSrc} />

      <style jsx global>{`
        /* ── Hero ── */
        .hero {
          position: relative;
          min-height: 560px;
          height: 84vh;
          height: 84svh;
          max-height: 920px;
          display: flex;
          align-items: flex-end;
          overflow: hidden;
          border-end-start-radius: var(--r-panel);
          border-end-end-radius: var(--r-panel);
          background: var(--ink);
          color: var(--paper);
        }
        .hero__img { object-fit: cover; object-position: 50% 55%; }
        /* Hero photo entrance: once the photo has loaded it fades in and settles from a slight zoom.
           Transform and opacity only; off with reduced motion. */
        .motion-ok .hero__img { opacity: 0; transform: scale(1.08); transform-origin: 50% 60%; }
        .motion-ok .hero__img.is-loaded {
          animation: hero-in 1200ms var(--ease-out) both;
        }
        @keyframes hero-in {
          from { opacity: 0; transform: scale(1.08); }
          to { opacity: 1; transform: scale(1); }
        }
        .motion-ok .hero__scrim { animation: hero-scrim 900ms var(--ease-out) both; }
        @keyframes hero-scrim { from { opacity: 0; } to { opacity: 1; } }
        @media (prefers-reduced-motion: reduce) {
          .motion-ok .hero__img,
          .motion-ok .hero__img.is-loaded,
          .motion-ok .hero__scrim { animation: none; opacity: 1; transform: none; }
        }
        .hero__scrim {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(
              to top,
              color-mix(in srgb, var(--ink) 82%, transparent) 0%,
              color-mix(in srgb, var(--ink) 64%, transparent) 16%,
              color-mix(in srgb, var(--ink) 38%, transparent) 34%,
              color-mix(in srgb, var(--ink) 14%, transparent) 52%,
              transparent 68%
            ),
            linear-gradient(
              var(--hero-dir, 90deg),
              color-mix(in srgb, var(--ink) 52%, transparent) 0%,
              color-mix(in srgb, var(--ink) 34%, transparent) 24%,
              color-mix(in srgb, var(--ink) 14%, transparent) 50%,
              transparent 74%
            ),
            linear-gradient(
              to bottom,
              color-mix(in srgb, var(--ink) 50%, transparent) 0%,
              color-mix(in srgb, var(--ink) 22%, transparent) 12%,
              transparent 26%
            );
        }
        [dir="rtl"] .hero__scrim { --hero-dir: 270deg; }
        .hero__inner {
          position: relative;
          display: flex;
          flex-direction: column;
          gap: 24px;
          padding-bottom: clamp(32px, 6vw, 72px);
        }
        .hero__copy { max-width: 100%; display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }
        .hero__sentence { font-size: var(--t-body); line-height: 1.6; max-width: 36ch; color: color-mix(in srgb, var(--paper) 86%, transparent); }
        .hero__stat {
          align-self: flex-end;
          padding: 16px 20px;
          border-radius: var(--r-card);
          min-width: 150px;
        }
        @media (min-width: 768px) {
          .hero { height: 88vh; height: 88svh; }
          .hero__inner { flex-direction: row; align-items: flex-end; justify-content: space-between; }
          .hero__copy { max-width: 45%; gap: 24px; }
          .hero__stat { padding: 20px 24px; }
        }

        .home__more {
          display: inline-flex;
          align-items: center;
          min-height: 44px;
          font-size: 15px;
          font-weight: var(--w-medium);
          color: var(--text-strong);
          text-decoration-color: currentColor;
          white-space: nowrap;
        }
        .home__more:hover { text-decoration-color: transparent; }

        /* ── Story ── */
        .story {
          display: grid;
          place-items: center;
          min-height: 420px;
          padding: 56px 24px;
          background: var(--ink);
        }
        .story__scrim { position: absolute; inset: 0; background: var(--scrim-mid); }
        .story__text {
          position: relative;
          max-width: 34ch;
          text-align: center;
          color: var(--paper);
          font-size: clamp(19px, 15px + 1.1vw, 28px);
          line-height: 1.55;
          font-weight: var(--w-regular);
        }
        @media (min-width: 768px) {
          .story { aspect-ratio: 16 / 9; min-height: 0; padding: 48px; }
        }
        @media (min-width: 1100px) {
          .story { aspect-ratio: 21 / 9; }
        }

        /* ── Message ── */
        .message { text-align: center; overflow-x: clip; }
        .message__stack {
          position: relative;
          isolation: isolate;
          height: clamp(220px, 40vw, 340px);
          max-width: 560px;
          margin: 0 auto 40px;
        }
        .message__stack .message__card {
          position: absolute;
          top: 50%;
          left: 50%;
          width: clamp(130px, 30vw, 220px);
          aspect-ratio: 3 / 4;
          border-radius: var(--r-card);
          border: 4px solid var(--surface);
          box-shadow: var(--shadow-float);
          transform: var(--tilt-final);
          transition: transform 650ms var(--ease-out);
        }
        .message__card--0 { --tilt-final: translate(-50%, -50%) translateX(-62%) rotate(-8deg); z-index: 1; }
        .message__card--1 { --tilt-final: translate(-50%, -54%) rotate(1.5deg); z-index: 3; }
        .message__card--2 { --tilt-final: translate(-50%, -50%) translateX(62%) rotate(7deg); z-index: 2; }
        .motion-ok .message__stack:not(.is-in) .message__card { transform: translate(-50%, -46%) rotate(0deg) scale(0.96); }
        .message__text {
          max-width: 30ch;
          margin: 0 auto;
          font-size: clamp(22px, 17px + 1.4vw, 34px);
          line-height: 1.4;
          color: var(--text-strong);
        }
        .motion-ok .message__text .w { transition-delay: calc(250ms + var(--w, 0) * var(--word-step)); }
        .message__actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          align-items: center;
          gap: 12px 24px;
          margin-top: 32px;
        }
      `}</style>
    </div>
  );
}

const STRIP_HREFS = [
  "/fabrics?category=suit",
  "/fabrics?q=linen",
  "/fabrics?category=suit",
  "/fabrics?category=jacket",
  "/bespoke",
  "/about",
] as const;

/** 7. Equal-height captioned photos, cropped at both edges, swipeable. Starts centred. */
function ImageStrip({ rtl, captions, showroomSrc }: { rtl: boolean; captions: string[]; showroomSrc: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mid = (el.scrollWidth - el.clientWidth) / 2;
    el.scrollLeft = rtl ? -mid : mid;
  }, [rtl]);
  const images = IMG.strip.map((src, i) => (i === IMG.strip.length - 1 && showroomSrc ? showroomSrc : src));

  return (
    <section className="ds-section-tight" aria-label={captions.join("، ")}>
      <div ref={ref} className="ds-track strip" role="region" data-stagger="" tabIndex={0} aria-label={rtl ? "صور الخامات والمعرض" : "Fabric and showroom gallery"}>
        {images.map((src, i) => (
          <figure key={src} className="strip__item" data-reveal="">
            <Link href={STRIP_HREFS[i] ?? "/fabrics"} className="strip__link">
              <div className="ds-media ds-zoom strip__media">
                <Image src={src} alt="" fill sizes="(max-width: 640px) 60vw, 300px" />
              </div>
              <figcaption className="strip__caption">{captions[i]}</figcaption>
            </Link>
          </figure>
        ))}
      </div>
      <style jsx global>{`
        .strip { margin-inline: 0; scroll-padding-inline: 0; }
        .strip > * { scroll-snap-align: center; }
        .strip__item { width: clamp(180px, 22vw, 300px); }
        .strip__link { display: block; color: inherit; }
        .strip__link:hover .strip__caption { text-decoration: underline; text-underline-offset: 4px; }
        .strip__media { height: clamp(240px, 29vw, 400px); border-radius: var(--r-card); }
        .strip__media img { object-fit: cover; }
        .strip__caption { margin-top: 12px; font-size: 15px; font-weight: var(--w-medium); color: var(--text-strong); }
      `}</style>
    </section>
  );
}

/** 8. Big average rating that counts up, with sliding review cards. */
function Reviews() {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const avg = REVIEWS.reduce((s, r) => s + r.rating, 0) / REVIEWS.length;
  const staticOnly = REVIEWS.length <= 3;

  const cards = REVIEWS.map((r, i) => (
    <figure key={i} className="review" data-reveal="card">
      <span className="review__quote" aria-hidden="true">
        {isAr ? "”" : "“"}
      </span>
      <blockquote className="ds-body review__text">{r.text[locale]}</blockquote>
      <figcaption className="review__by">
        <span className="accent-word review__name">{r.name[locale]}</span>
        <span className="ds-label review__meta">
          {"★".repeat(r.rating)}
          {"☆".repeat(5 - r.rating)} · {r.meta[locale]}
        </span>
      </figcaption>
    </figure>
  ));

  return (
    <section className="ds-section" aria-labelledby="reviews-title">
      <div className="ds-container reviews">
        <div className="reviews__score">
          <SectionTitle id="reviews-title" lines={C.reviews.title[locale]} />
          <div data-reveal="" style={{ marginTop: 32 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, color: "var(--text-strong)" }}>
              <CountUp value={avg} decimals={1} locale={locale} className="ds-stat" style={{ fontSize: "clamp(56px, 40px + 4vw, 96px)" }} />
              <span className="ds-body" style={{ color: "var(--text-soft)" }}>/ 5</span>
            </div>
            <p className="ds-label" style={{ color: "var(--text-soft)", marginTop: 8 }}>
              {C.reviews.basedOn[locale].replace("{n}", String(REVIEWS.length))}
            </p>
          </div>
        </div>
        <div className="reviews__list">
          {staticOnly ? (
            <div className="reviews__static" data-stagger="">{cards}</div>
          ) : (
            <Carousel
              rtl={isAr}
              trackClassName="ds-track--reviews"
              autoplayMs={7000}
              prevLabel={isAr ? "الرأي السابق" : "Previous review"}
              nextLabel={isAr ? "الرأي التالي" : "Next review"}
              ariaLabel={isAr ? "آراء العملاء" : "Client reviews"}
            >
              {cards}
            </Carousel>
          )}
        </div>
      </div>
      <style jsx global>{`
        .reviews { display: grid; gap: 32px; }
        .reviews__list { min-width: 0; }
        .ds-track--reviews > * { width: calc((100% - var(--card-gap)) / 1.15); }
        @media (min-width: 640px) { .ds-track--reviews > * { width: calc((100% - var(--card-gap)) / 2); } }
        @media (min-width: 1024px) {
          .reviews { grid-template-columns: 1fr 2fr; gap: 64px; align-items: start; }
          .ds-track--reviews { margin-inline: 0; padding-inline: 0; scroll-padding-inline: 0; }
          .ds-track--reviews > * { width: calc((100% - var(--card-gap)) / 2); }
        }
        .reviews__static { display: grid; gap: var(--card-gap); }
        @media (min-width: 640px) { .reviews__static { grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); } }
        .review {
          display: flex;
          flex-direction: column;
          padding: var(--card-pad);
          background: var(--surface-raised);
          border: 1px solid var(--hairline);
          border-radius: var(--r-card);
          min-height: 260px;
        }
        .review__quote { font-size: 48px; line-height: 0.8; height: 28px; color: var(--ornament-color); font-family: var(--font-en); margin-inline-start: -0.06em; }
        .review__text { margin-top: 12px; color: var(--text-strong); flex: 1; hanging-punctuation: first; }
        .review__by { margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--hairline); display: flex; flex-direction: column; gap: 4px; }
        .review__name { font-size: 18px; }
        .review__meta { color: var(--text-soft); }
      `}</style>
    </section>
  );
}
