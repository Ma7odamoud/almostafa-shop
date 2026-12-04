"use client";
import React from "react";
import { useLang } from "@/lib/preferences/preferences";
import PageHeader from "@/components/ui/PageHeader";

export default function PrivacyPage() {
  const { locale } = useLang();
  const isAr = locale === "ar";

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["سياسة الخصوصية", "و*الشروط*"] : ["Privacy policy", "& *terms*"]} />
      <div className="ds-container">
      <div className="ds-stack ds-narrow" data-stagger="">
        <section className="ds-card" data-reveal="card">
          <h2 className="ds-card-title">
            {isAr ? "البيانات التي نجمعها" : "Information We Collect"}
          </h2>
          <p>
            {isAr
              ? "نجمع فقط البيانات اللازمة لإتمام طلبات الأقمشة أو حجوزات التفصيل (مثل الاسم، رقم الموبايل، عنوان التوصيل، والبريد الإلكتروني إن وُجد) ولا نشاركها مع أي طرف ثالث غير مرتبط بالتوصيل."
              : "We only collect the information necessary to fulfill your fabric orders or tailoring appointments (such as name, mobile number, delivery address, and email if provided) and never share it with unrelated third parties."}
          </p>
        </section>

        <section className="ds-card" data-reveal="card">
          <h2 className="ds-card-title">
            {isAr ? "التفضيلات المحفوظة" : "Saved Preferences"}
          </h2>
          <p>
            {isAr
              ? "يتم حفظ اختيارك للغة (العربية / الإنجليزية) والمظهر (الداكن / الفاتح) ومحتويات سلة التسوق محلياً على متصفحك لتوفير تجربة سلسة في زياراتك القادمة."
              : "Your language preference, theme selection, and shopping cart items are stored locally in your browser to ensure a seamless experience across visits."}
          </p>
        </section>

        <section className="ds-card" data-reveal="card">
          <h2 className="ds-card-title">
            {isAr ? "التواصل والاستفسارات" : "Contact"}
          </h2>
          <p>
            {isAr ? "لأي استفسار يتعلق بالخصوصية أو الطلبات، يرجى مراسلتنا على: " : "For any privacy or order inquiries, please contact us at: "}
            <a href="mailto:contactalmostafainfo@gmail.com" className="ds-link" style={{ color: "var(--text-strong)", textDecorationColor: "currentColor" }}>
              contactalmostafainfo@gmail.com
            </a>
          </p>
        </section>
      </div>
      </div>
    </div>
  );
}
