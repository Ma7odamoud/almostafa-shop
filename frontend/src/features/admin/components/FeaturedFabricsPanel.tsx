"use client";
// Admin Dashboard — "The Best Fabrics This Month" (3 Featured Fabrics) management panel.
// Allows selecting, ordering, and saving exactly 3 listed fabrics, and shows live status for
// manual selection vs the 10-day automatic bestseller fallback.
import React, { useEffect, useMemo, useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { formatPrice } from "@/lib/format";
import { thumbnailSrc } from "@/lib/images";
import {
  adminService,
  type AdminFabric,
  type AdminFeaturedFabrics,
} from "@/features/admin/services/admin";
import { CheckIcon, StarIcon } from "@/components/ui/Icons";

const PLACEHOLDER_IMG = "/demo/fabric-draped-placeholder.svg";

interface Props {
  fabrics: AdminFabric[];
  onError: (err: unknown) => void;
}

function sourceLabel(source: string, isAr: boolean): { title: string; tone: "success" | "info" | "warning" } {
  switch (source) {
    case "manual":
      return {
        title: isAr ? "عرض يدوي — اختيارات المشرف مفعّلة" : "Manual Selection — Admin Picks Active",
        tone: "success",
      };
    case "auto_bestsellers":
      return {
        title: isAr
          ? "تلقائي — أكثر 3 أقمشة مبيعاً خلال آخر 10 أيام"
          : "Automatic — Top 3 Bestsellers (Last 10 Days)",
        tone: "info",
      };
    case "auto_bestsellers_merged":
      return {
        title: isAr
          ? "تلقائي مدمج — الأكثر مبيعاً + استكمال من اختيارات المشرف"
          : "Automatic Merged — Bestsellers + Saved Admin Picks",
        tone: "info",
      };
    case "saved_fallback":
      return {
        title: isAr
          ? "احتياطي — لا توجد مبيعات في آخر 10 أيام (الإبقاء على اختيارات المشرف)"
          : "Fallback — No Sales in Last 10 Days (Preserving Saved Picks)",
        tone: "warning",
      };
    default:
      return {
        title: isAr ? "افتراضي — أول 3 أقمشة متاحة على الموقع" : "Catalog Default — First 3 Listed Fabrics",
        tone: "warning",
      };
  }
}

export default function FeaturedFabricsPanel({ fabrics, onError }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";

  const [data, setData] = useState<AdminFeaturedFabrics | null>(null);
  const [slots, setSlots] = useState<[string, string, string]>(["", "", ""]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  const listedFabrics = useMemo(() => fabrics.filter((f) => f.listed), [fabrics]);
  const fabricById = useMemo(
    () => new Map(listedFabrics.map((f) => [f.id, f])),
    [listedFabrics],
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return listedFabrics;
    return listedFabrics.filter(
      (f) =>
        f.nameAr.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        (f.system?.sku.toLowerCase().includes(q) ?? false),
    );
  }, [listedFabrics, search]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await adminService.getFeaturedFabrics();
        if (cancelled) return;
        setData(res);
        const initial = res.savedFabricIds.length === 3
          ? res.savedFabricIds
          : res.activeItems.map((i) => i.id);
        setSlots([initial[0] ?? "", initial[1] ?? "", initial[2] ?? ""]);
      } catch (err) {
        if (!cancelled) onError(err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [onError]);

  function updateSlot(index: 0 | 1 | 2, fabricId: string) {
    setSavedNotice("");
    setSlots((prev) => {
      const next: [string, string, string] = [...prev];
      next[index] = fabricId;
      return next;
    });
  }

  function swapSlots(a: number, b: number) {
    if (a < 0 || b < 0 || a > 2 || b > 2) return;
    setSavedNotice("");
    setSlots((prev) => {
      const next: [string, string, string] = [...prev];
      const tmp = next[a];
      next[a] = next[b];
      next[b] = tmp;
      return next;
    });
  }

  function fillFromBestsellers() {
    if (!data || data.bestsellerPreview.length === 0) return;
    setSavedNotice("");
    const picks: string[] = [];
    for (const item of data.bestsellerPreview) {
      if (picks.length < 3 && fabricById.has(item.fabricId) && !picks.includes(item.fabricId)) {
        picks.push(item.fabricId);
      }
    }
    for (const existing of slots) {
      if (picks.length < 3 && existing && fabricById.has(existing) && !picks.includes(existing)) {
        picks.push(existing);
      }
    }
    for (const f of listedFabrics) {
      if (picks.length < 3 && !picks.includes(f.id)) {
        picks.push(f.id);
      }
    }
    setSlots([picks[0] ?? "", picks[1] ?? "", picks[2] ?? ""]);
  }

  const distinctValidCount = useMemo(() => {
    const valid = slots.filter((id) => id && fabricById.has(id));
    return new Set(valid).size;
  }, [slots, fabricById]);

  const canSave = distinctValidCount === 3 && !saving;

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setSavedNotice("");
    try {
      const updated = await adminService.updateFeaturedFabrics([...slots]);
      setData(updated);
      setSlots([
        updated.savedFabricIds[0] ?? "",
        updated.savedFabricIds[1] ?? "",
        updated.savedFabricIds[2] ?? "",
      ]);
      setSavedNotice(
        isAr
          ? "تم حفظ الأقمشة المميزة الثلاثة وتحديث الصفحة الرئيسية بنجاح."
          : "Saved the 3 featured fabrics and updated the homepage showcase.",
      );
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  }

  const statusInfo = data ? sourceLabel(data.activeSource, isAr) : null;
  const lastUpdateFormatted = data?.lastManualUpdateAt
    ? new Date(data.lastManualUpdateAt).toLocaleString(isAr ? "ar-EG-u-nu-latn" : "en-GB", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : isAr
      ? "لم يتم التحديث يدوياً بعد"
      : "Never manually updated";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Header */}
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StarIcon size={22} />
            <span>{isAr ? "أفضل الأقمشة هذا الشهر" : "The Best Fabrics This Month"}</span>
          </h1>
          <p className="adm-page-sub">
            {isAr
              ? "اختر ورتّب 3 أقمشة بالظبط للعرض الرئيسي. إذا لم يتم التحديث يدوياً خلال أول 10 أيام من الشهر، يتم عرض الأكثر مبيعاً تلقائياً خلال آخر 10 أيام."
              : "Select, order, and save exactly 3 listed fabrics for the homepage showcase. If not manually updated within the first 10 days of the month, top bestsellers from the preceding 10 days are shown automatically."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {data && data.bestsellerPreview.length > 0 && (
            <button type="button" className="adm-pill-btn" onClick={fillFromBestsellers}>
              {isAr ? "تعبئة من الأكثر مبيعاً" : "Fill from 10-Day Bestsellers"}
            </button>
          )}
          <button
            type="button"
            className="adm-pill-btn adm-pill-btn--primary"
            disabled={!canSave}
            onClick={handleSave}
          >
            <CheckIcon size={15} />
            <span>
              {saving
                ? isAr
                  ? "جارٍ الحفظ..."
                  : "Saving..."
                : isAr
                  ? "حفظ الأقمشة المميزة (3)"
                  : "Save Featured Fabrics (3)"}
            </span>
          </button>
        </div>
      </div>

      {/* Status Card */}
      {data && statusInfo && (
        <div
          className="adm-card"
          style={{
            display: "grid",
            gap: 12,
            borderInlineStart: `4px solid var(--color-${statusInfo.tone})`,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            <strong style={{ color: "var(--fg)", fontSize: 15 }}>{statusInfo.title}</strong>
            <span className="adm-chip" style={{ fontSize: 12 }}>
              {data.updatedThisMonth
                ? isAr
                  ? "محدّث يدوياً هذا الشهر"
                  : "Updated manually this month"
                : data.inGracePeriod
                  ? isAr
                    ? `ضمن فترة السماح (أول ${data.gracePeriodDays} أيام من الشهر)`
                    : `Within ${data.gracePeriodDays}-day monthly grace window`
                  : isAr
                    ? `عدّت أول ${data.gracePeriodDays} أيام بدون تحديث يدوي هذا الشهر`
                    : `Past day ${data.gracePeriodDays} without a manual update this month`}
            </span>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 24px", fontSize: 13, color: "var(--fg-muted)" }}>
            <span>
              {isAr ? "آخر تحديث يدوي:" : "Last manual update:"}{" "}
              <strong style={{ color: "var(--fg)" }}>{lastUpdateFormatted}</strong>
            </span>
            <span>
              {isAr ? "الأقمشة المتاحة للاختيار:" : "Listed fabrics available:"}{" "}
              <strong style={{ color: "var(--fg)" }}>{listedFabrics.length}</strong>
            </span>
          </div>
        </div>
      )}

      {savedNotice && (
        <div
          role="status"
          className="adm-card"
          style={{
            padding: "12px 16px",
            borderColor: "var(--color-success)",
            color: "var(--color-success)",
            fontWeight: 600,
            fontSize: 14,
          }}
        >
          {savedNotice}
        </div>
      )}

      {listedFabrics.length < 3 && !loading && (
        <div
          className="adm-card"
          style={{
            padding: "14px 18px",
            borderColor: "var(--color-warning)",
            color: "var(--color-warning)",
            fontSize: 14,
          }}
        >
          {isAr
            ? "يلزم وجود 3 أقمشة معروضة على الموقع على الأقل لحفظ اختيارات الأقمشة المميزة."
            : "At least 3 listed fabrics are required to save the featured fabrics showcase."}
        </div>
      )}

      {/* Search filter for dropdowns */}
      <div className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "اختيار وترتيب الأقمشة الثلاثة" : "Select & Order 3 Featured Fabrics"}
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isAr ? "ابحث باسم القماش أو الكود..." : "Filter fabrics by name or SKU..."}
            className="adm-input"
            style={{ maxWidth: 300, minHeight: 40 }}
          />
        </div>

        {loading ? (
          <p style={{ color: "var(--fg-muted)", fontSize: 14 }}>
            {isAr ? "جارٍ تحميل إعدادات الأقمشة المميزة..." : "Loading featured fabrics settings..."}
          </p>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: 16,
            }}
          >
            {([0, 1, 2] as const).map((slotIndex) => {
              const selectedId = slots[slotIndex];
              const selected = selectedId ? fabricById.get(selectedId) : undefined;
              const imgSrc = selected?.primaryPhoto?.src || selected?.photos[0]?.src || PLACEHOLDER_IMG;
              const takenByOthers = new Set(slots.filter((id, i) => i !== slotIndex && id));

              // Ensure the currently selected fabric remains selectable even when search filters it out.
              const options = selected && !filteredOptions.some((o) => o.id === selected.id)
                ? [selected, ...filteredOptions]
                : filteredOptions;

              return (
                <div
                  key={slotIndex}
                  style={{
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 16,
                    background: "var(--bg)",
                    overflow: "hidden",
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "10px 14px",
                      borderBottom: "1px solid var(--border-subtle)",
                    }}
                  >
                    <span style={{ fontWeight: 700, fontSize: 13, color: "var(--fg)" }}>
                      {isAr ? `الخانة #${slotIndex + 1}` : `Slot #${slotIndex + 1}`}
                    </span>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="adm-pill-btn adm-pill-btn--sm"
                        disabled={slotIndex === 0}
                        onClick={() => swapSlots(slotIndex, slotIndex - 1)}
                        aria-label={isAr ? "تقديم الخانة" : "Move earlier"}
                      >
                        {isAr ? "→" : "←"}
                      </button>
                      <button
                        type="button"
                        className="adm-pill-btn adm-pill-btn--sm"
                        disabled={slotIndex === 2}
                        onClick={() => swapSlots(slotIndex, slotIndex + 1)}
                        aria-label={isAr ? "تأخير الخانة" : "Move later"}
                      >
                        {isAr ? "←" : "→"}
                      </button>
                    </div>
                  </div>

                  <div style={{ aspectRatio: "4 / 3", background: "var(--bg-card)", overflow: "hidden" }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailSrc(imgSrc)}
                      alt={selected ? (isAr ? selected.nameAr : selected.nameEn) : ""}
                      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                    />
                  </div>

                  <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
                    <label style={{ fontSize: 12, color: "var(--fg-muted)" }} htmlFor={`featured-slot-${slotIndex}`}>
                      {isAr ? "اختر القماش" : "Choose fabric"}
                    </label>
                    <select
                      id={`featured-slot-${slotIndex}`}
                      value={selectedId}
                      onChange={(e) => updateSlot(slotIndex, e.target.value)}
                      className="adm-input"
                      style={{ minHeight: 42 }}
                    >
                      <option value="">
                        {isAr ? "— اختر قماشاً —" : "— Select a fabric —"}
                      </option>
                      {options.map((f) => {
                        const disabled = takenByOthers.has(f.id);
                        const label = isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr;
                        const sku = f.system?.sku ? ` (${f.system.sku})` : "";
                        return (
                          <option key={f.id} value={f.id} disabled={disabled}>
                            {label}
                            {sku}
                            {disabled ? (isAr ? " — مختار في خانة أخرى" : " — already selected") : ""}
                          </option>
                        );
                      })}
                    </select>

                    {selected && (
                      <div style={{ fontSize: 12.5, color: "var(--fg-muted)", display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <span>{selected.system?.typeName || selected.materialLabel[locale]}</span>
                        <strong style={{ color: "var(--fg)" }}>
                          {selected.system && selected.system.pricePerMeter > 0
                            ? formatPrice(selected.system.pricePerMeter, locale)
                            : isAr
                              ? "بالاستفسار"
                              : "Inquiry"}
                        </strong>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 10-Day Bestsellers Preview */}
      {data && (
        <div className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
              {isAr ? "معاينة الأكثر مبيعاً (آخر 10 أيام)" : "10-Day Bestsellers Preview"}
            </h2>
            <p style={{ fontSize: 13, color: "var(--fg-muted)", marginTop: 4 }}>
              {isAr
                ? "الطلبات غير الملغية خلال آخر 10 أيام. تُستخدم تلقائياً إذا لم يتم الحفظ اليدوي خلال أول 10 أيام من الشهر، مع استكمال أي خانات ناقصة من اختيارات المشرف السابقة."
                : "Non-cancelled orders from the last 10 days. Used automatically if no manual save happens within the first 10 days of the month, merging remaining slots from saved admin picks."}
            </p>
          </div>

          {data.bestsellerPreview.length === 0 ? (
            <p style={{ fontSize: 13.5, color: "var(--fg-muted)", paddingBlock: 8 }}>
              {isAr
                ? "لا توجد مبيعات مسجلة في آخر 10 أيام — في حال عدم التحديث اليدوي، ستستمر اختيارات المشرف المحفوظة بدون تغيير."
                : "No recorded sales in the last 10 days — without a manual update, your previously saved picks will remain unchanged."}
            </p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table className="ds-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{isAr ? "القماش" : "Fabric"}</th>
                    <th>{isAr ? "عدد الطلبات" : "Orders"}</th>
                    <th>{isAr ? "الأمتار المباعة" : "Meters Sold"}</th>
                    <th>{isAr ? "الإيرادات" : "Revenue"}</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bestsellerPreview.map((item, idx) => (
                    <tr key={item.fabricId}>
                      <td>{idx + 1}</td>
                      <td>{isAr ? item.nameAr || item.nameEn : item.nameEn || item.nameAr}</td>
                      <td>{item.orderCount}</td>
                      <td>{item.totalMeters}</td>
                      <td>{formatPrice(item.totalRevenue, locale)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
