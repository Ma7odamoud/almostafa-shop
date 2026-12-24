"use client";
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useLang } from "@/lib/preferences/preferences";
import PageHeader from "@/components/ui/PageHeader";
import { SectionTitle } from "@/components/ui/Accent";
import { CheckIcon, ClockIcon, MapPinIcon, RulerIcon } from "@/components/ui/Icons";
import { STORE_SETTINGS } from "@/lib/constants/store";

const CUSTOMIZATIONS = [
  {
    num: "01",
    titleAr: "اللياقة والقَصّة",
    titleEn: "Lapels & Silhouette",
    descAr: "لياقة مدببة (Peak)، كلاسيكية (Notch)، أو شال، مع قصة كلاسيكية أو Slim Fit مريحة.",
    descEn: "Peak, Notch, or Shawl lapels paired with a classic structured or contemporary tailored silhouette.",
  },
  {
    num: "02",
    titleAr: "البطانة والأزرار",
    titleEn: "Linings & Buttons",
    descAr: "بطانات حرير/كوبرو فاخرة وأزرار طبيعية (Horn / Mother of Pearl) بتناسق تام مع القماش.",
    descEn: "Breathable Bemberg linings and natural horn or corozo buttons matched to your cloth.",
  },
  {
    num: "03",
    titleAr: "البروفات والضبط",
    titleEn: "Fittings & Precision",
    descAr: "أخذ المقاسات يدوياً في معرض وسط البلد مع بروفة لضمان انسيابية الكتف والظهر.",
    descEn: "Hand-taken measurements at our Downtown Cairo atelier with dedicated fittings for shoulder and drape.",
  },
];

export default function BespokePage() {
  const { locale } = useLang();
  const isAr = locale === "ar";

  const points = [
    isAr ? "استشارة لاختيار القماش الأنسب للمناسبة والموسم" : "Personal consultation to choose the ideal cloth for season and occasion",
    isAr ? "أخذ أكثر من 20 قياساً دقيقاً للبدلة أو القميص" : "Precision manual measurements for jacket, trousers, or waistcoat",
    isAr ? "تحديد تفاصيل اللياقة، الجيوب، والبطانة الداخلية" : "Custom selection of lapels, pockets, vents, and interior lining",
    isAr ? "بروفة نهائية وضبط مجاني قبل التسليم" : "Final fitting and complimentary adjustments prior to handover",
  ];

  return (
    <div className="ds-page">
      <PageHeader
        image="/assets/stock/hero.jpg"
        label={isAr ? "تفصيل حسب الطلب · وسط البلد" : "Bespoke tailoring · Downtown Cairo"}
        lines={isAr ? ["بدلة مفصّلة", "على *مقاسك* وذوقك"] : ["Crafted to your", "exact *silhouette*"]}
        lead={
          isAr
            ? "في دار المصطفى، نجمع بين أرقى الأقمشة الرجالية وخبرة الخياطة الكلاسيكية لنقدم لك بدلة أو جاكيت يعكس شخصيتك بأعلى درجات الراحة والأناقة."
            : "At Al-Mostafa, we pair fine menswear cloth with classic tailoring mastery to craft garments tailored to your exact proportions and personal style."
        }
      >
        <Link href="/contact?type=tailoring" className="ds-btn ds-btn--paper" style={{ minHeight: 52, paddingInline: 28 }}>
          {isAr ? "احجز موعدك الآن" : "Book Appointment"}
        </Link>
      </PageHeader>

      <section className="ds-section">
        <div className="ds-container">
          <ol className="ds-spec-list" data-stagger="">
            {CUSTOMIZATIONS.map((item) => (
              <li key={item.titleEn} className="ds-spec-row" data-reveal="">
                <div className="ds-spec-row__head">
                  <span className="ds-spec-row__num">{item.num}</span>
                  <h2 className="ds-card-title">{isAr ? item.titleAr : item.titleEn}</h2>
                </div>
                <p className="ds-spec-row__body">{isAr ? item.descAr : item.descEn}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section>
        <div className="ds-container">
          <div className="bespoke-split" data-reveal="">
            <div className="ds-media ds-media--panel bespoke-split__media">
              <Image src="/assets/stock/strip-1.jpg" alt="" fill sizes="(max-width: 900px) 100vw, 620px" style={{ objectFit: "cover" }} />
            </div>
            <div className="bespoke-split__copy">
              <SectionTitle lines={isAr ? ["ما الذي تشمله", "جلسة *التفصيل*؟"] : ["What to expect at", "your *appointment*"]} />
              <ul className="ds-checks">
                {points.map((point) => (
                  <li key={point}>
                    <CheckIcon size={16} />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <div className="ds-card" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <span className="bespoke-meta" style={{ color: "var(--text-strong)" }}>
                  <MapPinIcon size={18} />
                  {isAr ? `معرض المصطفى — ${STORE_SETTINGS.ADDRESS_AR}` : `Al-Mostafa Atelier — ${STORE_SETTINGS.ADDRESS_EN}`}
                </span>
                <span className="bespoke-meta">
                  <ClockIcon size={18} />
                  {isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN}
                </span>
                <span className="bespoke-meta">
                  <RulerIcon size={18} />
                  {isAr ? "مواعيد خاصة ومتابعة شخصية" : "Private 1-on-1 fitting appointments"}
                </span>
              </div>
              <div className="ds-actions">
                <Link href="/contact?type=tailoring" className="ds-btn ds-btn--action" style={{ minHeight: 52, paddingInline: 28 }}>
                  {isAr ? "احجز موعدك الآن" : "Book Appointment"}
                </Link>
                <Link href="/fabrics" className="ds-btn ds-btn--ghost" style={{ minHeight: 52 }}>
                  {isAr ? "تصفح الأقمشة" : "Browse Fabrics"}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <style jsx global>{`
        .bespoke-split { display: grid; gap: 32px; align-items: center; }
        .bespoke-split__media { aspect-ratio: 4 / 5; }
        .bespoke-split__copy { display: flex; flex-direction: column; gap: 24px; }
        .bespoke-meta { display: flex; align-items: center; gap: 10px; font-size: 15px; color: var(--text-soft); }
        .bespoke-meta svg { flex-shrink: 0; }
        @media (min-width: 900px) {
          .bespoke-split { grid-template-columns: 1fr 1fr; gap: clamp(40px, 6vw, 96px); }
          .bespoke-split__media { aspect-ratio: 1 / 1; }
        }
      `}</style>
    </div>
  );
}
