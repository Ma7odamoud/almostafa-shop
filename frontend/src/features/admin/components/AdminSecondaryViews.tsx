"use client";
import React, { useMemo, useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { formatPrice } from "@/lib/format";
import { STORE_SETTINGS } from "@/lib/constants/store";
import type { AdminFabric, Order } from "@/features/admin/services/admin";
import { buildWhatsAppLink } from "./OrderDetailDrawer";

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* ==========================================================
   1. CATEGORIES & ATTRIBUTES (Derived from live fabrics + taxonomy)
   ========================================================== */
export function CategoriesView({ fabrics }: { fabrics: AdminFabric[] }) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [notice, setNotice] = useState(false);

  const garmentGroups = useMemo(() => {
    const defaults = [
      { key: "suits", ar: "بدل", en: "Suits", avgCut: "3.5" },
      { key: "jackets", ar: "جاكيتات", en: "Jackets", avgCut: "2.0" },
      { key: "trousers", ar: "بناطيل", en: "Trousers", avgCut: "1.5" },
      { key: "coats", ar: "معاطف", en: "Coats", avgCut: "3.0" },
    ];
    return defaults.map((g) => {
      const count = fabrics.filter((f) => {
        const typeName = (f.system?.typeName ?? "").toLowerCase();
        return typeName.includes(g.ar) || typeName.includes(g.en.toLowerCase()) || typeName.includes(g.key);
      }).length;
      return { ...g, count };
    });
  }, [fabrics]);

  const patterns = useMemo(() => {
    const list = [
      { code: "plain", ar: "سادة", en: "Plain" },
      { code: "checks", ar: "مربعات", en: "Checks" },
      { code: "stripes", ar: "خطوط", en: "Stripes" },
      { code: "other", ar: "أنماط أخرى", en: "Other" },
    ];
    return list.map((p) => ({
      ...p,
      count: fabrics.filter((f) => f.pattern === p.code).length,
    }));
  }, [fabrics]);

  const seasons = useMemo(() => {
    const list = [
      { code: "all-season", ar: "طوال العام", en: "All Seasons" },
      { code: "spring-summer", ar: "ربيعي / صيفي", en: "Spring/Summer" },
      { code: "autumn-winter", ar: "خريفي / شتوي", en: "Autumn/Winter" },
    ];
    return list.map((s) => ({
      ...s,
      count: fabrics.filter((f) => f.season === s.code).length,
    }));
  }, [fabrics]);

  const materials = useMemo(() => {
    const counts = new Map<string, { labelAr: string; labelEn: string; count: number }>();
    for (const f of fabrics) {
      const key = (f.material || "other").toLowerCase();
      const prev = counts.get(key);
      counts.set(key, {
        labelAr: f.materialLabel.ar || f.material || "أخرى",
        labelEn: f.materialLabel.en || f.material || "Other",
        count: (prev?.count ?? 0) + 1,
      });
    }
    if (counts.size === 0) {
      return [
        { code: "wool", labelAr: "صوف ميرينو", labelEn: "Wool", count: 0 },
        { code: "linen", labelAr: "كتان طبيعي", labelEn: "Linen", count: 0 },
        { code: "cashmere", labelAr: "كاشمير", labelEn: "Cashmere", count: 0 },
        { code: "cotton", labelAr: "قطن مصري", labelEn: "Cotton", count: 0 },
      ];
    }
    return [...counts.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 6)
      .map(([code, v]) => ({ code, ...v }));
  }, [fabrics]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{isAr ? "التصنيفات وخصائص الأقمشة" : "Categories & Attributes"}</h1>
          <p className="adm-page-sub">
            {isAr
              ? "أنواع الملابس والأنماط والمواسم والخامات المعتمدة في متجر المصطفى"
              : "Garment categories, patterns, seasons, and materials synced with Al-Mostafa Shop."}
          </p>
        </div>
        <button type="button" onClick={() => setNotice((v) => !v)} className="adm-pill-btn adm-pill-btn--primary">
          {isAr ? "+ إضافة تصنيف" : "+ Add Category"}
        </button>
      </div>

      {notice && (
        <div className="adm-card adm-card--compact" style={{ fontSize: 13, color: "var(--fg-muted)" }}>
          {isAr
            ? "التصنيفات الرئيسية (أنواع الملابس) تتزامن تلقائياً من نظام المحل. الأنماط والمواسم مُعرّفة مركزياً في الخادم."
            : "Garment categories sync automatically from the shop system. Patterns and seasons are centrally defined in the backend taxonomy."}
        </div>
      )}

      {/* 4 Garment Category Cards */}
      <div className="adm-kpi-grid">
        {garmentGroups.map((g) => (
          <div key={g.key} className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--fg)" }}>{isAr ? g.ar : g.en}</h2>
              <span className="adm-status adm-status--success">{isAr ? "معروض بالموقع" : "Listed"}</span>
            </div>
            <div style={{ fontSize: 13.5, color: "var(--fg-body)" }}>
              {g.count} {isAr ? "قماش" : "fabrics"} • {isAr ? g.en : g.ar}
            </div>
            <div style={{ fontSize: 12, color: "var(--fg-muted)" }}>
              {isAr ? `متوسط القطع: ${g.avgCut} م` : `Avg. cut: ${g.avgCut} m`}
            </div>
          </div>
        ))}
      </div>

      {/* 3 Attribute Cards */}
      <div className="adm-kpi-grid--3">
        <div className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "الأنماط (Patterns)" : "Patterns"}
          </h3>
          {patterns.map((p) => (
            <div key={p.code} className="adm-alert-row">
              <span style={{ fontSize: 13.5, color: "var(--fg)" }}>{isAr ? `${p.ar} (${p.en})` : p.en}</span>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                {p.count} {isAr ? "قماش" : "fabrics"}
              </span>
            </div>
          ))}
        </div>

        <div className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "المواسم (Seasons)" : "Seasons"}
          </h3>
          {seasons.map((s) => (
            <div key={s.code} className="adm-alert-row">
              <span style={{ fontSize: 13.5, color: "var(--fg)" }}>{isAr ? `${s.ar} (${s.en})` : s.en}</span>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                {s.count} {isAr ? "قماش" : "fabrics"}
              </span>
            </div>
          ))}
        </div>

        <div className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "الخامات (Materials)" : "Materials"}
          </h3>
          {materials.map((m) => (
            <div key={m.code} className="adm-alert-row">
              <span style={{ fontSize: 13.5, color: "var(--fg)" }}>
                {isAr ? `${m.labelAr} (${m.labelEn})` : m.labelEn}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                {m.count} {isAr ? "قماش" : "fabrics"}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ==========================================================
   2. CUSTOMERS MANAGEMENT (Derived from real orders)
   ========================================================== */
export function CustomersView({ orders }: { orders: Order[] }) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [query, setQuery] = useState("");

  const customers = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        area: string;
        governorate: string;
        ordersCount: number;
        totalSpent: number;
        totalMeters: number;
        lastOrderAt: string;
      }
    >();

    for (const o of orders) {
      const key = o.phone || o.name;
      const existing = map.get(key);
      const meters = o.items.reduce((s, i) => s + i.meters, 0);
      const gov = (isAr ? o.governorateLabel?.ar : o.governorateLabel?.en) ?? o.governorate;
      const areaStr = [o.area, gov].filter(Boolean).join(isAr ? "، " : ", ");
      if (!existing) {
        map.set(key, {
          key,
          name: o.name,
          phone: o.phone,
          area: areaStr || "—",
          governorate: o.governorate,
          ordersCount: 1,
          totalSpent: o.total,
          totalMeters: meters,
          lastOrderAt: o.createdAt,
        });
      } else {
        existing.ordersCount += 1;
        existing.totalSpent += o.total;
        existing.totalMeters += meters;
        if (new Date(o.createdAt) > new Date(existing.lastOrderAt)) {
          existing.lastOrderAt = o.createdAt;
        }
      }
    }

    return [...map.values()].sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders, isAr]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q) || c.area.toLowerCase().includes(q),
    );
  }, [customers, query]);

  const repeatCount = customers.filter((c) => c.ordersCount > 1).length;
  const avgOrder = orders.length > 0 ? orders.reduce((s, o) => s + o.total, 0) / orders.length : 0;
  const avgMeters =
    orders.length > 0
      ? orders.reduce((s, o) => s + o.items.reduce((ms, i) => ms + i.meters, 0), 0) / orders.length
      : 0;
  const cairoPct =
    customers.length > 0
      ? Math.round((customers.filter((c) => c.governorate === "cairo").length / customers.length) * 100)
      : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{isAr ? "إدارة العملاء" : "Customers Management"}</h1>
          <p className="adm-page-sub">
            {isAr
              ? "سجل عملاء المتجر وطلبات التفصيل في القاهرة والجيزة (مُجمّع تلقائياً من الطلبات)"
              : "Store customers in Cairo & Giza (automatically aggregated from live orders)."}
          </p>
        </div>
        <button
          type="button"
          className="adm-pill-btn"
          onClick={() =>
            downloadCsv(
              "almostafa-customers.csv",
              ["Name", "Phone", "Area", "Orders", "TotalSpent", "LastOrder"],
              customers.map((c) => [c.name, c.phone, c.area, String(c.ordersCount), String(c.totalSpent), c.lastOrderAt]),
            )
          }
        >
          {isAr ? "تصدير قائمة العملاء" : "Export Customers CSV"}
        </button>
      </div>

      {/* 3 KPI Cards */}
      <div className="adm-kpi-grid--3">
        <div className="adm-kpi-card">
          <div className="adm-kpi-card__top">{isAr ? "إجمالي العملاء المسجلين" : "Total Customers"}</div>
          <div className="adm-kpi-card__value">
            {customers.length} {isAr ? "عميل" : ""}
          </div>
          <div className="adm-kpi-card__foot">
            {customers.length > 0
              ? (isAr ? `القاهرة ${cairoPct}% • الجيزة ${100 - cairoPct}%` : `Cairo ${cairoPct}% • Giza ${100 - cairoPct}%`)
              : (isAr ? "لا توجد بيانات بعد" : "No orders yet")}
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-card__top">{isAr ? "عملاء متكررون" : "Repeat Customers"}</div>
          <div className="adm-kpi-card__value">
            {repeatCount} {isAr ? "عميل" : ""}
          </div>
          <div className="adm-kpi-card__foot">
            {customers.length > 0
              ? `${Math.round((repeatCount / customers.length) * 100)}% ${isAr ? "من إجمالي العملاء" : "of total customers"}`
              : "—"}
          </div>
        </div>

        <div className="adm-kpi-card">
          <div className="adm-kpi-card__top">{isAr ? "متوسط قيمة الطلب" : "Average Order Value"}</div>
          <div className="adm-kpi-card__value">{avgOrder > 0 ? formatPrice(Math.round(avgOrder), locale) : "—"}</div>
          <div className="adm-kpi-card__foot">
            {avgMeters > 0
              ? (isAr ? `بمتوسط ${avgMeters.toFixed(1)} متر للطلب` : `Avg. ${avgMeters.toFixed(1)} m per order`)
              : "—"}
          </div>
        </div>
      </div>

      {/* Table Card */}
      <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ maxWidth: 340 }}>
          <input
            type="search"
            className="adm-input"
            placeholder={isAr ? "ابحث باسم العميل أو الموبايل..." : "Search customer name or phone..."}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {filtered.length === 0 ? (
          <p style={{ textAlign: "center", color: "var(--fg-muted)", padding: 28 }}>
            {isAr ? "لا يوجد عملاء مطابقون للبحث." : "No matching customers found."}
          </p>
        ) : (
          <>
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th>{isAr ? "اسم العميل" : "Customer"}</th>
                    <th>{isAr ? "الموبايل" : "Phone"}</th>
                    <th>{isAr ? "المحافظة / المنطقة" : "Area"}</th>
                    <th>{isAr ? "عدد الطلبات" : "Orders"}</th>
                    <th>{isAr ? "إجمالي المشتريات" : "Total Spent"}</th>
                    <th>{isAr ? "آخر طلب" : "Last Order"}</th>
                    <th>{isAr ? "تواصل" : "Contact"}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => (
                    <tr key={c.key}>
                      <td style={{ color: "var(--fg)", fontWeight: 700 }}>{c.name}</td>
                      <td style={{ direction: "ltr", whiteSpace: "nowrap" }}>{c.phone || "—"}</td>
                      <td>{c.area}</td>
                      <td>
                        {c.ordersCount} {isAr ? "طلب" : "orders"}
                      </td>
                      <td style={{ color: "var(--fg)", fontWeight: 700, whiteSpace: "nowrap" }}>
                        {c.totalSpent > 0 ? formatPrice(c.totalSpent, locale) : "—"}
                      </td>
                      <td style={{ whiteSpace: "nowrap" }}>
                        {new Date(c.lastOrderAt).toLocaleDateString(isAr ? "ar-EG" : "en-EG")}
                      </td>
                      <td>
                        {c.phone ? (
                          <a
                            href={buildWhatsAppLink(c.phone, isAr ? `مرحباً ${c.name}، تحياتنا من أقمشة المصطفى.` : `Hello ${c.name} from Al-Mostafa Fabrics.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--success"
                          >
                            {isAr ? "واتساب" : "WhatsApp"}
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="adm-mobile-list">
              {filtered.map((c) => (
                <div key={c.key} className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <strong style={{ color: "var(--fg)" }}>{c.name}</strong>
                    <span style={{ color: "var(--fg)", fontWeight: 700 }}>
                      {c.totalSpent > 0 ? formatPrice(c.totalSpent, locale) : "—"}
                    </span>
                  </div>
                  <div style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                    {c.phone} • {c.area} • {c.ordersCount} {isAr ? "طلب" : "orders"}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

/* ==========================================================
   3. OFFERS & DISCOUNTS (Isolated ready-to-wire preview state)
   ========================================================== */
interface OfferItem {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  code: string;
  discountAr: string;
  discountEn: string;
  uses: number;
  active: boolean;
}

const INITIAL_OFFERS: OfferItem[] = [
  {
    id: "offer-winter",
    titleAr: "خصم الشتاء على أقمشة الصوف",
    titleEn: "Winter Wool Fabrics Discount",
    descAr: "حد أدنى 3 أمتار • صالح حتى 31 يناير 2027",
    descEn: "Min. 3 meters • Valid until Jan 31, 2027",
    code: "WINTER15",
    discountAr: "خصم 15%",
    discountEn: "15% OFF",
    uses: 28,
    active: true,
  },
  {
    id: "offer-suit",
    titleAr: "عرض البدلة الكاملة (قماش + تفصيل)",
    titleEn: "Full Suit Offer (Fabric + Tailoring)",
    descAr: "لطلبات البدل فوق 4,500 ج.م • القاهرة والجيزة",
    descEn: "For suit orders over 4,500 EGP • Cairo & Giza",
    code: "BESPOKE500",
    discountAr: "خصم 500 ج.م",
    discountEn: "500 EGP OFF",
    uses: 14,
    active: true,
  },
  {
    id: "offer-vip",
    titleAr: "خصم العملاء المتكررين",
    titleEn: "Repeat Customers VIP Discount",
    descAr: "صالح على جميع أقمشة الكتان والجاكيتات",
    descEn: "Valid on all linen and jacket fabrics",
    code: "MOSTAFA10",
    discountAr: "خصم 10%",
    discountEn: "10% OFF",
    uses: 41,
    active: true,
  },
  {
    id: "offer-summer",
    titleAr: "عرض نهاية موسم الصيف",
    titleEn: "End of Summer Sale",
    descAr: "منتهي الصلاحية • 30 سبتمبر 2026",
    descEn: "Expired • Sep 30, 2026",
    code: "SUMMER20",
    discountAr: "خصم 20%",
    discountEn: "20% OFF",
    uses: 63,
    active: false,
  },
];

export function OffersView() {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [offers, setOffers] = useState<OfferItem[]>(INITIAL_OFFERS);
  const [showHint, setShowHint] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{isAr ? "العروض والخصومات الموسمية" : "Seasonal Offers & Discounts"}</h1>
          <p className="adm-page-sub">
            {isAr
              ? "إدارة كوبونات الخصم وعروض البدل والأقمشة الشتوية والصيفية"
              : "Manage discount codes and seasonal promotions for suits and fabrics."}
          </p>
        </div>
        <button type="button" onClick={() => setShowHint((v) => !v)} className="adm-pill-btn adm-pill-btn--primary">
          {isAr ? "+ إنشاء عرض / كوبون" : "+ Create Offer / Coupon"}
        </button>
      </div>

      <div className="adm-login__lockout-note" style={{ marginTop: 0, textAlign: "start" }}>
        {isAr
          ? "معاينة جاهزة للربط: بيانات العروض الحالية محلية مؤقتاً لحين تفعيل نقاط نهاية العروض في الخادم."
          : "Ready-to-wire preview: offers shown below are local placeholder state until backend offer endpoints are added."}
      </div>

      {showHint && (
        <div className="adm-card adm-card--compact" style={{ fontSize: 13, color: "var(--fg-muted)" }}>
          {isAr
            ? "سيتم تفعيل إنشاء وحفظ الكوبونات تلقائياً بمجرد إضافة خدمة العروض في الخادم."
            : "Creating and persisting coupons will be enabled once the backend promotions service is added."}
        </div>
      )}

      <div className="adm-field-row">
        {offers.map((offer) => (
          <article key={offer.id} className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
              <span className={`adm-status ${offer.active ? "adm-status--success" : "adm-status--error"}`}>
                {offer.active ? (isAr ? "معروض بالموقع" : "Active") : (isAr ? "ملغي" : "Inactive")}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={offer.active}
                data-checked={offer.active}
                onClick={() =>
                  setOffers((prev) => prev.map((x) => (x.id === offer.id ? { ...x, active: !x.active } : x)))
                }
                className="adm-switch"
                aria-label={isAr ? offer.titleAr : offer.titleEn}
              >
                <span className="adm-switch__thumb" />
              </button>
            </div>

            <div>
              <h3 style={{ fontSize: 16.5, fontWeight: 700, color: "var(--fg)", marginBottom: 4 }}>
                {isAr ? offer.titleAr : offer.titleEn}
              </h3>
              <p style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>{isAr ? offer.descAr : offer.descEn}</p>
            </div>

            <div className="adm-alert-row" style={{ marginTop: "auto" }}>
              <span style={{ fontSize: 13.5, fontWeight: 700, color: "var(--fg)", direction: "ltr" }}>
                {offer.code} • {isAr ? offer.discountAr : offer.discountEn}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                {offer.uses} {isAr ? "استخدام" : "uses"}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

/* ==========================================================
   4. STORE SETTINGS & ADMIN PROFILE
   ========================================================== */
export function SettingsView({ email }: { email: string }) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [storeName, setStoreName] = useState(isAr ? "أقمشة المصطفى" : "Al-Mostafa Fabrics");
  const [address, setAddress] = useState(isAr ? STORE_SETTINGS.ADDRESS_AR : STORE_SETTINGS.ADDRESS_EN);
  const [hours, setHours] = useState(isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN);
  const [contactEmail, setContactEmail] = useState(STORE_SETTINGS.EMAIL);
  const [phone, setPhone] = useState(STORE_SETTINGS.PHONE);
  const [mapLink, setMapLink] = useState(STORE_SETTINGS.MAP_LINK || "https://maps.google.com/?q=Downtown+Cairo");
  const [cairoEnabled, setCairoEnabled] = useState(true);
  const [gizaEnabled, setGizaEnabled] = useState(true);
  const [codEnabled, setCodEnabled] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{isAr ? "إعدادات المتجر وحساب المشرف" : "Store Settings & Admin Profile"}</h1>
          <p className="adm-page-sub">
            {isAr
              ? "بيانات المعرض، مناطق التوصيل، وقنوات التنبيه (مصدرها store.ts)"
              : "Showroom details, delivery areas, and admin account info (sourced from store.ts)."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSavedNotice(true)}
          className="adm-pill-btn adm-pill-btn--primary"
        >
          {isAr ? "حفظ الإعدادات" : "Save Settings"}
        </button>
      </div>

      {savedNotice && (
        <div className="adm-card adm-card--compact" style={{ borderColor: "var(--color-success)", color: "var(--color-success)", fontSize: 13 }}>
          {isAr
            ? "تم حفظ التعديلات مؤقتاً في هذه الجلسة. للحفظ الدائم، يتم تحديث ملف store.ts أو ربط نقطة إعدادات الخادم."
            : "Changes applied for this session. Permanent persistence requires updating store.ts or wiring a backend settings endpoint."}
        </div>
      )}

      <div className="adm-form-2col">
        {/* Store Info */}
        <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "بيانات معرض المصطفى" : "Al-Mostafa Showroom Details"}
          </h2>

          <div>
            <label className="adm-label">{isAr ? "اسم المتجر" : "Store Name"}</label>
            <input className="adm-input" value={storeName} onChange={(e) => setStoreName(e.target.value)} />
          </div>
          <div>
            <label className="adm-label">{isAr ? "عنوان المعرض" : "Showroom Address"}</label>
            <input className="adm-input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <div>
            <label className="adm-label">{isAr ? "ساعات العمل" : "Opening Hours"}</label>
            <input className="adm-input" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div>
            <label className="adm-label">{isAr ? "البريد الإلكتروني للتواصل" : "Contact Email"}</label>
            <input className="adm-input" dir="ltr" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
          </div>
          <div>
            <label className="adm-label">{isAr ? "رقم هاتف المعرض" : "Showroom Phone"}</label>
            <input
              className="adm-input"
              dir="ltr"
              placeholder="010XXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
          <div>
            <label className="adm-label">{isAr ? "رابط خرائط جوجل" : "Google Maps Link"}</label>
            <input className="adm-input" dir="ltr" value={mapLink} onChange={(e) => setMapLink(e.target.value)} />
          </div>
        </section>

        {/* Right/End Column: Delivery & Admin Account */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
              {isAr ? "مناطق التوصيل والدفع" : "Delivery Areas & Payment"}
            </h2>

            {[
              {
                label: isAr ? "التوصيل داخل القاهرة (Cairo)" : "Delivery within Cairo",
                sub: isAr ? "تأكيد الرسوم وموعد التوصيل هاتفياً" : "Delivery fee & schedule confirmed by phone",
                checked: cairoEnabled,
                toggle: () => setCairoEnabled((v) => !v),
              },
              {
                label: isAr ? "التوصيل داخل الجيزة (Giza)" : "Delivery within Giza",
                sub: isAr ? "تأكيد الرسوم وموعد التوصيل هاتفياً" : "Delivery fee & schedule confirmed by phone",
                checked: gizaEnabled,
                toggle: () => setGizaEnabled((v) => !v),
              },
              {
                label: isAr ? "الدفع عند الاستلام والمحافظ الإلكترونية" : "Cash on Delivery & Mobile Wallets",
                sub: isAr ? "فودافون كاش / فيزا عند التأكيد" : "Vodafone Cash / Visa arranged on confirmation",
                checked: codEnabled,
                toggle: () => setCodEnabled((v) => !v),
              },
            ].map((item) => (
              <div key={item.label} className="adm-alert-row">
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>{item.label}</div>
                  <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>{item.sub}</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  data-checked={item.checked}
                  onClick={item.toggle}
                  className="adm-switch"
                >
                  <span className="adm-switch__thumb" />
                </button>
              </div>
            ))}
          </section>

          <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
              {isAr ? "حساب المشرف والأمان" : "Admin Profile & Security"}
            </h2>
            <div>
              <label className="adm-label">{isAr ? "البريد الإلكتروني للمشرف" : "Admin Email"}</label>
              <input className="adm-input" dir="ltr" value={email} readOnly />
            </div>
            <p style={{ fontSize: 12, color: "var(--fg-muted)" }}>
              {isAr
                ? "يُدار حساب المشرف وكلمة المرور عبر ASP.NET Identity في الخادم."
                : "Admin account & password are managed by ASP.NET Identity on the backend."}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
