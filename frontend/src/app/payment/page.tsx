// Checkout page. Orders are priced by the backend and confirmed by phone before dispatch.
"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { useCart } from "@/features/cart/cart-context";
import { t, type TranslationKey } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { ordersService, type CheckoutOptions } from "@/features/checkout/services/orders";
import { ApiError, errorMessage } from "@/lib/api/errors";
import PageHeader from "@/components/ui/PageHeader";
import { CheckIcon } from "@/components/ui/Icons";

// Same rule as the backend: 010 / 011 / 012 / 015 mobiles, with optional +20 / 0020 prefix and separators.
const EGYPT_MOBILE = /^(?:\+?20|0020)?0?1[0125]\d{8}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toAsciiDigits(value: string) {
  return value.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

interface Confirmation { orderId: string; phone: string }

export default function PaymentPage() {
  const { locale } = useLang();
  const { items, total, clearCart } = useCart();
  const router = useRouter();

  const [options, setOptions] = useState<CheckoutOptions | null>(null);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [area, setArea] = useState("");
  const [address, setAddress] = useState("");
  const [method, setMethod] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  // One key per checkout attempt; kept across retries so a resubmission can never create a second order.
  const idempotencyKey = useRef<string | null>(null);

  const loadOptions = useCallback((signal?: AbortSignal) => {
    setOptionsLoading(true);
    setOptionsError(false);
    ordersService
      .options(signal)
      .then((data) => {
        setOptions(data);
        setOptionsLoading(false);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setOptionsError(true);
        setOptionsLoading(false);
      });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadOptions(controller.signal);
    return () => controller.abort();
  }, [loadOptions]);

  const isAr = locale === "ar";

  if (confirmation) {
    return (
      <div className="ds-page">
        <div className="ds-container">
          <div className="ds-narrow pay-done">
            <span className="pay-done__icon ds-enter" aria-hidden="true">
              <CheckIcon size={28} />
            </span>
            <h1 className="ds-page-title ds-enter" style={{ "--i": 1 } as React.CSSProperties}>
              {t(locale, "orderConfirm")}
            </h1>
            <div className="ds-card ds-enter" style={{ "--i": 2, display: "flex", flexDirection: "column", gap: 12, textAlign: "start" } as React.CSSProperties}>
              <div>
                <p className="ds-label" style={{ color: "var(--text-soft)" }}>{t(locale, "orderNumber")}</p>
                <p style={{ color: "var(--text-strong)", fontSize: 20, letterSpacing: "0.04em", direction: "ltr", textAlign: "start" }}>{confirmation.orderId}</p>
              </div>
              <p className="ds-body">{t(locale, "orderConfirmMsg")}</p>
              <p className="ds-body" style={{ color: "var(--text-soft)" }}>
                {t(locale, "orderNextStep").replace("{phone}", confirmation.phone)}
              </p>
            </div>
            <button type="button" onClick={() => router.push("/fabrics")} className="ds-btn ds-btn--action ds-enter" style={{ "--i": 3, minHeight: 52 } as React.CSSProperties}>
              {t(locale, "continueShopping")}
            </button>
          </div>
        </div>
        <style>{`
          .pay-done { margin: 0 auto; padding-top: clamp(24px, 5vw, 64px); display: flex; flex-direction: column; align-items: center; gap: 24px; text-align: center; }
          .pay-done__icon { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center; background: var(--surface-raised); border: 1px solid var(--hairline); color: var(--color-success); }
        `}</style>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="ds-page">
        <PageHeader lines={isAr ? ["إتمام", "*الطلب*"] : ["Complete your", "*order*"]} />
        <div className="ds-container">
          <div className="ds-narrow pay-empty" data-reveal="">
            <p className="ds-card-title">{t(locale, "cartEmpty")}</p>
            <p className="ds-body" style={{ color: "var(--text-soft)", maxWidth: "46ch" }}>
              {isAr
                ? "اختر الأقمشة والأمتار المطلوبة أولاً ثم عد لإتمام طلبك."
                : "Choose your fabrics and required meterage first, then return to complete your order."}
            </p>
            <Link href="/fabrics" className="ds-btn ds-btn--action" style={{ minHeight: 48 }}>
              {t(locale, "continueShopping")}
            </Link>
          </div>
        </div>
        <style>{`
          .pay-empty { display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding-block: 24px 48px; border-top: 1px solid var(--hairline); }
        `}</style>
      </div>
    );
  }

  function validate(): boolean {
    const e: Record<string, string> = {};
    const phoneDigits = toAsciiDigits(phone).replace(/[\s\-().]/g, "");
    if (!name.trim()) e.name = t(locale, "nameRequired");
    if (!phoneDigits) e.phone = t(locale, "phoneRequired");
    else if (!EGYPT_MOBILE.test(phoneDigits)) e.phone = t(locale, "phoneInvalid");
    if (email.trim() && !EMAIL.test(email.trim())) e.email = t(locale, "emailInvalid");
    if (!governorate) e.governorate = t(locale, "governorateRequired");
    if (!area.trim()) e.area = t(locale, "areaRequired");
    if (!address.trim()) e.address = t(locale, "addressRequired");
    if (!method) e.method = t(locale, "methodRequired");
    setErrors(e);
    const firstKey = Object.keys(e)[0];
    if (firstKey) {
      const el =
        firstKey === "method"
          ? document.querySelector<HTMLElement>('input[name="method"]')
          : document.getElementById(firstKey);
      el?.focus();
    }
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate() || submitting) return;
    idempotencyKey.current ??= crypto.randomUUID();
    setSubmitting(true);
    setSubmitError("");
    try {
      // Only ids and quantities are sent; the server prices the order from the catalogue.
      const result = await ordersService.place({
        items: items.map((i) => ({ fabricId: i.fabricId, meters: i.meters })),
        name,
        phone,
        email: email.trim() || null,
        governorate,
        area,
        address,
        paymentMethod: method,
      }, idempotencyKey.current);
      idempotencyKey.current = null;
      clearCart();
      setConfirmation({ orderId: result.orderId, phone: toAsciiDigits(phone).trim() });
      window.scrollTo({ top: 0 });
    } catch (err) {
      if (err instanceof ApiError && err.code === "validation_failed") {
        // Show the server's field messages next to the matching inputs.
        const fieldErrors: Record<string, string> = {};
        for (const [field, messages] of Object.entries(err.fieldErrors)) fieldErrors[field === "paymentMethod" ? "method" : field] = messages[0];
        setErrors(fieldErrors);
      }
      setSubmitError(
        err instanceof ApiError && err.code === "fabric_unavailable"
          ? (locale === "ar"
              ? "بعض الأقمشة في سلتك لم تعد متاحة. يرجى تحديث السلة ثم المحاولة مرة أخرى."
              : "Some fabrics in your cart are no longer available. Please update your cart and try again.")
          : errorMessage(err, locale)
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["إتمام", "*الطلب*"] : ["Complete your", "*order*"]} />

      <div className="ds-container">
        <div className="pay-grid">
          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="pay-form" data-reveal="">
            {optionsError && (
              <div role="alert" className="ds-card pay-alert">
                <p className="ds-field-error" style={{ fontSize: 14 }}>
                  {isAr
                    ? "تعذر تحميل مناطق التوصيل وطرق الدفع. تحقق من الاتصال وحاول مرة أخرى."
                    : "Could not load delivery areas and payment methods. Please check your connection and try again."}
                </p>
                <button type="button" className="ds-btn ds-btn--ghost ds-btn--sm" onClick={() => loadOptions()}>
                  {isAr ? "إعادة المحاولة" : "Retry"}
                </button>
              </div>
            )}

            <Field id="name" label={t(locale, "yourName")} value={name} onChange={setName} error={errors.name} autoComplete="name" />
            <Field
              id="phone"
              label={t(locale, "yourPhone")}
              hint={t(locale, "phoneHint")}
              value={phone}
              onChange={setPhone}
              error={errors.phone}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="01XXXXXXXXX"
              ltr
            />
            <Field id="email" label={t(locale, "yourEmail")} value={email} onChange={setEmail} error={errors.email} type="email" autoComplete="email" ltr />

            {/* Delivery */}
            <div className="ds-field">
              <label htmlFor="governorate">{t(locale, "governorate")}</label>
              <select
                id="governorate"
                value={governorate}
                onChange={(e) => setGovernorate(e.target.value)}
                autoComplete="address-level1"
                disabled={optionsLoading}
                aria-invalid={!!errors.governorate}
                aria-describedby={errors.governorate ? "governorate-error" : "governorate-hint"}
              >
                <option value="">
                  {optionsLoading
                    ? t(locale, "loading")
                    : isAr ? "اختر المحافظة" : "Select governorate"}
                </option>
                {(options?.governorates ?? []).map((g) => (
                  <option key={g.value} value={g.value}>{isAr ? g.labelAr : g.labelEn}</option>
                ))}
              </select>
              <p id="governorate-hint" className="ds-field-hint">{t(locale, "deliveryAreasNote")}</p>
              {errors.governorate && <p id="governorate-error" className="ds-field-error">{errors.governorate}</p>}
            </div>
            <Field id="area" label={t(locale, "area")} value={area} onChange={setArea} error={errors.area} autoComplete="address-level2" />
            <Field id="address" label={t(locale, "yourAddress")} value={address} onChange={setAddress} error={errors.address} multiline autoComplete="street-address" />

            {/* Payment method */}
            <fieldset style={{ border: "none", padding: 0, margin: 0 }} className="ds-field" aria-describedby={errors.method ? "method-error" : undefined}>
              <legend className="ds-field-label" style={{ marginBottom: 8 }}>{t(locale, "paymentMethod")}</legend>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {optionsLoading && (
                  <p className="ds-field-hint">{t(locale, "loading")}</p>
                )}
                {!optionsLoading && (options?.paymentMethods ?? []).map((opt) => {
                  const selected = method === opt.value;
                  return (
                    <label key={opt.value} className="ds-choice">
                      <input
                        type="radio"
                        name="method"
                        value={opt.value}
                        checked={selected}
                        onChange={() => setMethod(opt.value)}
                      />
                      <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span style={{ color: "var(--text-strong)", fontSize: 15, fontWeight: 500 }}>{isAr ? opt.labelAr : opt.labelEn}</span>
                        <span className="ds-field-hint" style={{ lineHeight: 1.5 }}>
                          {t(locale, `payNote_${opt.value}` as TranslationKey)}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
              {errors.method && <p id="method-error" className="ds-field-error">{errors.method}</p>}
            </fieldset>

            {submitError && (
              <p role="alert" className="ds-field-error" style={{ fontSize: 14 }}>{submitError}</p>
            )}

            <button
              type="submit"
              disabled={submitting || optionsError}
              className="ds-btn ds-btn--action"
              style={{ width: "100%", minHeight: 56, fontSize: 16, opacity: submitting || optionsError ? 0.55 : 1 }}
            >
              {submitting ? t(locale, "loading") : t(locale, "placeOrder")}
            </button>
          </form>

          {/* Order summary — shown first on phones so customers see what they are ordering */}
          <aside className="pay-summary ds-card" data-reveal="">
            <h2 className="ds-card-title" style={{ marginBottom: 8 }}>{t(locale, "orderSummary")}</h2>
            {items.map((item) => {
              const itemName = isAr ? item.fabricNameAr : item.fabricNameEn;
              return (
                <div key={item.fabricId} className="pay-line">
                  <div>
                    <p style={{ color: "var(--text-strong)", fontSize: 15 }}>{itemName}</p>
                    <p className="ds-label" style={{ color: "var(--text-soft)", marginTop: 2 }}>
                      {item.meters} {t(locale, "meters")}
                    </p>
                  </div>
                  <span className="ds-price" style={{ whiteSpace: "nowrap" }}>
                    {item.pricePerMeter > 0 ? formatPrice(item.meters * item.pricePerMeter, locale) : "—"}
                  </span>
                </div>
              );
            })}
            <div className="pay-line">
              <span style={{ fontSize: 15 }}>{t(locale, "deliveryFee")}</span>
              <span style={{ color: "var(--text-soft)", fontSize: 14 }}>{t(locale, "deliveryFeeTbc")}</span>
            </div>
            <div className="pay-line" style={{ borderBottom: 0, color: "var(--text-strong)" }}>
              <span style={{ fontWeight: 500 }}>{t(locale, "total")}</span>
              <span className="ds-price" style={{ fontSize: 20 }}>
                {total > 0 ? formatPrice(total, locale) : t(locale, "demoPrice")}
              </span>
            </div>
            <p className="ds-field-hint" style={{ lineHeight: 1.6 }}>
              {t(locale, "deliveryNote")}{" "}
              <Link href="/shipping-policy" className="ds-link" style={{ color: "var(--text-strong)", textDecorationColor: "currentColor" }}>
                {isAr ? "سياسة الشحن والقص" : "Shipping & cutting policy"}
              </Link>
            </p>
          </aside>
        </div>
      </div>

      <style>{`
        .pay-grid { display: grid; gap: 24px; align-items: start; }
        .pay-form { display: flex; flex-direction: column; gap: 20px; }
        .pay-alert { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-color: color-mix(in srgb, var(--color-error) 45%, transparent); }
        .pay-summary { order: -1; display: flex; flex-direction: column; gap: 4px; }
        .pay-line { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--hairline); color: var(--text); }
        @media (min-width: 900px) {
          .pay-grid { grid-template-columns: minmax(0, 1.4fr) minmax(300px, 1fr); gap: 48px; }
          .pay-summary { order: 0; position: sticky; top: calc(var(--nav-h) + var(--nav-top) + 24px); }
        }
      `}</style>
    </div>
  );
}

function Field({ id, label, hint, value, onChange, error, multiline, type = "text", inputMode, autoComplete, placeholder, ltr }: {
  id: string;
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  multiline?: boolean;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  placeholder?: string;
  ltr?: boolean;
}) {
  const style: React.CSSProperties = {
    direction: ltr ? "ltr" : undefined,
    textAlign: ltr ? "start" : undefined,
  };
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="ds-field">
      <label htmlFor={id}>{label}</label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={style}
          rows={3}
          autoComplete={autoComplete}
          aria-invalid={!!error}
          aria-describedby={describedBy}
        />
      ) : (
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={style}
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-invalid={!!error}
          aria-describedby={describedBy}
        />
      )}
      {hint && !error && <p id={`${id}-hint`} className="ds-field-hint">{hint}</p>}
      {error && <p id={`${id}-error`} className="ds-field-error">{error}</p>}
    </div>
  );
}
