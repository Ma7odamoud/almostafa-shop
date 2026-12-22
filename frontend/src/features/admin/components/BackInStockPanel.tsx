// Back-in-stock requests: customers waiting for a sold-out fabric, and how they are told.
"use client";
import React, { useCallback, useEffect, useState } from "react";
import {
  adminService,
  type BackInStockFabric,
  type NotificationSettings,
} from "@/features/admin/services/admin";

export default function BackInStockPanel({ onError }: { onError: (err: unknown) => void }) {
  const [items, setItems] = useState<BackInStockFabric[] | null>(null);
  const [settings, setSettings] = useState<NotificationSettings | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, current] = await Promise.all([adminService.backInStock(), adminService.notificationSettings()]);
      setItems(list);
      setSettings(current);
    } catch (err) {
      onError(err);
    }
  }, [onError]);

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
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
      {settings && (
        <div style={card}>
          <h3 style={heading}>How customers are told</h3>
          <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
            <label style={option}>
              <input type="radio" name="channel" checked={settings.channel === "email"} disabled={saving}
                onChange={() => choose("email")} style={{ accentColor: "var(--action-bg)" }} />
              Email{!settings.emailConfigured && <span style={warn}> (email sending is not set up yet)</span>}
            </label>
            <label style={option}>
              <input type="radio" name="channel" checked={settings.channel === "whatsapp"}
                disabled={saving || !settings.whatsAppConfigured}
                onChange={() => choose("whatsapp")} style={{ accentColor: "var(--action-bg)" }} />
              WhatsApp{!settings.whatsAppConfigured && <span style={warn}> (needs a WhatsApp Business account first)</span>}
            </label>
          </div>
          <p style={{ color: "var(--fg-muted)", fontSize: "0.78rem", marginTop: "0.5rem" }}>
            When a fabric is back in stock, everyone waiting is told automatically. You can also message them yourself with the WhatsApp links below.
          </p>
        </div>
      )}

      {items && items.length === 0 && <p style={{ color: "var(--fg-muted)" }}>Nobody is waiting for a fabric right now.</p>}

      {items?.map((f) => (
        <div key={f.fabricId} style={card}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
            <strong style={{ color: "var(--fg)" }}>{f.nameEn || f.nameAr}</strong>
            <span style={{ color: f.availableMeters > 0 ? "var(--fg-body)" : "var(--color-error)", fontSize: "0.85rem" }}>
              {f.availableMeters > 0 ? `${f.availableMeters} m available` : "Still sold out"}{!f.listed && " · not on the website"}
            </span>
          </div>
          {f.customers.map((c) => (
            <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", padding: "0.4rem 0", borderTop: "1px solid var(--border)", fontSize: "0.85rem" }}>
              <span style={{ direction: "ltr", color: "var(--fg-body)" }}>
                {c.phone}{c.email ? ` · ${c.email}` : ""}
              </span>
              <span style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                <span style={{ color: "var(--fg-muted)", fontSize: "0.75rem" }}>{new Date(c.createdAt).toLocaleDateString()}</span>
                <a href={c.whatsAppLink} target="_blank" rel="noopener noreferrer" style={{ color: "var(--accent)" }}>WhatsApp</a>
              </span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

const card: React.CSSProperties = {
  backgroundColor: "var(--bg-card)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  padding: "1.25rem",
};
const heading: React.CSSProperties = {
  color: "var(--fg-muted)",
  fontSize: "0.75rem",
  textTransform: "uppercase",
  letterSpacing: "0.08em",
  marginBottom: "0.75rem",
};
const option: React.CSSProperties = { display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--fg-body)", fontSize: "0.9rem", cursor: "pointer" };
const warn: React.CSSProperties = { color: "var(--color-warning)", fontSize: "0.78rem" };
