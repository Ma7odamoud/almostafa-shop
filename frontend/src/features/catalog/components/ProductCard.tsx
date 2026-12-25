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
export function fabricColors(fabric: FabricSummary, locale: "ar" | "en" = "ar"): { value: string; label: string }[] {
  const many = (fabric as FabricSummary & { colors?: { value: string; labelAr?: string; labelEn?: string }[] | string[] }).colors;
  if (Array.isArray(many) && many.length > 0) {
    return many.map((c) =>
      typeof c === "string"
        ? { value: c, label: c }
        : { value: c.value, label: (locale === "ar" ? c.labelAr : c.labelEn) ?? c.value },
    );
  }
  return [{ value: fabric.color, label: (locale === "ar" ? fabric.colorLabel?.ar : fabric.colorLabel?.en) ?? fabric.color }];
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
  const primarySrc = fabric.primaryPhoto?.src ?? fabric.photos[0]?.src ?? PLACEHOLDER;
  const primaryImage = responsiveImage(primarySrc);
  const canHoverSwap = fabric.hoverSwapEnabled !== false;
  const hoverRawSrc = canHoverSwap ? (fabric.hoverPhoto?.src ?? fabric.photos[1]?.src ?? null) : null;
  const hoverSrc = hoverRawSrc && hoverRawSrc !== primarySrc ? hoverRawSrc : null;
  const hoverImage = hoverSrc ? responsiveImage(hoverSrc) : null;
  const colors = fabricColors(fabric, locale);
  const href = `/fabrics/${fabric.id}`;
  const soldOut = isSoldOut(fabric);
  const quickMeters = defaultMeters(fabric.category);

  return (
    <article className="product-card" data-reveal="card">
      <div className="ds-media ds-ratio-4-5 product-card__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={primaryImage.src}
          srcSet={primaryImage.srcSet}
          sizes={primaryImage.srcSet ? sizes : undefined}
          alt=""
          width={800}
          height={1000}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onError={(e) => handleImageError(e, primarySrc, PLACEHOLDER)}
        />
        {hoverImage && hoverSrc && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={hoverImage.src}
            srcSet={hoverImage.srcSet}
            sizes={hoverImage.srcSet ? sizes : undefined}
            alt=""
            width={800}
            height={1000}
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            className="product-card__img--hover"
            onError={(e) => handleImageError(e, hoverSrc, primarySrc)}
          />
        )}
        <span className="ds-badge ds-badge--frost product-card__badge">{category}</span>
        {(soldOut || fabric.remainingMeters != null) && (
          <span
            className={`ds-badge product-card__stock ${soldOut ? "product-card__stock--out" : "product-card__stock--low"}`}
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
              title={isAr ? `إضافة ${quickMeters} متر للسلة` : `Add ${quickMeters} m to cart`}
              aria-label={isAr ? `أضف ${quickMeters} متر من ${name} إلى السلة` : `Add ${quickMeters} m of ${name} to cart`}
              onClick={(e) =>
                addAndShow(
                  {
                    fabricId: fabric.id,
                    fabricNameAr: fabric.nameAr,
                    fabricNameEn: fabric.nameEn,
                    meters: quickMeters,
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
    </article>
  );
}
