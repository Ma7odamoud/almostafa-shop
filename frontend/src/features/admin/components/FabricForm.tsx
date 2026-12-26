"use client";
import React, { useState, useRef, useEffect } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { formatPrice } from "@/lib/format";
import { adminService, type AdminFabric, type SystemFabric } from "@/features/admin/services/admin";
import { errorMessage, ApiError } from "@/lib/api/errors";
import { UploadIcon } from "@/components/ui/Icons";

type PhotoItem = { src: string; alt: string };

const SEASONS = [
  { value: "all-season", ar: "طوال العام", en: "All Seasons" },
  { value: "spring-summer", ar: "ربيعي / صيفي", en: "Spring / Summer" },
  { value: "autumn-winter", ar: "خريفي / شتوي", en: "Autumn / Winter" },
];

const PATTERNS = [
  { value: "plain", ar: "سادة", en: "Plain" },
  { value: "checks", ar: "مربعات", en: "Checks" },
  { value: "stripes", ar: "خطوط", en: "Stripes" },
  { value: "other", ar: "أنماط أخرى", en: "Other Patterns" },
];

function toNumberOrNull(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}

interface Props {
  fabric: AdminFabric;
  onCancel: () => void;
  onSaved: () => void;
}

export default function FabricForm({ fabric, onCancel, onSaved }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";

  const initialPrimary: PhotoItem | null = fabric.primaryPhoto ?? fabric.photos[0] ?? null;
  const initialHover: PhotoItem | null = fabric.hoverPhoto ?? null;
  const initialExtraGallery: PhotoItem[] = fabric.photos.filter(
    (p, idx) => !(idx === 0 && initialPrimary && p.src === initialPrimary.src),
  );

  const [nameAr, setNameAr] = useState(fabric.nameAr);
  const [nameEn, setNameEn] = useState(fabric.nameEn);
  const [descriptionAr, setDescriptionAr] = useState(fabric.descriptionAr);
  const [descriptionEn, setDescriptionEn] = useState(fabric.descriptionEn);
  const [color, setColor] = useState(fabric.color);
  const [colorLabel, setColorLabel] = useState(fabric.colorLabel);
  const [material, setMaterial] = useState(fabric.material);
  const [materialLabel, setMaterialLabel] = useState(fabric.materialLabel);
  const [pattern, setPattern] = useState(fabric.pattern);
  const [compositionAr, setCompositionAr] = useState(fabric.compositionAr);
  const [compositionEn, setCompositionEn] = useState(fabric.compositionEn);
  const [widthCm, setWidthCm] = useState<number | null>(fabric.widthCm);
  const [weightGsm, setWeightGsm] = useState<number | null>(fabric.weightGsm);
  const [season, setSeason] = useState<string | null>(fabric.season);
  const [careAr, setCareAr] = useState(fabric.careAr);
  const [careEn, setCareEn] = useState(fabric.careEn);
  const [websitePriceInput, setWebsitePriceInput] = useState<string>(
    fabric.websitePricePerMeter != null ? String(fabric.websitePricePerMeter) : "",
  );

  const [primaryPhoto, setPrimaryPhoto] = useState<PhotoItem | null>(initialPrimary);
  const [hoverPhoto, setHoverPhoto] = useState<PhotoItem | null>(initialHover);
  const [hoverSwapEnabled, setHoverSwapEnabled] = useState<boolean>(fabric.hoverSwapEnabled ?? true);
  const [extraPhotos, setExtraPhotos] = useState<PhotoItem[]>(initialExtraGallery);
  const [previewHovered, setPreviewHovered] = useState(false);

  const [system, setSystem] = useState(fabric.system);
  const [linkSearch, setLinkSearch] = useState("");
  const [candidates, setCandidates] = useState<SystemFabric[]>([]);
  const [linking, setLinking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<"primary" | "hover" | "gallery" | null>(null);
  const [error, setError] = useState("");

  const primaryInputRef = useRef<HTMLInputElement>(null);
  const hoverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      adminService
        .listSystemFabrics(linkSearch || undefined)
        .then((list) => {
          if (!cancelled) setCandidates(list);
        })
        .catch(() => {
          if (!cancelled) setCandidates([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [linkSearch]);

  async function handleUpload(slot: "primary" | "hover" | "gallery", file: File | undefined) {
    if (!file) return;
    setError("");
    setUploadingSlot(slot);
    try {
      const { url } = await adminService.uploadImage(file);
      const item: PhotoItem = { src: url, alt: file.name };
      if (slot === "primary") setPrimaryPhoto(item);
      else if (slot === "hover") setHoverPhoto(item);
      else setExtraPhotos((prev) => [...prev, item]);
    } catch (err) {
      setError(errorMessage(err, locale));
    } finally {
      setUploadingSlot(null);
      if (primaryInputRef.current) primaryInputRef.current.value = "";
      if (hoverInputRef.current) hoverInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  }

  async function link(systemFabricId: number | null) {
    if (
      systemFabricId === null &&
      !confirm(
        isAr
          ? "فصل هذا القماش عن نظام المحل؟ سيختفي من الموقع."
          : "Unlink this fabric from the shop system? It will disappear from the website.",
      )
    ) {
      return;
    }
    setError("");
    setLinking(true);
    try {
      const updated = await adminService.link(fabric.id, systemFabricId);
      setSystem(updated.system);
    } catch (err) {
      setError(errorMessage(err, locale));
    } finally {
      setLinking(false);
    }
  }

  const parsedWebsitePrice = websitePriceInput.trim() === "" ? null : Number(websitePriceInput);
  const hasValidWebsitePrice =
    parsedWebsitePrice !== null && Number.isFinite(parsedWebsitePrice) && parsedWebsitePrice >= 0;
  const effectivePrice = hasValidWebsitePrice ? parsedWebsitePrice : (system?.pricePerMeter ?? 0);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!nameEn.trim() && !nameAr.trim()) {
      setError(isAr ? "يرجى إدخال اسم القماش بالعربية أو الإنجليزية." : "Please provide at least a name in English or Arabic.");
      return;
    }
    if (
      parsedWebsitePrice !== null &&
      (!Number.isFinite(parsedWebsitePrice) || parsedWebsitePrice < 0 || parsedWebsitePrice > 1_000_000)
    ) {
      setError(
        isAr
          ? "يرجى إدخال سعر موقع صحيح بين 0 و 1,000,000 جنيه."
          : "Please enter a valid website price between 0 and 1,000,000 EGP.",
      );
      return;
    }
    setSaving(true);
    const photos: PhotoItem[] = [...(primaryPhoto ? [primaryPhoto] : []), ...extraPhotos];
    try {
      await adminService.updateDisplay(fabric.id, {
        nameAr,
        nameEn,
        descriptionAr,
        descriptionEn,
        color,
        colorLabel,
        material,
        materialLabel,
        pattern,
        photos,
        primaryPhoto,
        hoverPhoto,
        hoverSwapEnabled,
        compositionAr,
        compositionEn,
        widthCm,
        weightGsm,
        season,
        careAr,
        careEn,
        websitePricePerMeter: parsedWebsitePrice,
      });
      onSaved();
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? Object.values(err.fieldErrors).flat() : [];
      setError(fieldErrors.length > 0 ? fieldErrors.join(" ") : errorMessage(err, locale));
    } finally {
      setSaving(false);
    }
  }

  const displayName = (isAr ? nameAr : nameEn) || nameAr || nameEn;
  const activePreviewSrc =
    previewHovered && hoverSwapEnabled && hoverPhoto ? hoverPhoto.src : primaryPhoto?.src ?? null;

  return (
    <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Top Page Header */}
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">
            {isAr ? `تعديل القماش والصور: ${displayName}` : `Edit Fabric & Photos: ${displayName}`}
          </h1>
          <p className="adm-page-sub">
            {isAr
              ? `الأقمشة والمخزون › تعديل العرض والصور • ${system ? `مرتبط بنظام المحل (${system.sku})` : "غير مرتبط بنظام المحل"}`
              : `Fabrics & Inventory › Edit Display & Photos • ${system ? `Linked (${system.sku})` : "Not linked"}`}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" onClick={onCancel} className="adm-pill-btn">
            {isAr ? "إلغاء" : "Cancel"}
          </button>
          <button type="submit" disabled={saving} className="adm-pill-btn adm-pill-btn--primary">
            {saving ? (isAr ? "جارٍ الحفظ..." : "Saving...") : (isAr ? "حفظ التعديلات" : "Save Changes")}
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="adm-login__error-box" style={{ marginBottom: 0 }}>
          <span>{error}</span>
        </div>
      )}

      {/* Primary + Hover Photo Card */}
      <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, color: "var(--fg)", marginBottom: 4 }}>
              {isAr ? "صور القماش على الموقع (الصورة الأساسية + صورة التمرير)" : "Website Fabric Photos (Primary + Hover)"}
            </h2>
            <p style={{ fontSize: 13, color: "var(--fg-muted)" }}>
              {isAr
                ? "تظهر الصورة الأساسية في بطاقة القماش، وتتبدل تلقائياً إلى صورة التمرير عند وقوف العميل بالماوس عليها."
                : "The Primary Photo appears by default on storefront cards and swaps smoothly to the Hover Photo on mouse hover."}
            </p>
          </div>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "8px 14px",
              borderRadius: 999,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg)",
            }}
          >
            <span style={{ fontSize: 13, color: "var(--fg)", fontWeight: 500 }}>
              {isAr ? "تفعيل التبديل عند التمرير" : "Enable Hover Swap"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={hoverSwapEnabled}
              data-checked={hoverSwapEnabled}
              onClick={() => setHoverSwapEnabled((v) => !v)}
              className="adm-switch"
              aria-label={isAr ? "تفعيل التبديل عند التمرير" : "Enable hover swap"}
            >
              <span className="adm-switch__thumb" />
            </button>
          </div>
        </div>

        {/* 3-Column Photo Grid */}
        <div className="adm-photo-grid">
          {/* Slot 1: Primary Photo */}
          <div className="adm-photo-slot">
            <div className="adm-photo-frame">
              <span className="adm-photo-frame__badge adm-pill-btn adm-pill-btn--primary adm-pill-btn--sm" style={{ pointerEvents: "none", minHeight: 26, fontSize: 11.5 }}>
                {isAr ? "الصورة الأساسية" : "Primary Photo"}
              </span>
              {primaryPhoto ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={primaryPhoto.src} alt={primaryPhoto.alt || displayName} />
              ) : (
                <span style={{ fontSize: 13, color: "var(--fg-muted)", padding: 16, textAlign: "center" }}>
                  {isAr ? "صورة القماش المنسدل (الأساسية)" : "Draped fabric image (Primary)"}
                </span>
              )}
            </div>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--fg)", marginBottom: 4 }}>
                {isAr ? "الصورة الأساسية" : "Primary Photo"}
              </div>
              <p style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.55 }}>
                {isAr
                  ? "الصورة الرئيسية التي تظهر أولاً في صفحة الأقمشة والسلة — مقاس مفضل 800×1000"
                  : "Main photo shown first in the catalog & cart — recommended 800×1000."}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
              <input
                ref={primaryInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleUpload("primary", e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploadingSlot !== null}
                onClick={() => primaryInputRef.current?.click()}
                className="adm-pill-btn adm-pill-btn--sm"
                style={{ flex: 1 }}
              >
                <UploadIcon size={15} />
                <span>
                  {uploadingSlot === "primary"
                    ? (isAr ? "جارٍ الرفع..." : "Uploading...")
                    : (isAr ? "تغيير الصورة الأساسية" : "Upload Primary")}
                </span>
              </button>
              {primaryPhoto && (
                <button
                  type="button"
                  onClick={() => setPrimaryPhoto(null)}
                  className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--danger"
                >
                  {isAr ? "حذف" : "Remove"}
                </button>
              )}
            </div>
          </div>

          {/* Slot 2: Hover Photo */}
          <div className="adm-photo-slot">
            <div className="adm-photo-frame">
              <span className="adm-photo-frame__badge adm-status adm-status--warning">
                {isAr ? "عند التمرير" : "On Hover"}
              </span>
              {hoverPhoto ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={hoverPhoto.src} alt={hoverPhoto.alt || displayName} />
              ) : (
                <span style={{ fontSize: 13, color: "var(--fg-muted)", padding: 16, textAlign: "center" }}>
                  {isAr ? "صورة مقرّبة أو على المانيكان" : "Close-up or mannequin hover photo"}
                </span>
              )}
            </div>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--fg)", marginBottom: 4 }}>
                {isAr ? "صورة عند التمرير" : "Hover Photo"}
              </div>
              <p style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.55 }}>
                {isAr
                  ? "تظهر عند الوقوف بالماوس على بطاقة القماش — يفضل صورة على المانيكان أو تفاصيل النسيج"
                  : "Shown when hovering over the fabric card — mannequin or texture close-up works best."}
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: "auto" }}>
              <input
                ref={hoverInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => handleUpload("hover", e.target.files?.[0])}
              />
              <button
                type="button"
                disabled={uploadingSlot !== null}
                onClick={() => hoverInputRef.current?.click()}
                className="adm-pill-btn adm-pill-btn--sm"
                style={{ flex: 1 }}
              >
                <UploadIcon size={15} />
                <span>
                  {uploadingSlot === "hover"
                    ? (isAr ? "جارٍ الرفع..." : "Uploading...")
                    : (isAr ? "تغيير صورة التمرير" : "Upload Hover")}
                </span>
              </button>
              {hoverPhoto && (
                <button
                  type="button"
                  onClick={() => setHoverPhoto(null)}
                  className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--danger"
                >
                  {isAr ? "حذف" : "Remove"}
                </button>
              )}
            </div>
          </div>

          {/* Slot 3: Live Storefront Preview */}
          <div className="adm-photo-slot">
            <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)" }}>
              {isAr ? "معاينة سريعة في المتجر" : "Live Storefront Preview"}
            </div>
            <div className="adm-live-preview-pair">
              <div className="adm-live-preview-box">
                {primaryPhoto ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={primaryPhoto.src} alt="" />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "var(--fg-muted)" }}>
                    —
                  </div>
                )}
                <span className="adm-live-preview-box__label">{isAr ? "العادي" : "Default"}</span>
              </div>

              <div
                className="adm-live-preview-box"
                onMouseEnter={() => setPreviewHovered(true)}
                onMouseLeave={() => setPreviewHovered(false)}
                title={isAr ? "مرر الماوس لتجربة التبديل" : "Hover to test swap"}
              >
                {hoverSwapEnabled && hoverPhoto ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={activePreviewSrc ?? hoverPhoto.src} alt="" />
                ) : primaryPhoto ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={primaryPhoto.src} alt="" style={{ opacity: 0.7 }} />
                ) : (
                  <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "var(--fg-muted)" }}>
                    —
                  </div>
                )}
                <span className="adm-live-preview-box__label">{isAr ? "عند التمرير" : "Hover"}</span>
              </div>
            </div>

            <div style={{ marginTop: 4 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>{displayName}</div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 3 }}>
                {effectivePrice > 0
                  ? `${formatPrice(effectivePrice, locale)} / ${isAr ? "متر" : "m"}`
                  : (isAr ? "السعر عند الاستفسار" : "Price on inquiry")}
                {" • "}
                {system?.typeName || (isAr ? "أقمشة" : "Fabric")}
                {" • "}
                {isAr ? materialLabel.ar || material : materialLabel.en || material}
              </div>
            </div>
          </div>
        </div>

        {/* Additional Gallery Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            padding: "12px 16px",
            borderRadius: 14,
            background: "var(--bg)",
            border: "1px solid var(--border-subtle)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, color: "var(--fg-muted)" }}>
              {isAr
                ? `صور المعرض الإضافية (تظهر داخل صفحة تفاصيل القماش): ${extraPhotos.length} صورة مرفوعة`
                : `Additional gallery photos (product detail page): ${extraPhotos.length} uploaded`}
            </span>
            {extraPhotos.map((ph, idx) => (
              <div key={`${ph.src}-${idx}`} style={{ position: "relative", width: 44, height: 54 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={ph.src}
                  alt={ph.alt}
                  style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 8, border: "1px solid var(--border-subtle)" }}
                />
                <button
                  type="button"
                  onClick={() => setExtraPhotos((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label={isAr ? "حذف الصورة" : "Remove photo"}
                  style={{
                    position: "absolute",
                    top: -6,
                    insetInlineEnd: -6,
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    border: 0,
                    background: "var(--color-error-solid)",
                    color: "var(--paper)",
                    fontSize: 10,
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          <div>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => handleUpload("gallery", e.target.files?.[0])}
            />
            <button
              type="button"
              disabled={uploadingSlot !== null}
              onClick={() => galleryInputRef.current?.click()}
              className="adm-pill-btn adm-pill-btn--sm"
            >
              {uploadingSlot === "gallery"
                ? (isAr ? "جارٍ الرفع..." : "Uploading...")
                : (isAr ? "+ إضافة صورة للمعرض الإضافي" : "+ Add Gallery Photo")}
            </button>
          </div>
        </div>
      </section>

      {/* Bottom 2-Column Details */}
      <div className="adm-form-2col">
        {/* Display Names, Descriptions & Specs */}
        <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "الاسم والوصف المعروض للعملاء" : "Customer-Facing Display Details"}
          </h2>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "الاسم بالعربية" : "Arabic Name"}</label>
              <input className="adm-input" dir="rtl" value={nameAr} onChange={(e) => setNameAr(e.target.value)} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "الاسم بالإنجليزية" : "English Name"}</label>
              <input className="adm-input" dir="ltr" value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
            </div>
          </div>

          <div
            style={{
              padding: "12px 14px",
              borderRadius: 12,
              border: "1px solid var(--border-subtle)",
              background: "var(--bg)",
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <label className="adm-label" style={{ marginBottom: 0 }}>
                {isAr ? "سعر الموقع / متر (جنيه)" : "Website Price / m (EGP)"}
              </label>
              {websitePriceInput.trim() !== "" && (
                <button
                  type="button"
                  onClick={() => setWebsitePriceInput("")}
                  className="adm-pill-btn adm-pill-btn--sm"
                  style={{ minHeight: 28, padding: "4px 10px", fontSize: 12 }}
                >
                  {isAr ? "استعادة سعر نظام المحل" : "Use shop system price"}
                </button>
              )}
            </div>
            <input
              type="number"
              min={0}
              max={1000000}
              step="any"
              dir="ltr"
              className="adm-input"
              placeholder={
                system && system.pricePerMeter > 0
                  ? isAr
                    ? `${system.pricePerMeter} (سعر نظام المحل الافتراضي)`
                    : `${system.pricePerMeter} (default shop system price)`
                  : isAr
                    ? "أدخل السعر بالجنيه أو اتركه فارغاً"
                    : "Enter price in EGP or leave empty"
              }
              value={websitePriceInput}
              onChange={(e) => setWebsitePriceInput(e.target.value)}
            />
            <p style={{ fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.5, margin: 0 }}>
              {hasValidWebsitePrice
                ? parsedWebsitePrice === 0
                  ? isAr
                    ? "سيظهر للعملاء على الموقع «السعر عند الاستفسار» بدلاً من سعر نظام المحل."
                    : "Storefront customers will see 'Price on inquiry' instead of the shop system price."
                  : isAr
                    ? `السعر المعروض على الموقع والطلبات: ${formatPrice(parsedWebsitePrice!, locale)} / متر (لا يتأثر بمزامنة نظام المحل).`
                    : `Active website & order price: ${formatPrice(parsedWebsitePrice!, locale)} / m (preserved across shop system syncs).`
                : system && system.pricePerMeter > 0
                  ? isAr
                    ? `يُستخدم حالياً سعر نظام المحل (${formatPrice(system.pricePerMeter, locale)} / متر). اكتب سعراً هنا لتعديله على الموقع فقط.`
                    : `Currently using the shop system price (${formatPrice(system.pricePerMeter, locale)} / m). Enter a value here to override it on the website.`
                  : isAr
                    ? "لا يوجد سعر مسجل في نظام المحل. اكتب سعراً هنا ليظهر للعملاء على الموقع."
                    : "No price is set in the shop system. Enter a price here to display it on the website."}
            </p>
          </div>

          <div>
            <label className="adm-label">{isAr ? "الوصف بالعربية" : "Arabic Description"}</label>
            <textarea className="adm-textarea" dir="rtl" value={descriptionAr} onChange={(e) => setDescriptionAr(e.target.value)} />
          </div>
          <div>
            <label className="adm-label">{isAr ? "الوصف بالإنجليزية" : "English Description"}</label>
            <textarea className="adm-textarea" dir="ltr" value={descriptionEn} onChange={(e) => setDescriptionEn(e.target.value)} />
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "كود اللون" : "Color Code"}</label>
              <input className="adm-input" dir="ltr" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "كود الخامة" : "Material Code"}</label>
              <input className="adm-input" dir="ltr" value={material} onChange={(e) => setMaterial(e.target.value)} />
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "اسم اللون (عربي)" : "Color Label (AR)"}</label>
              <input className="adm-input" dir="rtl" value={colorLabel.ar} onChange={(e) => setColorLabel({ ...colorLabel, ar: e.target.value })} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "اسم اللون (إنجليزي)" : "Color Label (EN)"}</label>
              <input className="adm-input" dir="ltr" value={colorLabel.en} onChange={(e) => setColorLabel({ ...colorLabel, en: e.target.value })} />
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "اسم الخامة (عربي)" : "Material Label (AR)"}</label>
              <input className="adm-input" dir="rtl" value={materialLabel.ar} onChange={(e) => setMaterialLabel({ ...materialLabel, ar: e.target.value })} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "اسم الخامة (إنجليزي)" : "Material Label (EN)"}</label>
              <input className="adm-input" dir="ltr" value={materialLabel.en} onChange={(e) => setMaterialLabel({ ...materialLabel, en: e.target.value })} />
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "النمط" : "Pattern"}</label>
              <select className="adm-select" value={pattern} onChange={(e) => setPattern(e.target.value)}>
                {PATTERNS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {isAr ? `${p.ar} (${p.en})` : `${p.en} (${p.ar})`}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="adm-label">{isAr ? "الموسم" : "Season"}</label>
              <select className="adm-select" value={season ?? ""} onChange={(e) => setSeason(e.target.value || null)}>
                <option value="">{isAr ? "غير محدد" : "Not specified"}</option>
                {SEASONS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {isAr ? `${s.ar} (${s.en})` : `${s.en} (${s.ar})`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "التركيب (عربي)" : "Composition (AR)"}</label>
              <input className="adm-input" dir="rtl" value={compositionAr} onChange={(e) => setCompositionAr(e.target.value)} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "التركيب (إنجليزي)" : "Composition (EN)"}</label>
              <input className="adm-input" dir="ltr" value={compositionEn} onChange={(e) => setCompositionEn(e.target.value)} />
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "العرض (سم)" : "Width (cm)"}</label>
              <input
                type="number"
                min={50}
                max={400}
                className="adm-input"
                value={widthCm ?? ""}
                onChange={(e) => setWidthCm(toNumberOrNull(e.target.value))}
              />
            </div>
            <div>
              <label className="adm-label">{isAr ? "الوزن (جم/م)" : "Weight (g/m)"}</label>
              <input
                type="number"
                min={50}
                max={1500}
                className="adm-input"
                value={weightGsm ?? ""}
                onChange={(e) => setWeightGsm(toNumberOrNull(e.target.value))}
              />
            </div>
          </div>

          <div className="adm-field-row">
            <div>
              <label className="adm-label">{isAr ? "العناية (عربي)" : "Care (AR)"}</label>
              <input className="adm-input" dir="rtl" value={careAr} onChange={(e) => setCareAr(e.target.value)} />
            </div>
            <div>
              <label className="adm-label">{isAr ? "العناية (إنجليزي)" : "Care (EN)"}</label>
              <input className="adm-input" dir="ltr" value={careEn} onChange={(e) => setCareEn(e.target.value)} />
            </div>
          </div>
        </section>

        {/* Read-Only Shop System Data & Linking */}
        <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
              {isAr ? "بيانات نظام المحل (للقراءة فقط)" : "Shop System Data (Read-Only)"}
            </h2>
            {system?.listed ? (
              <span className="adm-status adm-status--success">{isAr ? "معروض بالموقع" : "Listed"}</span>
            ) : (
              <span className="adm-status adm-status--warning">{isAr ? "غير معروض" : "Not Listed"}</span>
            )}
          </div>

          {system ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10 }}>
              <div className="adm-card adm-card--compact" style={{ background: "var(--bg)" }}>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>{isAr ? "كود النظام" : "SKU"}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)", marginTop: 4, direction: "ltr" }}>
                  {system.sku}
                </div>
              </div>
              <div className="adm-card adm-card--compact" style={{ background: "var(--bg)" }}>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>
                  {isAr ? "سعر النظام / متر" : "Shop Price / m"}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: hasValidWebsitePrice ? "var(--fg-muted)" : "var(--fg)",
                    textDecoration: hasValidWebsitePrice ? "line-through" : "none",
                    marginTop: 4,
                  }}
                >
                  {system.pricePerMeter > 0 ? formatPrice(system.pricePerMeter, locale) : (isAr ? "عند الاستفسار" : "On inquiry")}
                </div>
              </div>
              <div className="adm-card adm-card--compact" style={{ background: "var(--bg)" }}>
                <div style={{ fontSize: 11.5, color: "var(--fg-muted)" }}>{isAr ? "المتاح" : "Available"}</div>
                <div style={{ fontSize: 14, fontWeight: 700, color: system.availableMeters > 0 ? "var(--fg)" : "var(--color-error)", marginTop: 4 }}>
                  {system.availableMeters} {isAr ? "متر" : "m"}
                </div>
              </div>
            </div>
          ) : (
            <div className="adm-login__lockout-note" style={{ marginTop: 0, textAlign: "start" }}>
              {isAr
                ? "هذا القماش غير مرتبط بقماش في نظام المحل بعد، لذلك لا يظهر للعملاء. اختر القماش المطابق أدناه."
                : "Not linked to a shop fabric yet, so customers cannot see it. Pick the matching shop fabric below."}
            </div>
          )}

          <p style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.6 }}>
            {isAr
              ? "يتم مزامنة المخزون والتصنيف وحالة الإظهار تلقائياً من نظام المحل. يُستخدم سعر نظام المحل افتراضياً ما لم تقم بتعديل «سعر الموقع» في تفاصيل العرض."
              : "Stock, category, and visibility sync automatically from the shop system. The shop price is used by default unless you set a Website Price in the display details."}
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label className="adm-label">
              {system
                ? (isAr ? "ربط بقماش آخر من نظام المحل" : "Link to a different shop fabric")
                : (isAr ? "ربط بقماش من نظام المحل" : "Link to a shop fabric")}
            </label>
            <input
              type="search"
              className="adm-input"
              placeholder={isAr ? "ابحث بالاسم أو الكود..." : "Search by name or SKU..."}
              value={linkSearch}
              onChange={(e) => setLinkSearch(e.target.value)}
            />
            <div
              style={{
                maxHeight: 220,
                overflowY: "auto",
                borderRadius: 12,
                border: "1px solid var(--border-subtle)",
                background: "var(--bg)",
              }}
            >
              {candidates
                .filter((c) => c.id !== system?.id)
                .map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                      padding: "10px 12px",
                      borderBottom: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ fontSize: 13 }}>
                      <div style={{ color: "var(--fg)", fontWeight: 500 }}>{c.name}</div>
                      <div style={{ color: "var(--fg-muted)", fontSize: 11.5 }}>
                        {c.sku} • {c.availableMeters} {isAr ? "م" : "m"}
                        {c.linkedFabricId ? ` • ${isAr ? "مرتبط بـ" : "linked to"} ${c.linkedFabricId}` : ""}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={linking}
                      onClick={() => link(c.id)}
                      className="adm-pill-btn adm-pill-btn--primary adm-pill-btn--sm"
                    >
                      {isAr ? "ربط" : "Link"}
                    </button>
                  </div>
                ))}
              {candidates.length === 0 && (
                <p style={{ padding: 14, fontSize: 12.5, color: "var(--fg-muted)", textAlign: "center" }}>
                  {isAr ? "لا توجد أقمشة مطابقة في نظام المحل." : "No matching shop fabrics found."}
                </p>
              )}
            </div>

            {system && (
              <button
                type="button"
                disabled={linking}
                onClick={() => link(null)}
                className="adm-pill-btn adm-pill-btn--danger adm-pill-btn--sm"
                style={{ alignSelf: "flex-start" }}
              >
                {isAr ? "فصل الارتباط بنظام المحل" : "Unlink from Shop System"}
              </button>
            )}
          </div>
        </section>
      </div>
    </form>
  );
}
