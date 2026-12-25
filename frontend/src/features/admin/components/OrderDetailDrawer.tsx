"use client";
import React, { useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { formatPrice } from "@/lib/format";
import { adminService, type Order } from "@/features/admin/services/admin";
import { XIcon } from "@/components/ui/Icons";

export const ORDER_STATUS_OPTIONS = [
  { code: "pending", ar: "قيد الانتظار", en: "Pending", tone: "warning" as const },
  { code: "confirmed", ar: "تم التأكيد", en: "Confirmed", tone: "info" as const },
  { code: "preparing", ar: "جاري التجهيز", en: "Preparing", tone: "info" as const },
  { code: "out_for_delivery", ar: "خرج للتوصيل", en: "Out for delivery", tone: "neutral" as const },
  { code: "delivered", ar: "تم التوصيل", en: "Delivered", tone: "success" as const },
  { code: "cancelled", ar: "ملغي", en: "Cancelled", tone: "error" as const },
];

export function statusMeta(code: string) {
  return ORDER_STATUS_OPTIONS.find((s) => s.code === code) ?? ORDER_STATUS_OPTIONS[0];
}

export function paymentLabel(method: string, isAr: boolean): string {
  const map: Record<string, { ar: string; en: string }> = {
    cod: { ar: "الدفع عند الاستلام", en: "Cash on delivery" },
    wallet: { ar: "محفظة إلكترونية (فودافون كاش)", en: "Mobile wallet" },
    card: { ar: "فيزا / بطاقة", en: "Visa / card" },
    "bank-transfer": { ar: "تحويل بنكي", en: "Bank transfer" },
  };
  const found = map[method];
  return found ? (isAr ? found.ar : found.en) : method;
}

export function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const intl = digits.startsWith("0") ? `20${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

interface Props {
  order: Order;
  onClose: () => void;
  onUpdated: (updated: Order) => void;
  onError: (err: unknown) => void;
}

export default function OrderDetailDrawer({ order, onClose, onUpdated, onError }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [updatingStatus, setUpdatingStatus] = useState<string | null>(null);

  async function handleStatusChange(nextStatus: string) {
    if (nextStatus === order.status || updatingStatus) return;
    setUpdatingStatus(nextStatus);
    try {
      const updated = await adminService.updateOrderStatus(order.id, nextStatus);
      onUpdated(updated);
    } catch (err) {
      onError(err);
    } finally {
      setUpdatingStatus(null);
    }
  }

  const govLabel = isAr ? order.governorateLabel?.ar : order.governorateLabel?.en;
  const locationText = [order.area, govLabel].filter(Boolean).join(isAr ? "، " : ", ");
  const waText = isAr
    ? `مرحباً ${order.name}، بخصوص طلبك رقم ${order.id} من أقمشة المصطفى.`
    : `Hello ${order.name}, regarding your Al-Mostafa Fabrics order ${order.id}.`;
  const waHref = order.phone ? buildWhatsAppLink(order.phone, waText) : null;

  return (
    <div className="adm-drawer-backdrop" role="dialog" aria-modal="true" aria-label={isAr ? "تفاصيل الطلب" : "Order details"} onClick={onClose}>
      <div className="adm-drawer-panel" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="adm-drawer-head">
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--fg)", direction: "ltr", textAlign: isAr ? "right" : "left" }}>
              {isAr ? `تفاصيل الطلب #${order.id}` : `Order #${order.id}`}
            </h2>
            <p style={{ fontSize: 12.5, color: "var(--fg-muted)", marginTop: 4 }}>
              {new Date(order.createdAt).toLocaleString(isAr ? "ar-EG" : "en-EG", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
              {locationText ? ` • ${locationText}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="adm-icon-circle" aria-label={isAr ? "إغلاق" : "Close"}>
            <XIcon size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="adm-drawer-body">
          {/* Status selector */}
          <div className="adm-card adm-card--compact" style={{ background: "var(--bg)" }}>
            <div style={{ fontSize: 12.5, color: "var(--fg-muted)", marginBottom: 10 }}>
              {isAr ? "حالة الطلب (اضغط للتحديث)" : "Order Status (click to update)"}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ORDER_STATUS_OPTIONS.map((opt) => {
                const active = order.status === opt.code;
                const busy = updatingStatus === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    disabled={updatingStatus !== null}
                    onClick={() => handleStatusChange(opt.code)}
                    className={`adm-status adm-status--nodot ${active ? `adm-status--${opt.tone}` : "adm-status--neutral"}`}
                    style={{
                      cursor: updatingStatus ? "wait" : "pointer",
                      padding: "6px 13px",
                      fontWeight: active ? 700 : 500,
                      opacity: !active && updatingStatus ? 0.55 : 1,
                    }}
                  >
                    {busy ? "..." : (isAr ? opt.ar : opt.en)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Customer & Delivery */}
          <div className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                {isAr ? "بيانات العميل والتوصيل" : "Customer & Delivery"}
              </span>
              {waHref && (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--success"
                >
                  {isAr ? "تواصل واتساب" : "WhatsApp"}
                </a>
              )}
            </div>

            <div style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>{order.name}</div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, fontSize: 13, color: "var(--fg-body)", direction: "ltr", justifyContent: isAr ? "flex-end" : "flex-start" }}>
              {order.phone && (
                <a href={`tel:${order.phone}`} style={{ color: "var(--fg)", fontWeight: 500 }}>
                  {order.phone}
                </a>
              )}
              {order.email && (
                <>
                  <span style={{ color: "var(--fg-muted)" }}>•</span>
                  <span style={{ color: "var(--fg-muted)" }}>{order.email}</span>
                </>
              )}
            </div>

            <div style={{ fontSize: 13.5, color: "var(--fg-body)", lineHeight: 1.6 }}>
              {order.address || "—"}
              {locationText ? ` — ${locationText}` : ""}
            </div>
          </div>

          {/* Payment & Delivery Fee */}
          <div
            className="adm-card adm-card--compact"
            style={{
              background: "var(--bg)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>
                {paymentLabel(order.paymentMethod, isAr)}
              </div>
              <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                {isAr ? "طريقة الدفع • رسوم التوصيل" : "Payment method • Delivery fee"}
              </div>
            </div>
            <span className="adm-status adm-status--nodot adm-status--warning">
              {isAr ? "يُحدد عند التأكيد" : "Confirmed by phone"}
            </span>
          </div>

          {/* Fabrics Breakdown */}
          <div className="adm-card adm-card--compact" style={{ background: "var(--bg)", display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
              {isAr ? "الأقمشة المطلوبة (بالأمتار)" : "Ordered Fabrics (Meters)"}
            </div>

            {order.items.map((item) => (
              <div
                key={item.fabricId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  paddingBottom: 10,
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)" }}>
                    {isAr ? item.fabricNameAr || item.fabricNameEn : item.fabricNameEn || item.fabricNameAr}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--fg-muted)", marginTop: 2 }}>
                    {item.meters} {isAr ? "متر" : "m"} ×{" "}
                    {item.pricePerMeter > 0 ? formatPrice(item.pricePerMeter, locale) : (isAr ? "عند الاستفسار" : "On inquiry")}
                  </div>
                </div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)", whiteSpace: "nowrap" }}>
                  {item.lineTotal > 0 ? formatPrice(item.lineTotal, locale) : (isAr ? "عند الاستفسار" : "On inquiry")}
                </div>
              </div>
            ))}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: 2 }}>
              <span style={{ fontSize: 13.5, color: "var(--fg-muted)" }}>
                {isAr ? "الإجمالي الفرعي (بدون التوصيل)" : "Subtotal (excl. delivery)"}
              </span>
              <span style={{ fontSize: 18, fontWeight: 700, color: "var(--fg)" }}>
                {order.total > 0 ? formatPrice(order.total, locale) : "—"}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="adm-drawer-foot">
          <button
            type="button"
            disabled={updatingStatus !== null}
            onClick={async () => {
              if (order.status === "pending") {
                await handleStatusChange("confirmed");
              }
              if (waHref) window.open(waHref, "_blank", "noopener,noreferrer");
            }}
            className="adm-pill-btn adm-pill-btn--primary"
            style={{ flex: 1 }}
          >
            {isAr ? "تأكيد الطلب وإشعار العميل" : "Confirm & Notify Customer"}
          </button>
          <button type="button" onClick={() => window.print()} className="adm-pill-btn">
            {isAr ? "طباعة" : "Print"}
          </button>
        </div>
      </div>
    </div>
  );
}
