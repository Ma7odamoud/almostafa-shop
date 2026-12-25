"use client";
// Section 2 — "The Best Fabrics This Month"
// Kiton-inspired full-bleed 3-column luxury showcase replacing the single Featured Fabric block.
// Adapts seamlessly to Light theme (#f4efe7 surface) and Dark theme (#080C14 navy surface).
import React from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { handleImageError, responsiveImage } from "@/lib/images";
import type { FabricSummary } from "@/features/catalog/types";

const PLACEHOLDER_PHOTO = "/demo/fabric-draped-placeholder.svg";

interface Props {
  locale: Locale;
  fabrics: FabricSummary[];
}

function getCurrentSeasonAndYear(): { seasonAr: string; seasonEn: string; year: number } {
  const now = new Date();
  const month = now.getMonth(); // 0 = Jan ... 11 = Dec
  const year = now.getFullYear();

  if (month === 11 || month === 0 || month === 1) {
    return { seasonAr: "شتاء", seasonEn: "WINTER", year };
  }
  if (month >= 2 && month <= 4) {
    return { seasonAr: "ربيع", seasonEn: "SPRING", year };
  }
  if (month >= 5 && month <= 7) {
    return { seasonAr: "صيف", seasonEn: "SUMMER", year };
  }
  return { seasonAr: "خريف", seasonEn: "AUTUMN", year };
}

export default function MonthlyBestFabrics({ locale, fabrics }: Props) {
  const isAr = locale === "ar";
  const items = fabrics.slice(0, 3);
  if (items.length === 0) return null;

  const { seasonAr, seasonEn, year } = getCurrentSeasonAndYear();
  const heading = isAr
    ? `أفضل الأقمشة هذا الشهر · ${seasonAr} ${year}`
    : `THE BEST FABRICS THIS MONTH · ${seasonEn} ${year}`;

  return (
    <section className="monthly-best" aria-labelledby="monthly-best-title">
      <div className="monthly-best__header">
        <h2 id="monthly-best-title" className="monthly-best__heading" data-reveal="">
          {heading}
        </h2>
      </div>

      <div className="monthly-best__grid">
        {items.map((fabric) => {
          const name = isAr ? fabric.nameAr || fabric.nameEn : fabric.nameEn || fabric.nameAr;
          const photoSrc = fabric.primaryPhoto?.src || fabric.photos[0]?.src || PLACEHOLDER_PHOTO;
          const img = responsiveImage(photoSrc);
          const priceLabel =
            fabric.pricePerMeter > 0
              ? `${formatPrice(fabric.pricePerMeter, locale)} / ${isAr ? "متر" : "m"}`
              : t(locale, "demoPrice");

          return (
            <article key={fabric.id} className="monthly-best__item" data-reveal="fade">
              <Link
                href={`/fabrics/${fabric.id}`}
                className="monthly-best__media-link"
                aria-label={name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.src}
                  srcSet={img.srcSet}
                  sizes="(max-width: 767px) 100vw, 34vw"
                  alt={name}
                  loading="lazy"
                  decoding="async"
                  className="monthly-best__img"
                  onError={(e) => handleImageError(e, photoSrc, PLACEHOLDER_PHOTO)}
                />
              </Link>

              <div className="monthly-best__info">
                <Link href={`/fabrics/${fabric.id}`} className="monthly-best__name">
                  {name}
                </Link>
                <p className="monthly-best__price">{priceLabel}</p>
              </div>
            </article>
          );
        })}
      </div>

      <style jsx global>{`
        .monthly-best {
          width: 100%;
          background: var(--bg);
          color: var(--fg);
          padding-block: clamp(40px, 6vw, 72px) clamp(24px, 4vw, 48px);
          border-top: 1px solid var(--hairline);
        }

        .monthly-best__header {
          padding-inline: var(--gutter);
          padding-bottom: clamp(28px, 4vw, 48px);
          text-align: center;
        }

        .monthly-best__heading {
          margin: 0 auto;
          color: var(--fg);
          font-weight: var(--w-medium);
          font-size: clamp(18px, 15px + 0.7vw, 24px);
          line-height: 1.4;
          letter-spacing: normal;
        }

        html[lang="en"] .monthly-best__heading {
          font-family: var(--font-en);
          font-size: clamp(14px, 12px + 0.55vw, 19px);
          font-weight: var(--w-medium);
          letter-spacing: 0.16em;
          text-transform: uppercase;
        }

        /* Full-bleed edge-to-edge 3-column grid with subtle vertical dividers */
        .monthly-best__grid {
          width: 100%;
          display: grid;
          grid-template-columns: 1fr;
          border-top: 1px solid var(--hairline);
          border-bottom: 1px solid var(--hairline);
        }

        .monthly-best__item {
          display: flex;
          flex-direction: column;
          background: var(--bg);
          border-bottom: 1px solid var(--hairline);
        }
        .monthly-best__item:last-child {
          border-bottom: 0;
        }

        .monthly-best__media-link {
          position: relative;
          display: block;
          width: 100%;
          aspect-ratio: 3 / 4;
          overflow: hidden;
          background: var(--bg-card);
          cursor: pointer;
        }

        .monthly-best__img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          display: block;
          transition: transform 0.65s var(--ease-out);
        }

        @media (hover: hover) {
          .monthly-best__media-link:hover .monthly-best__img,
          .monthly-best__media-link:focus-visible .monthly-best__img {
            transform: scale(1.035);
          }
        }

        .monthly-best__info {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 18px 20px 26px;
          background: var(--bg);
        }

        .monthly-best__name {
          color: var(--fg);
          font-size: 15px;
          font-weight: var(--w-medium);
          line-height: 1.45;
          text-decoration: none;
        }
        .monthly-best__name:hover {
          color: var(--fg);
          text-decoration: underline;
          text-underline-offset: 4px;
        }

        html[lang="en"] .monthly-best__name {
          font-family: var(--font-en);
          font-size: 12px;
          font-weight: var(--w-medium);
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .monthly-best__price {
          font-family: var(--font-num);
          font-size: 13.5px;
          font-weight: var(--w-regular);
          color: var(--text-soft);
          font-variant-numeric: lining-nums tabular-nums;
          letter-spacing: 0.06em;
        }

        @media (min-width: 768px) {
          .monthly-best__grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }

          .monthly-best__item {
            border-bottom: 0;
            border-inline-end: 1px solid var(--hairline);
          }
          .monthly-best__item:last-child {
            border-inline-end: 0;
          }

          .monthly-best__info {
            padding: 20px 24px 30px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .monthly-best__img {
            transition: none;
          }
          .monthly-best__media-link:hover .monthly-best__img {
            transform: none;
          }
        }
      `}</style>
    </section>
  );
}
