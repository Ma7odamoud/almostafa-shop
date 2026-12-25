"use client";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { useLang, useTheme } from "@/lib/preferences/preferences";
import { authService } from "@/features/auth/services/auth";
import { errorMessage } from "@/lib/api/errors";
import { STORE_SETTINGS } from "@/lib/constants/store";
import {
  CheckIcon,
  EyeIcon,
  EyeSlashIcon,
  GlobeIcon,
  LockIcon,
  MoonIcon,
  SunIcon,
  WarningIcon,
} from "@/components/ui/Icons";

export default function AdminLoginPage() {
  const { locale, toggleLocale } = useLang();
  const { theme, toggleTheme } = useTheme();
  const router = useRouter();
  const isAr = locale === "ar";
  const logoSrc = theme === "light" ? "/logo-light.png" : "/logo-dark.png";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setEmailError("");
    setPasswordError("");

    const trimmedEmail = email.trim();
    let hasValidationError = false;
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setEmailError(isAr ? "أدخل بريداً إلكترونياً صحيحاً" : "Please enter a valid email address.");
      hasValidationError = true;
    }
    if (password.length < 8) {
      setPasswordError(isAr ? "كلمة المرور يجب أن تكون 8 أحرف على الأقل" : "Password must be at least 8 characters.");
      hasValidationError = true;
    }
    if (hasValidationError) return;

    setLoading(true);
    try {
      await authService.login(trimmedEmail, password);
      try {
        if (rememberMe) localStorage.setItem("almostafa_admin_email", trimmedEmail);
        else localStorage.removeItem("almostafa_admin_email");
      } catch {
        // storage unavailable
      }
      router.push("/admin");
      router.refresh();
      return;
    } catch (err) {
      setError(errorMessage(err, locale));
    }
    setLoading(false);
  }

  const features = isAr
    ? [
        {
          title: "مزامنة فورية مع نظام المحل",
          desc: "الأسعار والأمتار المتاحة والتصنيفات تتحدث تلقائياً من قاعدة بيانات المحل.",
        },
        {
          title: "إدارة طلبات القاهرة والجيزة",
          desc: "متابعة الدفع عند الاستلام، المحافظ الإلكترونية، وتفاصيل قص الأمتار.",
        },
        {
          title: "تنبيهات توفر الأقمشة بالواتساب",
          desc: "إشعار العملاء المنتظرين فور عودة الأقمشة للمخزون بضغطة واحدة.",
        },
      ]
    : [
        {
          title: "Live sync with the shop system",
          desc: "Prices, available meters, and categories update automatically from the shop database.",
        },
        {
          title: "Cairo & Giza orders management",
          desc: "Track cash on delivery, mobile wallets, and cut-meter details in one place.",
        },
        {
          title: "WhatsApp back-in-stock alerts",
          desc: "Notify waiting customers as soon as sold-out fabrics return to stock.",
        },
      ];

  return (
    <div className="adm-login">
      {/* Start / Right Brand Panel (Desktop) */}
      <aside className="adm-login__brand">
        <div>
          <div style={{ marginBottom: 24 }}>
            <Image
              src={logoSrc}
              alt="Al-Mostafa"
              unoptimized
              width={136}
              height={76}
              priority
              style={{ objectFit: "contain", height: 72, width: "auto" }}
            />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: "var(--fg)", marginBottom: 10 }}>
            {isAr ? "أقمشة المصطفى – إدارة المتجر" : "Al-Mostafa Fabrics — Store Admin"}
          </h1>
          <p style={{ fontSize: 14.5, color: "var(--fg-muted)", lineHeight: 1.75, maxWidth: 420 }}>
            {isAr
              ? "أقمشة راقية وخياطة بالمقاس. لوحة متكاملة لمتابعة الطلبات، عرض الأقمشة المتزامنة مع نظام المحل، والتواصل الفوري مع العملاء."
              : "Fine fabrics & bespoke tailoring. An integrated console for orders, shop-synced fabric displays, and direct customer outreach."}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBlock: 28 }}>
          {features.map((item) => (
            <div key={item.title} className="adm-login__feature">
              <span className="adm-login__feature-icon">
                <CheckIcon size={15} />
              </span>
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "var(--fg)", marginBottom: 3 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.55 }}>
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div style={{ fontSize: 12.5, color: "var(--fg-muted)", lineHeight: 1.7 }}>
          <div style={{ color: "var(--fg)", fontWeight: 500 }}>
            {isAr ? STORE_SETTINGS.ADDRESS_AR : STORE_SETTINGS.ADDRESS_EN}
          </div>
          <div>
            {isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN} • {STORE_SETTINGS.EMAIL}
          </div>
        </div>
      </aside>

      {/* Main Form Area */}
      <main className="adm-login__main">
        {/* Top bar */}
        <div className="adm-login__topbar">
          <div
            className="adm-pill-btn adm-pill-btn--sm"
            style={{ pointerEvents: "none", color: "var(--fg-muted)" }}
          >
            <LockIcon size={14} />
            <span>{isAr ? "منطقة الإدارة – غير عامة" : "Admin Area — Not public"}</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={toggleTheme}
              className="adm-icon-circle"
              aria-label={theme === "dark" ? (isAr ? "تبديل للوضع الفاتح" : "Switch to light mode") : (isAr ? "تبديل للوضع الداكن" : "Switch to dark mode")}
              title={theme === "dark" ? (isAr ? "الوضع الفاتح" : "Light mode") : (isAr ? "الوضع الداكن" : "Dark mode")}
            >
              {theme === "dark" ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>
            <button type="button" onClick={toggleLocale} className="adm-pill-btn adm-pill-btn--sm">
              <GlobeIcon size={15} />
              <span>{isAr ? "English" : "عربي"}</span>
            </button>
          </div>
        </div>

        {/* Center Card */}
        <div className="adm-login__card-wrap">
          {/* Mobile Hero Logo */}
          <div className="adm-login__mobile-hero">
            <Image
              src={logoSrc}
              alt="Al-Mostafa"
              unoptimized
              width={132}
              height={74}
              priority
              style={{ objectFit: "contain", height: 68, width: "auto" }}
            />
          </div>

          <div className="adm-login__card">
            <div style={{ marginBottom: 22 }}>
              <h2 style={{ fontSize: 23, fontWeight: 700, color: "var(--fg)", marginBottom: 6 }}>
                {isAr ? "تسجيل دخول المشرف" : "Admin Sign In"}
              </h2>
              <p style={{ fontSize: 13.5, color: "var(--fg-muted)", lineHeight: 1.6 }}>
                {isAr
                  ? "أدخل بيانات حساب الإدارة للوصول إلى لوحة تحكم أقمشة المصطفى"
                  : "Enter your admin credentials to access the Al-Mostafa control panel."}
              </p>
            </div>

            {error && (
              <div role="alert" className="adm-login__error-box">
                <WarningIcon size={18} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleLogin} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label htmlFor="admin-email" className="adm-label">
                  {isAr ? "البريد الإلكتروني" : "Email Address"}
                </label>
                <input
                  id="admin-email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (emailError) setEmailError("");
                  }}
                  placeholder={STORE_SETTINGS.EMAIL}
                  autoComplete="username"
                  aria-invalid={Boolean(emailError)}
                  className="adm-input"
                  style={{ textAlign: isAr ? "right" : "left" }}
                />
                {emailError && (
                  <p style={{ color: "var(--color-error)", fontSize: 12.5, marginTop: 6 }}>{emailError}</p>
                )}
              </div>

              <div>
                <label htmlFor="admin-password" className="adm-label">
                  {isAr ? "كلمة المرور" : "Password"}
                </label>
                <div className="adm-password-wrap">
                  <input
                    id="admin-password"
                    type={showPassword ? "text" : "password"}
                    dir="ltr"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordError) setPasswordError("");
                    }}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    aria-invalid={Boolean(passwordError)}
                    className="adm-input"
                    style={{ textAlign: isAr ? "right" : "left" }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="adm-password-wrap__toggle"
                    aria-label={showPassword ? (isAr ? "إخفاء كلمة المرور" : "Hide password") : (isAr ? "إظهار كلمة المرور" : "Show password")}
                  >
                    {showPassword ? <EyeSlashIcon size={18} /> : <EyeIcon size={18} />}
                  </button>
                </div>
                {passwordError && (
                  <p style={{ color: "var(--color-error)", fontSize: 12.5, marginTop: 6 }}>{passwordError}</p>
                )}
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, fontSize: 13 }}>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--fg-body)", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={{ width: 16, height: 16, accentColor: "var(--action-bg)", cursor: "pointer" }}
                  />
                  <span>{isAr ? "تذكرني على هذا الجهاز" : "Remember me on this device"}</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotHint((v) => !v)}
                  style={{
                    background: "none",
                    border: 0,
                    color: "var(--fg-muted)",
                    fontSize: 12.5,
                    cursor: "pointer",
                    fontFamily: "inherit",
                    textDecoration: "underline",
                    textUnderlineOffset: 4,
                  }}
                >
                  {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                </button>
              </div>

              {showForgotHint && (
                <div
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--bg)",
                    border: "1px solid var(--border-subtle)",
                    fontSize: 12.5,
                    color: "var(--fg-muted)",
                    lineHeight: 1.6,
                  }}
                >
                  {isAr
                    ? "يتم إدارة بيانات حساب المشرف عبر إعدادات الخادم (ADMIN_EMAIL و ADMIN_PASSWORD) في ASP.NET Identity."
                    : "Admin credentials are managed via backend configuration (ADMIN_EMAIL / ADMIN_PASSWORD) in ASP.NET Identity."}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="adm-pill-btn adm-pill-btn--primary"
                style={{ width: "100%", minHeight: 46, fontSize: 15, marginTop: 4 }}
              >
                {loading
                  ? (isAr ? "جارٍ الدخول..." : "Signing in...")
                  : (isAr ? "دخول إلى لوحة الإدارة" : "Sign in to Admin Panel")}
              </button>
            </form>

            <div className="adm-login__lockout-note">
              {isAr
                ? "محمي بواسطة ASP.NET Identity • يُقفل الحساب مؤقتاً بعد 5 محاولات خاطئة"
                : "Protected by ASP.NET Identity • Account locks temporarily after 5 failed attempts"}
            </div>
          </div>
        </div>

        {/* Footer */}
        <footer style={{ textAlign: "center", fontSize: 12, color: "var(--fg-muted)", lineHeight: 1.7 }}>
          <div>{isAr ? "© 2026 أقمشة المصطفى – جميع الحقوق محفوظة" : "© 2026 Al-Mostafa Fabrics — All rights reserved"}</div>
        </footer>
      </main>
    </div>
  );
}
