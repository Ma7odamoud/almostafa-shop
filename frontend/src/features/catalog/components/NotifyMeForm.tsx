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
    return <p role="status" className="ds-card" style={{ color: "var(--color-success)" }}>{done}</p>;
  }

  return (
    <form onSubmit={submit} className="ds-card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      <h2 className="ds-card-title">{t(locale, "notifyTitle")}</h2>
      <p className="ds-body" style={{ color: "var(--text-soft)", fontSize: "14px" }}>{t(locale, "notifyIntro")}</p>
      <div className="ds-field">
        <label htmlFor={`notify-phone-${fabricId}`}>{t(locale, "notifyPhone")}</label>
        <input id={`notify-phone-${fabricId}`} type="tel" required inputMode="tel" autoComplete="tel" dir="ltr" placeholder="01012345678"
          value={phone} onChange={(e) => setPhone(e.target.value)} />
      </div>
      <div className="ds-field">
        <label htmlFor={`notify-email-${fabricId}`}>{t(locale, "notifyEmail")}</label>
        <input id={`notify-email-${fabricId}`} type="email" required autoComplete="email" dir="ltr"
          value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <label style={{ display: "flex", gap: "10px", alignItems: "flex-start", color: "var(--text)", fontSize: "14px", cursor: "pointer" }}>
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)}
          style={{ accentColor: "var(--action-bg)", width: 18, height: 18, marginTop: 2, flexShrink: 0 }} />
        <span>{t(locale, "notifyConsent")}</span>
      </label>
      {error && <p role="alert" className="ds-field-error">{error}</p>}
      <button type="submit" disabled={sending} className="ds-btn ds-btn--action" style={{ width: "100%", minHeight: 48 }}>
        {sending ? t(locale, "loading") : t(locale, "notifySubmit")}
      </button>
    </form>
  );
}
