"use client";
import React, { useState } from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import { CaretDownIcon } from "@/components/ui/Icons";
import PageHeader from "@/components/ui/PageHeader";

const FAQS = [
  {
    qAr: "هل يمكنني شراء القماش فقط بدون تفصيل؟",
    qEn: "Can I purchase fabric without booking tailoring?",
    aAr: "نعم بالتأكيد. يمكنك طلب أي قماش بالمتر مباشرة من صفحة القماش وإرساله لخياطك الخاص، أو الحضور لمعرضنا لتفصيله.",
    aEn: "Yes. You can order any fabric by the meter directly from the product page for your personal tailor, or choose our bespoke tailoring service.",
  },
  {
    qAr: "كم متراً أحتاج لتفصيل بدلة كاملة؟",
    qEn: "How many metres do I need for a full two-piece suit?",
    aAr: "في المتوسط تحتاج البدلة الكلاسيكية (جاكيت + بنطلون) من 3 إلى 3.5 متر بعرض 150 سم، وتختلف الكمية قليلاً حسب الطول والمقاس ونوع النقشة.",
    aEn: "A standard two-piece suit (jacket and trousers) typically requires 3.0 to 3.5 metres at 150 cm width, depending on height, size, and pattern matching.",
  },
  {
    qAr: "كيف أحجز موعداً لأخذ المقاسات والتفصيل؟",
    qEn: "How do I book a bespoke fitting appointment?",
    aAr: "يمكنك حجز موعد مباشرة عبر صفحة التفصيل أو صفحة التواصل باختيار تبويب \"حجز موعد / طلب تفصيل\"، أو مراسلتنا على contactalmostafainfo@gmail.com.",
    aEn: "You can book via the Tailoring Appointment tab on our Contact page, or email us directly at contactalmostafainfo@gmail.com.",
  },
  {
    qAr: "ما هو الحد الأدنى للطلب بالمتر؟",
    qEn: "What is the minimum cut length?",
    aAr: "الحد الأدنى للقص هو 0.5 متر، مع إمكانية الزيادة بمقدار نصف متر (0.5 م) لتناسب طلبك بدقة.",
    aEn: "The minimum cut length is 0.5 metres, with increments of 0.5 metres so you can order the exact length you need.",
  },
  {
    qAr: "هل تتوفر خدمة الشحن خارج القاهرة؟",
    qEn: "Do you deliver outside Cairo?",
    aAr: "نعم، نوفر الشحن إلى القاهرة والجيزة وجميع محافظات مصر بتغليف يحافظ على القماش.",
    aEn: "Yes, we deliver across Cairo, Giza, and all Egyptian governorates with protective garment packaging.",
  },
];

export default function FaqPage() {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["الأسئلة", "*الشائعة*"] : ["Frequently asked", "*questions*"]} />

      <div className="ds-container">
        <div className="ds-narrow" data-stagger="">
          {FAQS.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="ds-acc" data-reveal="">
                <h2 style={{ fontSize: "inherit", fontWeight: "inherit" }}>
                  <button
                    type="button"
                    className="ds-acc__btn"
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-${idx}`}
                    id={`faq-q-${idx}`}
                  >
                    <span>{isAr ? item.qAr : item.qEn}</span>
                    <span className="ds-acc__icon" aria-hidden="true">
                      <CaretDownIcon size={16} />
                    </span>
                  </button>
                </h2>
                {isOpen && (
                  <div id={`faq-${idx}`} role="region" aria-labelledby={`faq-q-${idx}`} className="ds-acc__panel">
                    {isAr ? item.aAr : item.aEn}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="ds-card ds-narrow faq-cta" data-reveal="">
          <p>{isAr ? "هل لديك سؤال آخر؟ يسعدنا تواصلك معنا." : "Have another question? We would be glad to help."}</p>
          <Link href="/contact" className="ds-btn ds-btn--action">
            {isAr ? "تواصل معنا" : "Contact Us"}
          </Link>
        </div>
      </div>

      <style jsx global>{`
        .faq-cta { margin-top: 48px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 16px; }
        .faq-cta p { color: var(--text-strong); }
      `}</style>
    </div>
  );
}
