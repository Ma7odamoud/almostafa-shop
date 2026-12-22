"use client";
// Product card (design system): 4:5 photo with a frosted category pill, colour swatches, name, one line of detail,
// price at the start and the add-to-cart pill (the screen's dark action) at the end.
import React from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import type { FabricSummary } from "@/features/catalog/types";
import { isSoldOut, stockLabel } from "@/features/catalog/stock";
import { handleImageError, responsiveImage } from "@/lib/images";
import { sizeGuide } from "@/features/catalog/data/size-guide";
import { useCartUI } from "@/features/cart/cart-ui";
import { COLOR_SWATCHES } from "./FilterSidebar";
import { PlusIcon } from "@/components/ui/Icons";

const PLACEHOLDER = "/demo/fabric-draped-placeholder.svg";

/** Metres for one garment of this category at the common size (same default the fabric page starts with). */
export function defaultMeters(category: string): number {
  const cat = sizeGuide.categories.find((c) => c.key === category) ?? sizeGuide.categories[0];
  return cat.sizes.find((s) => s.size === "M / 48")?.meters ?? 3.2;
}

/**
 * The fabric's colours. Today the API returns one colour per fabric; when fabrics get several colours (an array
 * named `colors`), every one is shown automatically.
 */
export function fabricColors(fabric: FabricSummary): { value: string; label: string }[] {
  const many = (fabric as FabricSummary & { colors?: { value: string; labelAr?: string; labelEn?: string }[] | string[] }).colors;
  if (Array.isArray(many) && many.length > 0) {
    return many.map((c) => (typeof c === "string" ? { value: c, label: c } : { value: c.value, label: c.labelAr ?? c.value }));
  }
  return [{ value: fabric.color, label: fabric.colorLabel?.ar ?? fabric.color }];
}

export default function ProductCard({
  fabric,
  eager = false,
  sizes = "(max-width: 640px) 82vw, (max-width: 1024px) 42vw, 300px",
}: {
  fabric: FabricSummary;
  eager?: boolean;
  sizes?: string;
}) {
  const { locale } = useLang();
  const { addAndShow } = useCartUI();
  const isAr = locale === "ar";
  const name = isAr ? fabric.nameAr : fabric.nameEn;
  const material = isAr ? fabric.materialLabel.ar : fabric.materialLabel.en;
  const pattern = isAr ? fabric.patternLabel.ar : fabric.patternLabel.en;
  const colorName = isAr ? fabric.colorLabel.ar : fabric.colorLabel.en;
  const category = isAr ? fabric.categoryLabel.ar : fabric.categoryLabel.en;
  const src = fabric.photos[0]?.src ?? PLACEHOLDER;
  const image = responsiveImage(src);
  const colors = fabricColors(fabric);
  const href = `/fabrics/${fabric.id}`;
  const soldOut = isSoldOut(fabric);

  return (
    <article className="product-card" data-reveal="card">
      <div className="ds-media ds-ratio-4-5 product-card__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes={image.srcSet ? sizes : undefined}
          alt=""
          width={800}
          height={1000}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={(e) => handleImageError(e, src, PLACEHOLDER)}
        />
        <span className="ds-badge ds-badge--frost product-card__badge">{category}</span>
        {(soldOut || fabric.remainingMeters != null) && (
          <span
            className="ds-badge ds-badge--frost product-card__stock"
            style={{
              color: soldOut ? "var(--paper)" : "var(--color-warning)",
              background: soldOut ? "var(--color-error-solid)" : undefined,
            }}
          >
            {stockLabel(fabric, locale)}
          </span>
        )}
      </div>

      <div className="product-card__body">
        <div className="product-card__swatches" aria-label={isAr ? `اللون: ${colorName}` : `Colour: ${colorName}`}>
          {colors.map((c) => (
            <span
              key={c.value}
              className="product-card__swatch"
              style={{ background: COLOR_SWATCHES[c.value.toLowerCase()] ?? "var(--border)" }}
              aria-hidden="true"
            />
          ))}
          <span className="ds-label" style={{ color: "var(--text-soft)" }}>{colorName}</span>
        </div>
        <h3 className="ds-card-title">
          <Link href={href} className="product-card__link">
            {name}
          </Link>
        </h3>
        <p className="ds-body product-card__line">
          {material} · {pattern}
        </p>
        <div className="product-card__foot">
          <span className="ds-price">
            {fabric.pricePerMeter > 0 ? (
              <>
                {formatPrice(fabric.pricePerMeter, locale)}
                <span style={{ color: "var(--text-soft)", fontWeight: 400, fontSize: 13 }}> / {isAr ? "متر" : "m"}</span>
              </>
            ) : (
              <span style={{ color: "var(--text-soft)", fontWeight: 400, fontSize: 14 }}>{t(locale, "demoPrice")}</span>
            )}
          </span>
          {soldOut ? (
            <Link href={href} className="ds-btn ds-btn--ghost ds-btn--sm">
              {t(locale, "notifyTitle")}
            </Link>
          ) : (
            <button
              type="button"
              className="ds-btn ds-btn--action ds-btn--sm"
              aria-label={isAr ? `أضف ${name} إلى السلة` : `Add ${name} to cart`}
              onClick={(e) =>
                addAndShow(
                  {
                    fabricId: fabric.id,
                    fabricNameAr: fabric.nameAr,
                    fabricNameEn: fabric.nameEn,
                    meters: defaultMeters(fabric.category),
                    pricePerMeter: fabric.pricePerMeter,
                  },
                  e.currentTarget,
                )
              }
            >
              <PlusIcon size={14} />
              {t(locale, "addShort")}
            </button>
          )}
        </div>
      </div>

      <style jsx global>{`
        .product-card {
          position: relative;
          display: flex;
          flex-direction: column;
          background: var(--surface-raised);
          border: 1px solid var(--hairline);
          border-radius: var(--r-card);
          overflow: hidden;
        }
        .product-card__media { border-radius: 0; display: block; }
        .product-card__badge { position: absolute; top: 12px; inset-inline-start: 12px; }
        .product-card__stock { position: absolute; bottom: 12px; inset-inline-start: 12px; font-weight: 600; }
        .product-card__body { display: flex; flex-direction: column; gap: 6px; padding: 16px var(--card-pad) var(--card-pad); flex: 1; }
        .product-card__swatches { display: flex; align-items: center; gap: 6px; min-height: 20px; }
        .product-card__swatch {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          box-shadow: inset 0 0 0 1px var(--hairline);
        }
        .product-card__swatches .ds-label { margin-inline-start: 4px; }
        .product-card__link { color: inherit; }
        /* The whole card is the link to the fabric (one tab stop); the add button sits above it. */
        .product-card__link::after { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
        .product-card__link:hover { color: inherit; text-decoration: underline; text-underline-offset: 4px; }
        .product-card__foot .ds-btn { position: relative; z-index: 2; }
        .product-card__media img { transition: transform 500ms var(--ease-out); }
        @media (hover: hover) { .product-card:hover .product-card__media img { transform: scale(1.04); } }
        .product-card:has(.product-card__link:focus-visible) { outline: 2px solid var(--focus-ring); outline-offset: 3px; }
        .product-card__link:focus-visible { outline: none; }
        .product-card__line {
          color: var(--text-soft);
          font-size: 14px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .product-card__foot {
          margin-top: auto;
          padding-top: 10px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 8px 12px;
        }
        .product-card__foot .ds-price { white-space: nowrap; }
      `}</style>
    </article>
  );
}
