"use client";
import React from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import type { FabricSummary } from "@/features/catalog/types";
import { isSoldOut, stockLabel } from "@/features/catalog/stock";
import { handleImageError, responsiveImage } from "@/lib/images";

const PLACEHOLDER = "/demo/fabric-draped-placeholder.svg";
/** Card widths in the grids: 2 columns on phones, ~3 on tablets, ~280 px cards on desktop. */
const DEFAULT_SIZES = "(max-width: 600px) 50vw, (max-width: 1100px) 33vw, 280px";

interface Props {
  fabric: FabricSummary;
  /** Above-the-fold cards: load immediately with high priority (helps Largest Contentful Paint). */
  priority?: boolean;
  sizes?: string;
}

export default function FabricCard({ fabric, priority = false, sizes = DEFAULT_SIZES }: Props) {
  const { locale } = useLang();
  const [hovered, setHovered] = React.useState(false);

  const name = locale === "ar" ? fabric.nameAr : fabric.nameEn;
  const primaryPhoto = fabric.primaryPhoto ?? fabric.photos[0] ?? null;
  const primarySrc = primaryPhoto?.src ?? PLACEHOLDER;
  const primaryImage = responsiveImage(primarySrc);
  const canHoverSwap = fabric.hoverSwapEnabled !== false;
  const hoverPhoto = canHoverSwap ? (fabric.hoverPhoto ?? fabric.photos[1] ?? null) : null;
  const hoverSrc = hoverPhoto && hoverPhoto.src !== primarySrc ? hoverPhoto.src : null;
  const hoverImage = hoverSrc ? responsiveImage(hoverSrc) : null;

  const hasPrice = fabric.pricePerMeter > 0;
  const material = locale === "ar" ? fabric.materialLabel.ar : fabric.materialLabel.en;
  const pattern = locale === "ar" ? fabric.patternLabel.ar : fabric.patternLabel.en;

  return (
    <Link
      href={`/fabrics/${fabric.id}`}
      style={{ textDecoration: "none", display: "block" }}
      className="fabric-card-link"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <article
        className="fabric-card"
        style={{
          backgroundColor: "transparent",
          overflow: "hidden",
          transition: "transform 0.35s ease",
        }}
      >
        {/* Borderless Editorial Image */}
        <div
          style={{
            position: "relative",
            paddingTop: "125%",
            overflow: "hidden",
            backgroundColor: "var(--bg-card)",
            borderRadius: "var(--radius-sm)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={primaryImage.src}
            srcSet={primaryImage.srcSet}
            sizes={primaryImage.srcSet ? sizes : undefined}
            alt={primaryPhoto?.alt || name}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transition: "transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
              transform: hovered ? "scale(1.04)" : "scale(1)",
            }}
            onError={(e) => handleImageError(e, primarySrc, PLACEHOLDER)}
          />
          {hoverImage && hoverSrc && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={hoverImage.src}
              srcSet={hoverImage.srcSet}
              sizes={hoverImage.srcSet ? sizes : undefined}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: hovered ? 1 : 0,
                transition: "opacity 0.38s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)",
                transform: hovered ? "scale(1.04)" : "scale(1)",
                pointerEvents: "none",
              }}
              onError={(e) => handleImageError(e, hoverSrc, primarySrc)}
            />
          )}

          {/* Subtle Category Pill */}
          <span
            style={{
              position: "absolute",
              top: 10,
              right: locale === "ar" ? "auto" : 10,
              left: locale === "ar" ? 10 : "auto",
              background: "var(--bg)",
              color: "var(--fg)",
              fontSize: "0.65rem",
              fontWeight: 600,
              padding: "3px 8px",
              borderRadius: "2px",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              opacity: 0.92,
            }}
          >
            {locale === "ar" ? fabric.categoryLabel.ar : fabric.categoryLabel.en}
          </span>

          {/* Stock: "sold out", or the remaining metres when under 10 m */}
          {(isSoldOut(fabric) || fabric.remainingMeters != null) && (
            <span
              style={{
                position: "absolute",
                bottom: 10,
                right: locale === "ar" ? 10 : "auto",
                left: locale === "ar" ? "auto" : 10,
                background: isSoldOut(fabric) ? "var(--color-error-solid)" : "var(--bg)",
                color: isSoldOut(fabric) ? "var(--paper)" : "var(--color-warning)",
                fontSize: "0.7rem",
                fontWeight: 600,
                padding: "3px 8px",
                borderRadius: "2px",
                opacity: 0.95,
              }}
            >
              {stockLabel(fabric, locale)}
            </span>
          )}
        </div>

        {/* Clean Editorial Info */}
        <div style={{ padding: "0.75rem 0.15rem 0.25rem" }}>
          <h3
            style={{
              fontSize: "0.98rem",
              color: "var(--fg)",
              marginBottom: "0.25rem",
              fontWeight: 500,
              lineHeight: 1.35,
            }}
          >
            {name}
          </h3>
          <p
            style={{
              color: "var(--fg-muted)",
              fontSize: "0.78rem",
              marginBottom: "0.35rem",
              letterSpacing: "0.02em",
            }}
          >
            {material} · {pattern}
          </p>
          <p
            style={{
              color: "var(--price)",
              fontSize: "0.86rem",
              fontWeight: 500,
            }}
          >
            {hasPrice
              ? `${formatPrice(fabric.pricePerMeter, locale)} — ${t(locale, "pricePerMeter")}`
              : t(locale, "demoPrice")}
          </p>
        </div>
      </article>
    </Link>
  );
}
