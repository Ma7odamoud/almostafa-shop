// Contact & Tailoring Appointment page
"use client";
import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { CheckIcon, ClockIcon, EnvelopeIcon, MapPinIcon } from "@/components/ui/Icons";
import { STORE_SETTINGS } from "@/lib/constants/store";
import PageHeader from "@/components/ui/PageHeader";

function ContactContent() {
  const { locale } = useLang();
  const searchParams = useSearchParams();
  const isAr = locale === "ar";

  const initialType = searchParams.get("type") === "tailoring" ? "tailoring" : "inquiry";
  const initialFabric = searchParams.get("fabric") ?? "";

  const [mode, setMode] = useState<"inquiry" | "tailoring">(initialType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [garmentType, setGarmentType] = useState("suit");
  const [preferredDate, setPreferredDate] = useState("");
  const [fabricInterest, setFabricInterest] = useState(initialFabric);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const [copied, setCopied] = useState(false);

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    // Intentional: re-sync local UI state when the URL / selection changes (pre-existing behaviour).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (searchParams.get("type") === "tailoring") setMode("tailoring");
    const fab = searchParams.get("fabric");
    if (fab) setFabricInterest(fab);
  }, [searchParams]);

  function buildPayload() {
    const subject =
      mode === "tailoring"
        ? `Tailoring Request — ${name || "Customer"}`
        : `Inquiry — ${name || "Customer"}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      mode === "tailoring" ? `Garment: ${garmentType}` : null,
      mode === "tailoring" && fabricInterest ? `Fabric: ${fabricInterest}` : null,
      mode === "tailoring" && preferredDate ? `Preferred Date: ${preferredDate}` : null,
      "",
      message,
    ]
      .filter((x) => x !== null)
      .join("\n");
    return {
      subject,
      body,
      href: `mailto:${STORE_SETTINGS.EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    };
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCopied(false);
    setReady(true);
  }

  async function copyMessage() {
    const { subject, body } = buildPayload();
    const text = `To: ${STORE_SETTINGS.EMAIL}\nSubject: ${subject}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      /* clipboard unavailable */
    }
  }

  const tabs = [
    { key: "inquiry" as const, ar: "استفسار عام", en: "General Inquiry" },
    { key: "tailoring" as const, ar: "حجز موعد / طلب تفصيل", en: "Tailoring Appointment" },
  ];
  const garments = [
    { key: "suit", ar: "بدلة كاملة", en: "Full Suit" },
    { key: "jacket", ar: "جاكيت", en: "Jacket" },
    { key: "trousers", ar: "بنطلون", en: "Trousers" },
    { key: "coat", ar: "معطف", en: "Coat" },
  ];

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["تواصل", "*معنا*"] : ["Contact", "*us*"]} />

      <div className="ds-container contact-layout">
        {/* Contact info */}
        <aside className="contact-info" data-stagger="">
          <InfoBlock index={0} icon={<EnvelopeIcon size={20} />} label={t(locale, "contactEmail")}>
            <a href={`mailto:${STORE_SETTINGS.EMAIL}`} className="ds-link contact-info__mail">
              {STORE_SETTINGS.EMAIL}
            </a>
          </InfoBlock>
          <InfoBlock index={1} icon={<MapPinIcon size={20} />} label={t(locale, "contactAddress")}>
            <span>{isAr ? STORE_SETTINGS.ADDRESS_AR : STORE_SETTINGS.ADDRESS_EN}</span>
          </InfoBlock>
          <InfoBlock index={2} icon={<ClockIcon size={20} />} label={t(locale, "contactHours")}>
            <span>{isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN}</span>
          </InfoBlock>
        </aside>

        {/* Contact / Tailoring form */}
        <div className="ds-card contact-form-card">
          <div className="ds-tabs contact-tabs" role="group" aria-label={isAr ? "نوع الطلب" : "Request type"}>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className="ds-tab"
                aria-pressed={mode === tab.key}
                onClick={() => {
                  setMode(tab.key);
                  setReady(false);
                }}
              >
                {isAr ? tab.ar : tab.en}
              </button>
            ))}
          </div>

          {ready ? (
            <div className="contact-sent ds-enter" role="status">
              <span className="contact-sent__icon" aria-hidden="true">
                <EnvelopeIcon size={24} />
              </span>
              <p className="ds-body">
                {isAr
                  ? "رسالتك جاهزة للإرسال. افتح تطبيق البريد لإرسالها مباشرة، أو انسخ نص الرسالة وأرسله لنا على بريدنا."
                  : "Your request is ready to send. Open your email app to send it directly, or copy the message below."}
              </p>
              <div className="ds-actions" style={{ justifyContent: "center" }}>
                <a href={buildPayload().href} className="ds-btn ds-btn--action">
                  <EnvelopeIcon size={16} />
                  <span>{isAr ? "إرسال عبر تطبيق البريد" : "Open in Email App"}</span>
                </a>
                <button type="button" onClick={copyMessage} className="ds-btn ds-btn--ghost">
                  {copied && <CheckIcon size={16} />}
                  <span>
                    {copied
                      ? isAr ? "تم النسخ" : "Copied"
                      : isAr ? "نسخ الرسالة والبريد" : "Copy message & email"}
                  </span>
                </button>
              </div>
              <button type="button" onClick={() => setReady(false)} className="ds-link" style={{ fontSize: 14, color: "var(--text-soft)", background: "none", border: 0, cursor: "pointer", minHeight: 44 }}>
                {isAr ? "تعديل البيانات" : "Edit details"}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="contact-form" key={mode}>
              <FormField id="c-name" label={isAr ? "الاسم" : "Name"} value={name} onChange={setName} type="text" required autoComplete="name" />
              <FormField id="c-email" label={isAr ? "البريد الإلكتروني" : "Email"} value={email} onChange={setEmail} type="email" required autoComplete="email" />

              {mode === "tailoring" && (
                <div className="contact-form__extra ds-enter">
                  <div className="ds-field">
                    <span className="ds-field-label" id="c-garment">{isAr ? "نوع التفصيل المطلوب" : "Garment Type"}</span>
                    <div className="ds-tabs ds-tabs--chips" role="group" aria-labelledby="c-garment">
                      {garments.map((g) => (
                        <button
                          key={g.key}
                          type="button"
                          className="ds-tab"
                          aria-pressed={garmentType === g.key}
                          onClick={() => setGarmentType(g.key)}
                        >
                          {isAr ? g.ar : g.en}
                        </button>
                      ))}
                    </div>
                  </div>

                  <FormField
                    id="c-fabric"
                    label={isAr ? "القماش المختار (اختياري)" : "Selected Fabric (Optional)"}
                    value={fabricInterest}
                    onChange={setFabricInterest}
                    type="text"
                  />

                  <FormField
                    id="c-date"
                    label={isAr ? "الموعد المفضل للزيارة" : "Preferred Appointment Date"}
                    value={preferredDate}
                    onChange={setPreferredDate}
                    type="date"
                    min={today}
                    hint={isAr ? "المعرض مفتوح من السبت إلى الخميس (مغلق الجمعة)." : "Showroom open Saturday – Thursday (closed Fridays)."}
                  />
                </div>
              )}

              <div className="ds-field">
                <label htmlFor="c-message">{t(locale, "yourMessage")}</label>
                <textarea id="c-message" value={message} onChange={(e) => setMessage(e.target.value)} required rows={4} />
              </div>

              <button type="submit" className="ds-btn ds-btn--action contact-form__submit">
                {mode === "tailoring"
                  ? isAr
                    ? "تجهيز طلب التفصيل"
                    : "Prepare Appointment Request"
                  : isAr
                    ? "تجهيز الرسالة"
                    : "Prepare Message"}
              </button>
            </form>
          )}
        </div>
      </div>

      <style jsx global>{`
        .contact-layout { display: grid; gap: 24px; align-items: start; }
        .contact-info { display: flex; flex-direction: column; gap: 12px; }
        .contact-info__item { display: flex; gap: 16px; align-items: flex-start; }
        .contact-info__icon {
          width: 44px;
          height: 44px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          background: var(--surface);
          border: 1px solid var(--hairline);
          color: var(--text-strong);
        }
        .contact-info__item .ds-label { color: var(--text-soft); margin-bottom: 4px; display: block; }
        .contact-info__item > div { color: var(--text-strong); font-size: 15px; line-height: 1.6; min-width: 0; }
        .contact-info__mail { word-break: break-all; color: var(--text-strong); display: inline-flex; min-height: 44px; align-items: center; }
        .contact-form-card { display: flex; flex-direction: column; gap: 24px; }
        .contact-tabs { width: 100%; display: grid; grid-template-columns: 1fr 1fr; }
        .contact-tabs .ds-tab { white-space: normal; text-align: center; line-height: 1.3; }
        .contact-form, .contact-form__extra { display: flex; flex-direction: column; gap: 16px; }
        .contact-form__submit { width: 100%; min-height: 52px; margin-top: 8px; }
        .contact-sent { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; padding-block: 24px; }
        .contact-sent__icon {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--text-strong);
          background: var(--surface);
          border: 1px solid var(--hairline);
        }
        .contact-sent .ds-body { color: var(--text-strong); max-width: 44ch; }
        @media (min-width: 900px) {
          .contact-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr); gap: 48px; }
          .contact-info { position: sticky; top: calc(var(--nav-h) + var(--nav-top) + 24px); gap: 24px; }
        }
      `}</style>
    </div>
  );
}

export default function ContactPage() {
  return (
    <Suspense fallback={<div className="ds-page" style={{ minHeight: "60svh" }} />}>
      <ContactContent />
    </Suspense>
  );
}

function InfoBlock({ index, icon, label, children }: { index: number; icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="contact-info__item" data-reveal="" style={{ "--i": index } as React.CSSProperties}>
      <span className="contact-info__icon" aria-hidden="true">{icon}</span>
      <div>
        <span className="ds-label">{label}</span>
        {children}
      </div>
    </div>
  );
}

function FormField({ id, label, value, onChange, type, required, autoComplete, min, hint }: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  required?: boolean;
  autoComplete?: string;
  min?: string;
  hint?: string;
}) {
  return (
    <div className="ds-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        autoComplete={autoComplete}
        min={min}
        aria-describedby={hint ? `${id}-hint` : undefined}
      />
      {hint && <p id={`${id}-hint`} className="ds-field-hint">{hint}</p>}
    </div>
  );
}
