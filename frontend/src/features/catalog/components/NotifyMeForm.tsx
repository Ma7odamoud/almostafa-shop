// "Notify me when it's back" form, shown instead of "add to cart" on a sold-out fabric.
"use client";
import React, { useState } from "react";
import { t, type Locale } from "@/lib/i18n";
import { catalogService } from "@/features/catalog/services/catalog";
import { errorMessage } from "@/lib/api/errors";

export default function NotifyMeForm({ fabricId, locale }: { fabricId: string; locale: Locale }) {
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const result = await catalogService.notifyMe(fabricId, { phone, email: email.trim() || null, consent });
      setDone(t(locale, result.alreadyWaiting ? "notifyAlready" : "notifyDone"));
    } catch (err) {
      setError(errorMessage(err, locale));
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return <p role="status" style={{ ...box, color: "#6fca6f" }}>{done}</p>;
  }

  return (
    <form onSubmit={submit} style={{ ...box, display: "flex", flexDirection: "column", gap: "0.65rem" }}>
      <h2 style={{ color: "var(--fg)", fontSize: "0.98rem", fontWeight: 600 }}>{t(locale, "notifyTitle")}</h2>
      <p style={{ color: "var(--fg-muted)", fontSize: "0.85rem" }}>{t(locale, "notifyIntro")}</p>
      <label style={label}>
        {t(locale, "notifyPhone")}
        <input type="tel" required inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01012345678"
          value={phone} onChange={(e) => setPhone(e.target.value)} style={input} />
      </label>
      <label style={label}>
        {t(locale, "notifyEmail")}
        <input type="email" required autoComplete="email" dir="ltr"
          value={email} onChange={(e) => setEmail(e.target.value)} style={input} />
      </label>
      <label style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start", color: "var(--fg-body)", fontSize: "0.85rem", cursor: "pointer" }}>
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)}
          style={{ accentColor: "var(--gold-light)", marginTop: 3 }} />
        {t(locale, "notifyConsent")}
      </label>
      {error && <p role="alert" style={{ color: "#e55", fontSize: "0.85rem" }}>{error}</p>}
      <button type="submit" disabled={sending} style={button}>
        {sending ? t(locale, "loading") : t(locale, "notifySubmit")}
      </button>
    </form>
  );
}

const box: React.CSSProperties = {
  background: "var(--bg-card)",
  border: "1px solid var(--border-subtle)",
  borderRadius: "var(--radius-sm)",
  padding: "1rem",
};
const label: React.CSSProperties = { display: "flex", flexDirection: "column", gap: "0.3rem", color: "var(--fg-muted)", fontSize: "0.8rem" };
const input: React.CSSProperties = {
  background: "var(--bg)",
  border: "1px solid var(--border)",
  color: "var(--fg-body)",
  borderRadius: "var(--radius-sm)",
  padding: "0.6rem 0.75rem",
  fontSize: "0.95rem",
};
const button: React.CSSProperties = {
  minHeight: 48,
  background: "var(--btn-bg)",
  color: "var(--btn-fg)",
  border: "none",
  borderRadius: "var(--radius-sm)",
  fontSize: "0.95rem",
  fontWeight: 600,
  cursor: "pointer",
};
