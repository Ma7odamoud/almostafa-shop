"use client";
import React from "react";
import { useLang } from "@/lib/preferences/preferences";
import PageHeader from "@/components/ui/PageHeader";

export default function ShippingPolicyPage() {
  const { locale } = useLang();
  const isAr = locale === "ar";

  const sections = [
    {
      titleAr: "سياسة التوصيل والشحن",
      titleEn: "Shipping & Delivery",
      bodyAr:
        "يتم تجهيز وتغليف طلبات الأقمشة بعناية لحماية الخامة أثناء النقل. يتوفر التوصيل داخل القاهرة الكبرى وجميع محافظات مصر، كما يمكن استلام الطلب مباشرة من معرضنا في وسط البلد.",
      bodyEn:
        "All fabric orders are inspected, folded, and securely packaged to protect the cloth in transit. Delivery is available across Greater Cairo and all Egyptian governorates, or via complimentary pickup at our Downtown Cairo showroom.",
    },
    {
      titleAr: "سياسة قص الأقمشة والاسترجاع",
      titleEn: "Custom-Cut Fabrics & Returns",
      bodyAr:
        "نظراً لأن الأقمشة تُقص خصيصاً حسب الطول المطلوب بالمتر لكل عميل، لا يمكن استرجاع أو استبدال الأقمشة المقصوصة إلا في حالة وجود عيب مصنعي واضح أو خطأ في الكمية أو الصنف المرسل.",
      bodyEn:
        "Because every fabric length is custom-cut to your exact meterage order, cut fabrics cannot be returned or exchanged unless there is a clear manufacturing defect or an error in the item or meterage dispatched.",
    },
    {
      titleAr: "تعديلات التفصيل (Bespoke)",
      titleEn: "Bespoke Tailoring Adjustments",
      bodyAr:
        "تشمل جميع طلبات التفصيل بروفة وضبطاً مجانياً قبل الاستلام النهائي لضمان مطابقة القياس والراحة التامة.",
      bodyEn:
        "All bespoke tailoring commissions include a dedicated fitting and complimentary adjustments prior to final handover to ensure an exact fit.",
    },
  ];

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["سياسة الشحن", "والقص و*الاسترجاع*"] : ["Shipping, cutting", "& *returns*"]} />
      <div className="ds-container">
        <ul className="ds-spec-list" data-stagger="">
          {sections.map((s) => (
            <li key={s.titleEn} className="ds-spec-row" data-reveal="">
              <div className="ds-spec-row__head">
                <h2 className="ds-card-title">{isAr ? s.titleAr : s.titleEn}</h2>
              </div>
              <p className="ds-spec-row__body">{isAr ? s.bodyAr : s.bodyEn}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
