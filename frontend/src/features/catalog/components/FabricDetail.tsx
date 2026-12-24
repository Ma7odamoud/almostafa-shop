// Single fabric view — Luxury tailoring detail page with specs, zoom, pill selectors, breadcrumbs
"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import { useCartUI } from "@/features/cart/cart-ui";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import SizeGuideModal from "@/features/catalog/components/SizeGuideModal";
import { sizeGuide } from "@/features/catalog/data/size-guide";
import type { Fabric, FabricSummary } from "@/features/catalog/types";
import ProductCard from "@/features/catalog/components/ProductCard";
import Carousel from "@/components/ui/Carousel";
import { SectionTitle } from "@/components/ui/Accent";
import NotifyMeForm from "@/features/catalog/components/NotifyMeForm";
import { isSoldOut, stockLabel } from "@/features/catalog/stock";
import { handleImageError, responsiveImage, thumbnailSrc } from "@/lib/images";
import MetersStepper from "@/components/ui/MetersStepper";
import {
  CheckIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  RulerIcon,
  XIcon,
} from "@/components/ui/Icons";

/** Only details the owner actually entered are shown — nothing is estimated. */
function getFabricSpecs(fabric: Fabric, locale: "ar" | "en") {
  const ar = locale === "ar";
  const pick = (arText: string, enText: string) => (ar ? arText || enText : enText || arText);
  const specs: { label: string; value: string }[] = [];

  const composition = pick(fabric.compositionAr, fabric.compositionEn);
  if (composition) specs.push({ label: ar ? "التركيب" : "Composition", value: composition });
  if (fabric.widthCm != null) specs.push({ label: ar ? "العرض" : "Width", value: ar ? `${fabric.widthCm} سم` : `${fabric.widthCm} cm` });
  if (fabric.weightGsm != null) specs.push({ label: ar ? "الوزن" : "Weight", value: ar ? `${fabric.weightGsm} جم/م` : `${fabric.weightGsm} g/m` });
  if (fabric.seasonLabel) specs.push({ label: ar ? "الموسم" : "Season", value: ar ? fabric.seasonLabel.ar : fabric.seasonLabel.en });
  const care = pick(fabric.careAr, fabric.careEn);
  if (care) specs.push({ label: ar ? "العناية" : "Care", value: care });

  return specs;
}

/** Initial garment: the fabric's own category when the size guide covers it. */
function initialGarment(fabric: Fabric) {
  return sizeGuide.categories.find((c) => c.key === fabric.category)?.key ?? sizeGuide.categories[0].key;
}

/**
 * Fabric page. The fabric and its similar fabrics are fetched on the server (app/fabrics/[id]/page.tsx),
 * so the photo and price are in the first HTML response.
 */
export default function FabricDetail({ fabric, similar }: { fabric: Fabric; similar: FabricSummary[] }) {
  const { locale } = useLang();
  const { addAndShow } = useCartUI();

  const [activePhoto, setActivePhoto] = useState(0);
  const [meters, setMeters] = useState(3.2);
  const [garment, setGarment] = useState(() => initialGarment(fabric));
  const [size, setSize] = useState("M / 48");
  const [sizeOpen, setSizeOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const zoomTriggerRef = useRef<HTMLButtonElement | null>(null);

  // Sync meters when garment/size changes
  useEffect(() => {
    const cat = sizeGuide.categories.find((c) => c.key === garment);
    const sizeRow = cat?.sizes.find((s) => s.size === size);
    // Intentional: re-sync local UI state when the URL / selection changes (pre-existing behaviour).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (sizeRow && sizeRow.meters > 0) setMeters(sizeRow.meters);
  }, [garment, size]);

  // Lock page scroll, listen for Escape on document, and restore focus when zoom lightbox closes.
  useEffect(() => {
    if (!zoomOpen) return;
    const triggerEl = zoomTriggerRef.current;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
      triggerEl?.focus();
    };
  }, [zoomOpen]);

  const isAr = locale === "ar";
  const name = isAr ? fabric.nameAr : fabric.nameEn;
  const desc = isAr ? fabric.descriptionAr : fabric.descriptionEn;
  const hasPrice = fabric.pricePerMeter > 0;
  const soldOut = isSoldOut(fabric);
  const totalPrice = hasPrice ? formatPrice(fabric.pricePerMeter * meters, locale) : null;
  const activeCat = sizeGuide.categories.find((c) => c.key === garment) ?? sizeGuide.categories[0];
  const specs = getFabricSpecs(fabric, locale);
  const currentImgSrc = fabric.photos[activePhoto]?.src ?? "/demo/fabric-draped-placeholder.svg";
  const mainImage = responsiveImage(currentImgSrc);

  function handleAddToCart(e: React.MouseEvent<HTMLButtonElement>) {
    if (!fabric) return;
    addAndShow({
      fabricId: fabric.id,
      fabricNameAr: fabric.nameAr,
      fabricNameEn: fabric.nameEn,
      meters,
      pricePerMeter: fabric.pricePerMeter,
    }, e.currentTarget);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  }

  const tags = [
    isAr ? fabric.categoryLabel.ar : fabric.categoryLabel.en,
    isAr ? fabric.materialLabel.ar : fabric.materialLabel.en,
    isAr ? fabric.patternLabel.ar : fabric.patternLabel.en,
    isAr ? fabric.colorLabel.ar : fabric.colorLabel.en,
  ];
  const enter = (i: number) => ({ "--i": i } as React.CSSProperties);

  return (
    <div className={`ds-page fabric${!soldOut ? " fabric--has-bar" : ""}`}>
      <div className="ds-container">
        {/* Breadcrumbs */}
        <nav aria-label={isAr ? "مسار التنقل" : "Breadcrumb"} className="fabric__crumbs ds-enter" style={enter(0)}>
          <Link href="/" className="ds-link">{t(locale, "home")}</Link>
          <span aria-hidden="true">/</span>
          <Link href="/fabrics" className="ds-link">{t(locale, "fabrics")}</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/fabrics?category=${fabric.category}`} className="ds-link">
            {isAr ? fabric.categoryLabel.ar : fabric.categoryLabel.en}
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="fabric__crumb-current">{name}</span>
        </nav>

        <div className="fabric__grid">
          {/* ── Photos + Zoom ── */}
          <div className="fabric__gallery ds-enter" style={enter(1)}>
            <button
              ref={zoomTriggerRef}
              type="button"
              className="ds-media fabric__main"
              onClick={() => setZoomOpen(true)}
              aria-label={isAr ? "تكبير صورة القماش" : "Zoom fabric photo"}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={currentImgSrc}
                src={mainImage.src}
                srcSet={mainImage.srcSet}
                sizes={mainImage.srcSet ? "(max-width: 899px) 100vw, 600px" : undefined}
                alt={fabric.photos[activePhoto]?.alt ?? name}
                className="fabric__main-img"
                // The main photo is the page's largest element: fetch it first.
                fetchPriority="high"
                decoding="async"
                onError={(e) => handleImageError(e, currentImgSrc,
                    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='500' viewBox='0 0 400 500'%3E%3Crect fill='%23080C14' width='400' height='500'/%3E%3Ctext x='50%25' y='50%25' fill='%23D6D0BC' text-anchor='middle' dy='.35em' font-size='16' font-family='serif'%3EAl-Mostafa%3C/text%3E%3C/svg%3E")}
              />
              <span className="ds-badge ds-frost-img fabric__zoom-cue" aria-hidden="true">
                <MagnifyingGlassIcon size={14} />
                <span>{isAr ? "تكبير" : "Zoom"}</span>
              </span>
            </button>

            {fabric.photos.length > 1 && (
              <div className="fabric__thumbs" role="group" aria-label={isAr ? "صور القماش" : "Fabric photos"}>
                {fabric.photos.map((ph, i) => (
                  <button
                    key={i}
                    type="button"
                    className="fabric__thumb"
                    aria-pressed={i === activePhoto}
                    aria-label={`${isAr ? "صورة" : "Photo"} ${i + 1}`}
                    onClick={() => setActivePhoto(i)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailSrc(ph.src)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.target as HTMLImageElement;
                        if (img.src.endsWith(ph.src)) img.style.opacity = "0.3";
                        else img.src = ph.src;
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Info panel ── */}
          <div className="fabric__info">
            <p className="ds-label fabric__meta-line ds-enter" style={enter(2)}>
              {tags.filter(Boolean).join(" · ")}
            </p>
            <h1 className="ds-page-title fabric__title ds-enter" style={enter(3)}>{name}</h1>

            <div className="fabric__price-row ds-enter" style={enter(4)}>
              <div>
                <p className="ds-label fabric__muted">{t(locale, "pricePerMeter")}</p>
                <p className="ds-price fabric__price">
                  {hasPrice ? formatPrice(fabric.pricePerMeter, locale) : t(locale, "demoPrice")}
                </p>
              </div>
              <span
                className="ds-badge ds-badge--frost fabric__stock"
                style={{
                  color: soldOut ? "var(--color-error)" : fabric.remainingMeters != null ? "var(--color-warning)" : undefined,
                  fontWeight: soldOut ? 600 : undefined,
                }}
              >
                {stockLabel(fabric, locale)}
              </span>
            </div>

            {desc && <p className="ds-body fabric__desc ds-enter" style={enter(5)}>{desc}</p>}

            {/* Specifications (hidden when none were entered) */}
            {specs.length > 0 && (
              <dl className="ds-card fabric__specs ds-enter" style={enter(6)}>
                {specs.map((spec) => (
                  <div key={spec.label}>
                    <dt className="ds-label fabric__muted">{spec.label}</dt>
                    <dd>{spec.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {/* ── Quantity helper ── */}
            <section className="ds-card fabric__qty ds-enter" style={enter(6)} aria-labelledby="qty-title">
              <div className="fabric__qty-head">
                <h2 id="qty-title" className="ds-card-title">{t(locale, "howMuch")}</h2>
                <button type="button" className="ds-link fabric__guide-btn" onClick={() => setSizeOpen(true)} aria-haspopup="dialog">
                  <RulerIcon size={16} />
                  <span>{t(locale, "sizeGuide")}</span>
                </button>
              </div>

              <div className="ds-field">
                <span className="ds-field-label" id="garment-label">{t(locale, "garmentUse")}</span>
                <div className="ds-tabs ds-tabs--chips fabric__pills" role="group" aria-labelledby="garment-label">
                  {sizeGuide.categories.map((c) => (
                    <button key={c.key} type="button" className="ds-tab" aria-pressed={garment === c.key} onClick={() => setGarment(c.key)}>
                      {isAr ? c.labelAr : c.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ds-field">
                <span className="ds-field-label" id="size-label">{t(locale, "chooseSize")}</span>
                <div className="ds-tabs ds-tabs--chips fabric__pills" role="group" aria-labelledby="size-label" key={garment}>
                  {activeCat.sizes.map((s) => (
                    <button key={s.size} type="button" className="ds-tab" aria-pressed={size === s.size} onClick={() => setSize(s.size)}>
                      {s.size}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ds-field">
                <span className="ds-field-label" id="meters-label">{t(locale, "metersQty")}</span>
                <div className="fabric__stepper-row">
                  <MetersStepper
                    value={meters}
                    onChange={setMeters}
                    locale={locale}
                    ariaLabelledBy="meters-label"
                  />
                  <span className="ds-field-hint">{t(locale, "minCut")}</span>
                </div>
              </div>

              <div className="fabric__total">
                <span>{t(locale, "totalPrice")}</span>
                <span className="ds-price">{totalPrice ? totalPrice : t(locale, "demoPrice")}</span>
              </div>

              <div className="fabric__ctas">
                {soldOut ? (
                  <NotifyMeForm fabricId={fabric.id} locale={locale} />
                ) : (
                  <button type="button" onClick={handleAddToCart} className={`ds-btn ds-btn--action fabric__add${added ? " is-added" : ""}`}>
                    {added ? <CheckIcon size={18} /> : <PlusIcon size={16} />}
                    <span>{added ? (isAr ? "أُضيف للسلة" : "Added to Cart") : t(locale, "addToCart")}</span>
                  </button>
                )}
                <Link href={`/contact?type=tailoring&fabric=${encodeURIComponent(name)}`} className="ds-btn ds-btn--ghost fabric__inquiry">
                  {isAr ? "اطلب تفصيل أو استفسر عن السعر" : "Request Tailoring or Price Inquiry"}
                </Link>
              </div>
            </section>
          </div>
        </div>

        {/* ── Similar fabrics (one indexed query on the server; nothing extra is fetched) ── */}
        {similar.length > 0 && (
          <section className="ds-section" aria-labelledby="similar-heading">
            <div className="ds-section-head">
              <SectionTitle id="similar-heading" lines={isAr ? ["أقمشة", "*مشابهة*"] : ["Similar", "*fabrics*"]} />
            </div>
            <Carousel
              rtl={isAr}
              trackClassName="ds-track--products"
              prevLabel={isAr ? "القماش السابق" : "Previous fabric"}
              nextLabel={isAr ? "القماش التالي" : "Next fabric"}
              ariaLabel={isAr ? "أقمشة مشابهة" : "Similar fabrics"}
            >
              {similar.map((f) => (
                <ProductCard key={f.id} fabric={f} />
              ))}
            </Carousel>
          </section>
        )}
      </div>

      {/* Sticky mobile action bar (thumb zone on <900px) */}
      {!soldOut && (
        <div className="fabric__mobile-bar ds-frost" role="region" aria-label={isAr ? "ملخص الإضافة للسلة" : "Add to cart summary"}>
          <div className="fabric__mobile-meta">
            <span className="ds-label fabric__muted">
              {meters} {t(locale, "meters")}
            </span>
            <span className="ds-price fabric__mobile-price">
              {totalPrice ? totalPrice : t(locale, "demoPrice")}
            </span>
          </div>
          <button type="button" onClick={handleAddToCart} className={`ds-btn ds-btn--action fabric__mobile-add${added ? " is-added" : ""}`}>
            {added ? <CheckIcon size={16} /> : <PlusIcon size={15} />}
            <span>{added ? (isAr ? "أُضيف للسلة" : "Added") : t(locale, "addToCart")}</span>
          </button>
        </div>
      )}

      {/* Size Guide Modal */}
      <SizeGuideModal open={sizeOpen} onClose={() => setSizeOpen(false)} />

      {/* Zoom Lightbox */}
      {zoomOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "عرض مكبر للقماش" : "Zoomed fabric view"}
          onClick={() => setZoomOpen(false)}
          className="fabric__lightbox"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label={t(locale, "close")}
            className="ds-icon-btn ds-frost-img fabric__lightbox-close"
            autoFocus
          >
            <XIcon size={22} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={currentImgSrc} alt={name} onClick={(e) => e.stopPropagation()} />
        </div>
      )}

      <style jsx global>{`
        .fabric__crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font-size: 14px; color: var(--text-soft); padding-block: 16px 24px; }
        .fabric__crumbs .ds-link { color: var(--text-soft); min-height: 44px; min-width: 44px; justify-content: center; display: inline-flex; align-items: center; }
        .fabric__crumb-current { color: var(--text-strong); font-weight: var(--w-medium); }
        .fabric__grid { display: grid; gap: 32px; align-items: start; }
        @media (min-width: 900px) {
          .fabric__grid { grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 56px; }
          .fabric__gallery { position: sticky; top: calc(var(--nav-h) + var(--nav-top) + 24px); }
        }
        @media (max-width: 899px) {
          .fabric--has-bar { padding-bottom: 104px; }
        }
        .fabric__gallery { display: flex; flex-direction: column; gap: 12px; }
        .fabric__main {
          position: relative;
          display: block;
          width: 100%;
          aspect-ratio: 4 / 5;
          padding: 0;
          border: 0;
          border-radius: var(--r-panel);
          overflow: hidden;
          cursor: zoom-in;
          background: var(--surface-raised);
        }
        .fabric__main-img { width: 100%; height: 100%; object-fit: cover; transition: transform 500ms var(--ease-out); animation: ds-fade-in var(--d-state) var(--ease-out) both; }
        @keyframes ds-fade-in { from { opacity: 0; } to { opacity: 1; } }
        @media (hover: hover) { .fabric__main:hover .fabric__main-img { transform: scale(1.04); } }
        .fabric__main:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 3px; }
        .fabric__zoom-cue { position: absolute; bottom: 16px; inset-inline-end: 16px; gap: 6px; min-height: 32px; padding: 0 12px; }
        .fabric__thumbs { display: flex; gap: 8px; overflow-x: auto; scrollbar-width: none; }
        .fabric__thumbs::-webkit-scrollbar { display: none; }
        .fabric__thumb {
          flex-shrink: 0;
          width: 72px;
          height: 90px;
          padding: 0;
          border-radius: var(--r-small);
          overflow: hidden;
          border: 0;
          background: var(--surface-raised);
          cursor: pointer;
          opacity: 0.55;
          transition: opacity var(--d-state) var(--ease-in-out);
        }
        .fabric__thumb[aria-pressed="true"] { opacity: 1; box-shadow: 0 0 0 2px var(--text-strong); }
        .fabric__thumb img { width: 100%; height: 100%; object-fit: cover; }
        .fabric__info { display: flex; flex-direction: column; gap: 20px; }
        .fabric__meta-line { margin: 0; color: var(--text-soft); letter-spacing: 0.04em; }
        .fabric__title { margin: 0; }
        .fabric__muted { color: var(--text-soft); }
        .fabric__price-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
        .fabric__price { font-size: 26px; margin-top: 4px; }
        .fabric__stock { min-height: 32px; padding: 0 14px; }
        .fabric__desc { color: var(--text); line-height: 1.75; }
        .fabric__specs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin: 0; }
        .fabric__specs dd { margin: 4px 0 0; color: var(--text-strong); font-size: 15px; font-weight: var(--w-medium); }
        .fabric__qty { display: flex; flex-direction: column; gap: 20px; }
        .fabric__qty-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
        .fabric__guide-btn { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; background: none; border: 0; color: var(--text-strong); font-size: 14px; white-space: nowrap; cursor: pointer; }
        .fabric__pills { flex-wrap: wrap; align-self: flex-start; max-width: 100%; }
        .fabric__pills .ds-tab { animation: ds-rise var(--d-state) var(--ease-out) both; --rise: 6px; }
        .fabric__stepper-row { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
        .fabric__total { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding-top: 16px; border-top: 1px solid var(--hairline); color: var(--text); font-size: 15px; }
        .fabric__total .ds-price { font-size: 22px; }
        .fabric__ctas { display: flex; flex-direction: column; gap: 8px; }
        .fabric__add, .fabric__inquiry { width: 100%; min-height: 52px; text-align: center; }
        .fabric__add.is-added,
        .fabric__mobile-add.is-added {
          background: var(--color-success);
          color: var(--paper);
          border-color: var(--color-success);
        }
        .fabric__mobile-bar {
          display: none;
        }
        @media (max-width: 899px) {
          .fabric__mobile-bar {
            position: fixed;
            inset-inline: 12px;
            bottom: max(12px, env(safe-area-inset-bottom));
            z-index: 900;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 10px 14px;
            border-radius: var(--r-pill);
            box-shadow: var(--shadow-float);
          }
          .fabric__mobile-meta {
            display: flex;
            flex-direction: column;
            gap: 2px;
            min-width: 0;
            padding-inline-start: 6px;
          }
          .fabric__mobile-price { font-size: 16px; }
          .fabric__mobile-add { min-height: 44px; padding-inline: 20px; flex-shrink: 0; }
        }
        @keyframes ds-zoom-rise { from { transform: translate3d(0, 14px, 0) scale(0.98); } to { transform: none; } }
        .fabric__lightbox {
          position: fixed;
          inset: 0;
          z-index: 2500;
          isolation: isolate;
          background: var(--scrim-strong);
          -webkit-backdrop-filter: blur(8px);
          backdrop-filter: blur(8px);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          cursor: zoom-out;
          animation: ds-fade-in var(--d-state) var(--ease-out) both;
        }
        .fabric__lightbox img { max-width: 92vw; max-height: 88vh; max-height: 88svh; object-fit: contain; border-radius: var(--r-card); cursor: default; animation: ds-zoom-rise var(--d-reveal) var(--ease-out) both; }
        .fabric__lightbox-close { position: absolute; top: 20px; inset-inline-end: 20px; color: var(--paper); }
        .fabric__lightbox :focus-visible { outline-color: var(--paper); }
        @media (prefers-reduced-motion: reduce) {
          .fabric__main-img, .fabric__lightbox, .fabric__lightbox img, .fabric__pills .ds-tab { animation: none; }
          .fabric__main-img, .fabric__thumb { transition: none; }
        }
      `}</style>
    </div>
  );
}
