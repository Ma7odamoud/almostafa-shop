"use client";
import React, { useCallback, useEffect, useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import {
  adminService,
  type BackInStockFabric,
  type NotificationSettings,
} from "@/features/admin/services/admin";

export default function BackInStockPanel({
  onError,
  onCountChange,
}: {
  onError: (err: unknown) => void;
  onCountChange?: (totalWaiting: number) => void;
}) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [items, setItems] = useState<BackInStockFabric[] | null>(null);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, current] = await Promise.all([
        adminService.backInStock(),
        adminService.notificationSettings(),
      ]);
      setItems(list);
      setSettings(current);
      const count = list.reduce((sum, f) => sum + f.customers.length, 0);
      onCountChange?.(count);
    } catch (err) {
      onError(err);
    }
  }, [onError, onCountChange]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function choose(channel: "email" | "whatsapp") {
    setSaving(true);
    try {
      setSettings(await adminService.setNotificationChannel(channel));
    } catch (err) {
      onError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="adm-page-head">
        <div>
          <h1 className="adm-page-title">{isAr ? "طلبات التنبيه عند التوفر" : "Back-in-Stock Requests"}</h1>
          <p className="adm-page-sub">
            {isAr
              ? "العملاء المنتظرون لعودة الأقمشة النافدة مع روابط واتساب مباشرة وإعدادات الإشعار التلقائي"
              : "Customers waiting for sold-out fabrics with direct WhatsApp links and automatic alert channel settings."}
          </p>
        </div>
      </div>

      {/* Notification Channel Selector */}
      {settings && (
        <section className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: "var(--fg)" }}>
            {isAr ? "قناة إشعار العملاء تلقائياً عند توفر القماش" : "Automatic Back-in-Stock Notification Channel"}
          </h2>

          <div className="adm-field-row">
            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "16px 18px",
                borderRadius: 14,
                background: "var(--bg)",
                border: settings.channel === "email" ? "1.5px solid var(--fg)" : "1px solid var(--border-subtle)",
                cursor: saving ? "wait" : "pointer",
              }}
            >
              <input
                type="radio"
                name="channel"
                checked={settings.channel === "email"}
                disabled={saving}
                onChange={() => choose("email")}
                style={{ width: 18, height: 18, accentColor: "var(--action-bg)", flexShrink: 0 }}
              />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--fg)" }}>
                  {isAr ? "البريد الإلكتروني (Email)" : "Email"}
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    marginTop: 3,
                    color: settings.emailConfigured ? "var(--color-success)" : "var(--color-warning)",
                  }}
                >
                  {settings.emailConfigured
                    ? (isAr ? "مُفعّل وجاهز — يُرسل رسالة واحدة تلقائياً عند عودة المخزون" : "Configured & ready — sends one alert automatically when restocked")
                    : (isAr ? "لم يتم تفعيل إرسال البريد الإلكتروني بعد" : "Email sending is not configured yet")}
                </div>
              </div>
            </label>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "16px 18px",
                borderRadius: 14,
                background: "var(--bg)",
                border: settings.channel === "whatsapp" ? "1.5px solid var(--fg)" : "1px solid var(--border-subtle)",
                cursor: saving || !settings.whatsAppConfigured ? "not-allowed" : "pointer",
                opacity: !settings.whatsAppConfigured ? 0.75 : 1,
              }}
            >
              <input
                type="radio"
                name="channel"
                checked={settings.channel === "whatsapp"}
                disabled={saving || !settings.whatsAppConfigured}
                onChange={() => choose("whatsapp")}
                style={{ width: 18, height: 18, accentColor: "var(--action-bg)", flexShrink: 0 }}
              />
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--fg)" }}>
                  {isAr ? "واتساب (WhatsApp Business)" : "WhatsApp Business"}
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    marginTop: 3,
                    color: settings.whatsAppConfigured ? "var(--color-success)" : "var(--color-warning)",
                  }}
                >
                  {settings.whatsAppConfigured
                    ? (isAr ? "مُفعّل وجاهز للإرسال التلقائي" : "Configured & ready for automatic alerts")
                    : (isAr ? "يحتاج ربط حساب واتساب أعمال للإرسال التلقائي" : "Needs a WhatsApp Business account first")}
                </div>
              </div>
            </label>
          </div>
        </section>
      )}

      {/* Waiting Customers Grouped by Fabric */}
      {items === null ? (
        <div className="adm-card" style={{ textAlign: "center", color: "var(--fg-muted)" }}>
          {isAr ? "جارٍ تحميل طلبات التنبيه..." : "Loading back-in-stock requests..."}
        </div>
      ) : items.length === 0 ? (
        <div className="adm-card" style={{ textAlign: "center", color: "var(--fg-muted)", padding: 36 }}>
          {isAr ? "لا يوجد عملاء بالانتظار لأي قماش حالياً." : "Nobody is waiting for a fabric right now."}
        </div>
      ) : (
        items.map((f) => {
          const soldOut = f.availableMeters <= 0;
          return (
            <section key={f.fabricId} className="adm-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--fg)" }}>
                    {isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr}
                  </h3>
                  <div style={{ fontSize: 12.5, color: "var(--fg-muted)", marginTop: 2 }}>
                    {f.fabricId} • {f.customers.length} {isAr ? "عملاء بالانتظار" : "waiting"}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <span style={{ fontSize: 13, color: soldOut ? "var(--color-error)" : "var(--color-warning)", fontWeight: 500 }}>
                    {soldOut
                      ? (isAr ? "نفد المخزون — 0 متر" : "Sold out — 0 m")
                      : (isAr ? `توفر مجدداً — ${f.availableMeters} متر متاح` : `Restocked — ${f.availableMeters} m available`)}
                  </span>
                  <span className={`adm-status ${soldOut ? "adm-status--error" : "adm-status--warning"}`}>
                    {soldOut ? (isAr ? "نفد" : "Sold out") : (isAr ? "مخزون منخفض" : "Low stock")}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {f.customers.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 12,
                      flexWrap: "wrap",
                      padding: "11px 14px",
                      borderRadius: 12,
                      background: "var(--bg)",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <div style={{ fontSize: 13.5, color: "var(--fg)", direction: "ltr" }}>
                      <strong>{c.phone}</strong>
                      {c.email ? <span style={{ color: "var(--fg-muted)" }}> • {c.email}</span> : null}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12.5, color: "var(--fg-muted)" }}>
                        {new Date(c.createdAt).toLocaleDateString(isAr ? "ar-EG" : "en-EG")}
                      </span>
                      <a
                        href={c.whatsAppLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="adm-pill-btn adm-pill-btn--sm adm-pill-btn--success"
                      >
                        {isAr ? "إرسال رسالة واتساب" : "Send WhatsApp"}
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
