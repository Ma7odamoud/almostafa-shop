// Contact & Tailoring Appointment page
"use client";
import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { CheckIcon, ClockIcon, EnvelopeIcon, MapPinIcon } from "@/components/ui/Icons";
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
  const [sent, setSent] = useState(false);

  useEffect(() => {
    // Intentional: re-sync local UI state when the URL / selection changes (pre-existing behaviour).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (searchParams.get("type") === "tailoring") setMode("tailoring");
    const fab = searchParams.get("fabric");
    if (fab) setFabricInterest(fab);
  }, [searchParams]);

  function buildMailtoHref() {
    const subject =
      mode === "tailoring"
        ? `Tailoring Request — ${name || "Customer"}`
        : `Inquiry — ${name || "Customer"}`;
    const bodyLines = [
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

    return `mailto:contactalmostafainfo@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines)}`;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(true);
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
            <a href="mailto:contactalmostafainfo@gmail.com" className="ds-link contact-info__mail">
              contactalmostafainfo@gmail.com
            </a>
          </InfoBlock>
          <InfoBlock index={1} icon={<MapPinIcon size={20} />} label={t(locale, "contactAddress")}>
            <span>{isAr ? "وسط البلد، القاهرة، مصر" : "Downtown Cairo, Egypt"}</span>
          </InfoBlock>
          <InfoBlock index={2} icon={<ClockIcon size={20} />} label={t(locale, "contactHours")}>
            <span>{isAr ? "السبت – الخميس: 10:00 ص – 10:00 م" : "Sat – Thu: 10:00 AM – 10:00 PM"}</span>
          </InfoBlock>
        </aside>

        {/* Contact / Tailoring form */}
        <div className="ds-card contact-form-card ds-enter" style={{ "--i": 2 } as React.CSSProperties}>
          <div className="ds-tabs contact-tabs" role="group" aria-label={isAr ? "نوع الطلب" : "Request type"}>
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className="ds-tab"
                aria-pressed={mode === tab.key}
                onClick={() => {
                  setMode(tab.key);
                  setSent(false);
                }}
              >
                {isAr ? tab.ar : tab.en}
              </button>
            ))}
          </div>

          {sent ? (
            <div className="contact-sent ds-enter" role="status">
              <span className="contact-sent__icon" aria-hidden="true">
                <CheckIcon size={24} />
              </span>
              <p className="ds-body">{t(locale, "messageSent")}</p>
              <a href={buildMailtoHref()} className="ds-btn ds-btn--action">
                <EnvelopeIcon size={16} />
                <span>{isAr ? "إرسال عبر تطبيق البريد" : "Open in Email App"}</span>
              </a>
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
                    ? "تأكيد طلب التفصيل"
                    : "Request Appointment"
                  : t(locale, "send")}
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
          color: var(--color-success);
          background: color-mix(in srgb, var(--color-success) 15%, transparent);
        }
        .contact-sent .ds-body { color: var(--text-strong); max-width: 40ch; }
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

function FormField({ id, label, value, onChange, type, required, autoComplete }: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <div className="ds-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} required={required} autoComplete={autoComplete} />
    </div>
  );
}
