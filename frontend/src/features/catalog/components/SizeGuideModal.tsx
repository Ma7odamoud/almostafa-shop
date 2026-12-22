"use client";
// Size guide: opens as a side drawer from the end side (same drawer as the cart and the menu),
// with garment tabs and a meterage table. Escape, the backdrop or the close button closes it.
import React, { useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { sizeGuide } from "@/features/catalog/data/size-guide";
import Drawer from "@/components/ui/Drawer";

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function SizeGuideModal({ open, onClose }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";
  const [activeTab, setActiveTab] = useState(0);
  const cat = sizeGuide.categories[activeTab];

  return (
    <Drawer
      id="size-guide"
      open={open}
      onClose={onClose}
      title={t(locale, "sizeGuide")}
      closeLabel={t(locale, "close")}
      footer={
        <button type="button" className="ds-btn ds-btn--action" onClick={onClose} style={{ width: "100%" }}>
          {t(locale, "close")}
        </button>
      }
    >
      <div className="size-guide">
        <p className="ds-card size-guide__note">{isAr ? sizeGuide.note.ar : sizeGuide.note.en}</p>

        <div className="ds-tabs ds-tabs--chips size-guide__tabs" role="tablist" aria-label={isAr ? "نوع الملبس" : "Garment"}>
          {sizeGuide.categories.map((c, i) => (
            <button
              key={c.key}
              type="button"
              role="tab"
              id={`sg-tab-${c.key}`}
              aria-selected={i === activeTab}
              aria-controls="sg-panel"
              className="ds-tab"
              onClick={() => setActiveTab(i)}
            >
              {isAr ? c.labelAr : c.labelEn}
            </button>
          ))}
        </div>

        <div id="sg-panel" role="tabpanel" aria-labelledby={`sg-tab-${cat.key}`} className="ds-card size-guide__panel">
          <table className="ds-table" key={activeTab}>
            <thead>
              <tr>
                <th>{isAr ? "المقاس" : "Size"}</th>
                <th>{isAr ? "الأمتار المطلوبة" : "Metres required"}</th>
              </tr>
            </thead>
            <tbody className="ds-enter">
              {cat.sizes.map((row) => (
                <tr key={row.size}>
                  <td>{row.size}</td>
                  <td style={row.meters === 0 ? { color: "var(--color-warning)" } : undefined}>
                    {row.meters === 0
                      ? (isAr ? "⚠️ لم يُحدَّد بعد" : "⚠️ Not set yet")
                      : `${row.meters} ${t(locale, "meters")}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style jsx global>{`
        .size-guide { display: flex; flex-direction: column; gap: 16px; }
        .size-guide__note { color: var(--text-soft); font-size: 14px; line-height: 1.7; }
        .size-guide__tabs { flex-wrap: wrap; align-self: flex-start; }
        .size-guide__panel { padding: 0; overflow: hidden; }
      `}</style>
    </Drawer>
  );
}
