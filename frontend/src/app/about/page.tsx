"use client";
import React from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import PageHeader from "@/components/ui/PageHeader";
import { WordReveal } from "@/components/ui/Accent";
import { CaretLeftIcon, CaretRightIcon } from "@/components/ui/Icons";

const CARDS = [
  {
    titleAr: "انتقاء الخامات",
    titleEn: "Curated Mills",
    descAr: "ننتقي أقمشة الصوف الميرينو، الكتان الصافي، والكاشمير بعناية لتناسب أجواء العمل والمناسبات الرسمية.",
    descEn: "We carefully curate merino wool, breathable linen, and rich cashmere blends suited for year-round wear and formal occasions.",
  },
  {
    titleAr: "تجربة شراء واضحة",
    titleEn: "Effortless Selection",
    descAr: "نوفر لك حرية شراء القماش بالمتر وفق احتياج خياطك أو حجز موعد لتفصيله مباشرة داخل دارنا.",
    descEn: "Order fabric precisely by the meter for your personal tailor, or book an appointment for full bespoke tailoring.",
  },
  {
    titleAr: "موقعنا في وسط البلد",
    titleEn: "Downtown Cairo Atelier",
    descAr: "نستقبلكم في قلب القاهرة لمعاينة الأقمشة على الطبيعة وملمسها وأخذ المقاسات بدقة.",
    descEn: "Visit our Downtown Cairo showroom to experience fabric drape and texture in person and receive personal guidance.",
  },
];

export default function AboutPage() {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const Arrow = isAr ? CaretLeftIcon : CaretRightIcon;

  return (
    <div className="ds-page">
      <PageHeader
        image="/assets/stock/story.jpg"
        label={isAr ? "دار المصطفى" : "Our heritage"}
        lines={isAr ? ["أصالة الأقمشة وحرفية", "التفصيل في قلب *القاهرة*"] : ["Fine cloth & bespoke craft", "in Downtown *Cairo*"]}
      />

      <section className="ds-section">
        <div className="ds-container" style={{ display: "flex", justifyContent: "center" }}>
          <WordReveal
            className="about-story"
            text={
              isAr
                ? "بدأت دار المصطفى برؤية بسيطة وواضحة: تقديم تجربة هادئة وموثوقة لاختيار أرقى الأقمشة الرجالية وتفصيلها بعناية *فائقة*، بعيداً عن التعقيد والتسرع."
                : "Al-Mostafa was founded with a clear, calm philosophy: to offer discerning gentlemen a trusted destination for fine suiting, jacketing, and shirting fabrics paired with dedicated *bespoke* tailoring."
            }
          />
        </div>
      </section>

      <section>
        <div className="ds-container">
          <ul className="ds-spec-list" data-stagger="">
            {CARDS.map((card) => (
              <li key={card.titleEn} className="ds-spec-row" data-reveal="">
                <div className="ds-spec-row__head">
                  <h2 className="ds-card-title">{isAr ? card.titleAr : card.titleEn}</h2>
                </div>
                <p className="ds-spec-row__body">{isAr ? card.descAr : card.descEn}</p>
              </li>
            ))}
          </ul>
          <div className="ds-actions" style={{ justifyContent: "center", marginTop: 48 }} data-reveal="">
            <Link href="/fabrics" className="ds-btn ds-btn--action">
              {isAr ? "تصفح الأقمشة" : "Browse Fabrics"}
              <Arrow size={14} />
            </Link>
            <Link href="/bespoke" className="ds-btn ds-btn--ghost">
              {isAr ? "خدمة التفصيل" : "Bespoke Tailoring"}
            </Link>
          </div>
        </div>
      </section>

      <style jsx global>{`
        .about-story {
          max-width: 32ch;
          text-align: center;
          font-size: clamp(22px, 17px + 1.4vw, 34px);
          line-height: 1.45;
          color: var(--text-strong);
        }
      `}</style>
    </div>
  );
}
