"use client";
// Section 3 — Storefront & Location Map 50/50 Split Container (immediately above Footer)
// First half: Storefront photo placeholder (centrally configured in src/lib/constants/store.ts).
// Second half: Visual map with location pin; clicking opens the store location in Google Maps in a new tab.
import React from "react";
import type { Locale } from "@/lib/i18n";
import {
  STORE_SETTINGS,
  getStoreMapEmbedUrl,
  getStoreMapUrl,
} from "@/lib/constants/store";
import { CaretLeftIcon, CaretRightIcon, MapPinIcon } from "@/components/ui/Icons";

interface Props {
  locale: Locale;
  showroomSrc: string | null;
}

export default function StoreLocationSplit({ locale, showroomSrc }: Props) {
  const isAr = locale === "ar";
  const storefrontPhoto = showroomSrc ?? STORE_SETTINGS.STOREFRONT_PHOTO;
  const mapUrl = getStoreMapUrl();
  const mapEmbedUrl = getStoreMapEmbedUrl(locale);
  const address = isAr ? STORE_SETTINGS.ADDRESS_AR : STORE_SETTINGS.ADDRESS_EN;
  const hours = isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN;
  const coordsLabel = `${STORE_SETTINGS.MAP_LAT.toFixed(4)}° N, ${STORE_SETTINGS.MAP_LNG.toFixed(4)}° E`;

  return (
    <section
      className="store-split"
      aria-label={isAr ? "موقع ومعرض المصطفى" : "Al-Mostafa Showroom & Location"}
      data-reveal="fade"
    >
      {/* First half: Storefront photo */}
      <div className="store-split__photo-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={storefrontPhoto}
          alt={isAr ? "واجهة معرض أقمشة المصطفى" : "Al-Mostafa Fabrics Storefront"}
          loading="lazy"
          decoding="async"
          className="store-split__photo"
        />
      </div>

      {/* Second half: Visual Map with Location Pin — clicking opens Google Maps in a new tab */}
      <a
        href={mapUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="store-split__map-col"
        aria-label={
          isAr
            ? `افتح موقع المحل في خرائط جوجل — ${address}`
            : `Open store location in Google Maps — ${address}`
        }
      >
        {/* Crisp architectural cartographic fallback behind live Google Maps iframe */}
        <svg
          className="store-split__map-fallback"
          viewBox="0 0 800 600"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <rect width="800" height="600" className="map-svg-bg" />
          {/* Stylized Downtown Cairo river & boulevards */}
          <path d="M90 0 C115 170 70 360 110 600" className="map-svg-water" strokeWidth="52" fill="none" />
          <g className="map-svg-roads" fill="none" strokeWidth="2">
            <line x1="0" y1="120" x2="800" y2="160" />
            <line x1="0" y1="265" x2="800" y2="235" />
            <line x1="0" y1="395" x2="800" y2="415" />
            <line x1="0" y1="510" x2="800" y2="480" />
            <line x1="250" y1="0" x2="220" y2="600" />
            <line x1="400" y1="0" x2="400" y2="600" />
            <line x1="560" y1="0" x2="595" y2="600" />
            <line x1="690" y1="0" x2="710" y2="600" />
            <circle cx="400" cy="252" r="44" />
            <circle cx="235" cy="390" r="28" />
            <circle cx="578" cy="402" r="32" />
          </g>
          <g className="map-svg-blocks">
            <rect x="270" y="160" width="95" height="62" rx="4" />
            <rect x="445" y="170" width="90" height="58" rx="4" />
            <rect x="275" y="292" width="88" height="72" rx="4" />
            <rect x="448" y="290" width="98" height="80" rx="4" />
            <rect x="615" y="275" width="68" height="90" rx="4" />
          </g>
        </svg>

        {/* Live embedded Google Map preview (non-interactive so full panel clicks open Google Maps cleanly) */}
        <iframe
          src={mapEmbedUrl}
          title={isAr ? "خريطة موقع معرض المصطفى" : "Al-Mostafa Showroom Map"}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          tabIndex={-1}
          aria-hidden="true"
          className="store-split__iframe"
        />

        {/* Subtle tint & centered custom location pin */}
        <span className="store-split__map-scrim" aria-hidden="true" />
        <span className="store-split__pin-wrap" aria-hidden="true">
          <span className="store-split__pin-pulse" />
          <span className="store-split__pin">
            <MapPinIcon size={22} />
          </span>
        </span>

        {/* Luxury floating boutique location card */}
        <div className="store-split__card">
          <span className="store-split__eyebrow">
            {isAr ? "زيارة المعرض" : "OUR BOUTIQUE"}
          </span>
          <h3 className="store-split__address">{address}</h3>
          <p className="store-split__meta">
            <span>{hours}</span>
            <span className="store-split__coords">{coordsLabel}</span>
          </p>
          <span className="store-split__cta">
            <span>{isAr ? "افتح في خرائط جوجل" : "OPEN IN GOOGLE MAPS"}</span>
            {isAr ? <CaretLeftIcon size={12} /> : <CaretRightIcon size={12} />}
          </span>
        </div>
      </a>

      <style jsx global>{`
        .store-split {
          width: 100%;
          display: grid;
          grid-template-columns: 1fr;
          border-top: 1px solid var(--hairline);
          border-bottom: 1px solid var(--hairline);
          background: var(--bg);
          overflow: hidden;
        }

        .store-split__photo-col,
        .store-split__map-col {
          position: relative;
          width: 100%;
          min-height: clamp(340px, 68vw, 460px);
          overflow: hidden;
        }

        .store-split__photo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
        }

        .store-split__map-col {
          display: block;
          text-decoration: none;
          color: var(--fg);
          background: var(--bg-card);
          cursor: pointer;
          isolation: isolate;
        }

        .store-split__map-fallback,
        .store-split__iframe {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          border: 0;
          pointer-events: none;
        }

        .map-svg-bg {
          fill: var(--bg-card);
        }
        .map-svg-water {
          stroke: color-mix(in srgb, var(--fg) 10%, transparent);
        }
        .map-svg-roads {
          stroke: color-mix(in srgb, var(--fg) 18%, transparent);
        }
        .map-svg-blocks {
          fill: color-mix(in srgb, var(--fg) 6%, transparent);
        }

        .store-split__iframe {
          opacity: 0.88;
          filter: saturate(0.72) contrast(0.96);
          transition: transform 0.65s var(--ease-out), opacity 0.35s ease;
        }
        .store-split__map-col:hover .store-split__iframe {
          transform: scale(1.02);
          opacity: 0.96;
        }

        .store-split__map-scrim {
          position: absolute;
          inset: 0;
          z-index: 2;
          background: linear-gradient(
            180deg,
            color-mix(in srgb, var(--ink) 8%, transparent) 0%,
            color-mix(in srgb, var(--ink) 18%, transparent) 55%,
            color-mix(in srgb, var(--ink) 56%, transparent) 100%
          );
          pointer-events: none;
        }

        .store-split__pin-wrap {
          position: absolute;
          top: 40%;
          left: 50%;
          transform: translate(-50%, -50%);
          z-index: 3;
          display: grid;
          place-items: center;
          pointer-events: none;
        }

        .store-split__pin-pulse {
          position: absolute;
          width: 64px;
          height: 64px;
          border-radius: 50%;
          background: color-mix(in srgb, var(--ink) 28%, transparent);
          border: 1px solid color-mix(in srgb, var(--paper) 55%, transparent);
          transition: transform 0.4s var(--ease-out);
        }
        .store-split__map-col:hover .store-split__pin-pulse {
          transform: scale(1.18);
        }

        .store-split__pin {
          position: relative;
          width: 44px;
          height: 44px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: var(--ink);
          color: var(--paper);
          border: 2px solid var(--paper);
          box-shadow: var(--shadow-float);
          transition: transform 0.35s var(--ease-out);
        }
        .store-split__map-col:hover .store-split__pin {
          transform: translateY(-4px) scale(1.06);
        }

        .store-split__card {
          position: absolute;
          inset-inline: 20px;
          bottom: 20px;
          z-index: 4;
          padding: 20px 22px;
          border-radius: var(--r-card);
          background: color-mix(in srgb, var(--bg) 92%, transparent);
          border: 1px solid var(--hairline);
          -webkit-backdrop-filter: blur(12px);
          backdrop-filter: blur(12px);
          color: var(--fg);
          display: flex;
          flex-direction: column;
          gap: 6px;
          max-width: 420px;
        }

        .store-split__eyebrow {
          font-size: 12px;
          font-weight: var(--w-medium);
          color: var(--text-soft);
        }
        html[lang="en"] .store-split__eyebrow {
          font-size: 10.5px;
          letter-spacing: 0.18em;
          text-transform: uppercase;
        }

        .store-split__address {
          font-size: clamp(17px, 15px + 0.5vw, 21px);
          font-weight: var(--w-medium);
          color: var(--fg);
          line-height: 1.3;
        }
        html[lang="en"] .store-split__address {
          letter-spacing: 0.04em;
        }

        .store-split__meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px 14px;
          font-size: 13px;
          color: var(--text-soft);
        }
        .store-split__coords {
          font-family: var(--font-num);
          font-variant-numeric: lining-nums tabular-nums;
          opacity: 0.85;
        }

        .store-split__cta {
          margin-top: 6px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          align-self: flex-start;
          padding-bottom: 4px;
          border-bottom: 1px solid var(--fg);
          font-size: 13px;
          font-weight: var(--w-medium);
          color: var(--fg);
          transition: opacity 0.2s ease;
        }
        html[lang="en"] .store-split__cta {
          font-size: 11px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .store-split__map-col:hover .store-split__cta {
          opacity: 0.78;
        }

        /* Keep Footer flush-clean directly beneath Section 3 on Homepage */
        main:has(.store-split) + .site-footer {
          margin-top: clamp(24px, 3vw, 40px);
        }

        @media (min-width: 900px) {
          .store-split {
            grid-template-columns: 1fr 1fr;
          }
          .store-split__photo-col,
          .store-split__map-col {
            min-height: clamp(440px, 42vw, 580px);
          }
          .store-split__card {
            inset-inline-start: 28px;
            inset-inline-end: auto;
            bottom: 28px;
            padding: 22px 26px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .store-split__iframe,
          .store-split__pin,
          .store-split__pin-pulse {
            transition: none;
          }
          .store-split__map-col:hover .store-split__iframe,
          .store-split__map-col:hover .store-split__pin,
          .store-split__map-col:hover .store-split__pin-pulse {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}
