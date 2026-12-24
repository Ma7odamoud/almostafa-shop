"use client";
import React, { useRef, useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { sizeGuide } from "@/features/catalog/data/size-guide";
import { RulerIcon } from "@/components/ui/Icons";
import PageHeader from "@/components/ui/PageHeader";
import { SectionTitle } from "@/components/ui/Accent";

const CARE = [
  {
    titleAr: "الصوف الميرينو والتويد",
    titleEn: "Merino Wool & Tweed",
    descAr: "يُنظف بالتنظيف الجاف (Dry Clean) فقط. يُفضل تهوية البدلة على شماعة خشبية عريضة بعد كل ارتداء وتفريشها بفرشاة ناعمة.",
    descEn: "Dry clean only. Air your suit on a wide wooden hanger after wearing and brush gently with a soft garment brush.",
  },
  {
    titleAr: "الكتان الصافي",
    titleEn: "Pure Linen",
    descAr: "يُفضل الكي بالبخار وهو رطب قليلاً أو التنظيف الجاف للحفاظ على رونق الألياف الطبيعية ومنع الانكماش.",
    descEn: "Steam press while slightly damp or dry clean to preserve natural fibers and crisp structure.",
  },
  {
    titleAr: "الكاشمير",
    titleEn: "Cashmere",
    descAr: "تنظيف جاف لطيف أو حفظه مطوياً في مكان جاف بعيداً عن الرطوبة وأشعة الشمس المباشرة.",
    descEn: "Gentle dry clean only. Store folded in a breathable garment bag away from direct light.",
  },
];

export default function CareGuidePage() {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [activeTab, setActiveTab] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  function onTabKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    const count = sizeGuide.categories.length;
    const nextKey = isAr ? "ArrowLeft" : "ArrowRight";
    const prevKey = isAr ? "ArrowRight" : "ArrowLeft";
    let nextIndex = index;

    if (e.key === nextKey) nextIndex = (index + 1) % count;
    else if (e.key === prevKey) nextIndex = (index - 1 + count) % count;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = count - 1;
    else return;

    e.preventDefault();
    setActiveTab(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <div className="ds-page">
      <PageHeader
        lines={isAr ? ["دليل المقاسات", "و*العناية* بالأقمشة"] : ["Measurement &", "fabric *care* guide"]}
        lead={isAr ? sizeGuide.note.ar : sizeGuide.note.en}
      />

      <div className="ds-container">
        <section className="ds-narrow" aria-labelledby="meterage-title" data-reveal="">
          <h2 id="meterage-title" className="ds-card-title" style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <RulerIcon size={20} />
            {isAr ? "الأمتار الإرشادية للتفصيل" : "Approximate Tailoring Meterage"}
          </h2>
          <div className="ds-tabs ds-tabs--chips" role="tablist" aria-label={isAr ? "نوع الملبس" : "Garment"} style={{ marginBottom: 16 }}>
            {sizeGuide.categories.map((cat, i) => (
              <button
                key={cat.key}
                ref={(el) => { tabRefs.current[i] = el; }}
                type="button"
                role="tab"
                id={`tab-${cat.key}`}
                tabIndex={i === activeTab ? 0 : -1}
                aria-selected={i === activeTab}
                aria-controls="meterage-panel"
                className="ds-tab"
                onClick={() => setActiveTab(i)}
                onKeyDown={(e) => onTabKeyDown(e, i)}
              >
                {isAr ? cat.labelAr : cat.labelEn}
              </button>
            ))}
          </div>
          <div
            id="meterage-panel"
            role="tabpanel"
            aria-labelledby={`tab-${sizeGuide.categories[activeTab].key}`}
            className="ds-card"
            style={{ padding: 0, overflow: "hidden" }}
          >
            <table className="ds-table" key={activeTab}>
              <thead>
                <tr>
                  <th>{isAr ? "المقاس" : "Size"}</th>
                  <th>{isAr ? "الأمتار المطلوبة (عرض 150 سم)" : "Metres Required (150cm width)"}</th>
                </tr>
              </thead>
              <tbody className="ds-enter">
                {sizeGuide.categories[activeTab].sizes.map((row) => (
                  <tr key={row.size}>
                    <td>{row.size}</td>
                    <td>
                      {row.meters} {isAr ? "متر" : "m"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="ds-section" aria-labelledby="care-title">
          <div className="ds-section-head">
            <SectionTitle id="care-title" lines={isAr ? ["العناية بالخامات", "*الفاخرة*"] : ["Caring for", "fine *fabrics*"]} />
          </div>
          <ul className="ds-spec-list" data-stagger="">
            {CARE.map((c) => (
              <li key={c.titleEn} className="ds-spec-row" data-reveal="">
                <div className="ds-spec-row__head">
                  <h3 className="ds-card-title">{isAr ? c.titleAr : c.titleEn}</h3>
                </div>
                <p className="ds-spec-row__body">{isAr ? c.descAr : c.descEn}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
