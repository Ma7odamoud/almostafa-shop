"use client";
import React, { useState } from "react";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { CaretDownIcon, CheckIcon } from "@/components/ui/Icons";
import Drawer from "@/components/ui/Drawer";

interface FilterState {
  colors: string[];
  patterns: string[];
  materials: string[];
  categories: string[];
}

interface Props {
  filters: FilterState;
  onChange: (f: FilterState) => void;
  options: {
    colors: { value: string; labelAr: string; labelEn: string }[];
    patterns: { value: string; labelAr: string; labelEn: string }[];
    materials: { value: string; labelAr: string; labelEn: string }[];
    categories: { value: string; labelAr: string; labelEn: string }[];
  };
  mobileOpen: boolean;
  onClose: () => void;
  /** Number of fabrics matching the current filters (shown on the drawer's apply button). */
  resultCount?: number;
}

export const COLOR_SWATCHES: Record<string, string> = {
  navy: "#1C2A44",
  grey: "#7A7E82",
  gray: "#7A7E82",
  beige: "#D2C5AE",
  charcoal: "#36383A",
  black: "#1A1A1A",
  brown: "#5C4033",
  blue: "#2E4C7D",
  olive: "#4A492E",
  white: "#F7F6F4",
  cream: "#EFE8D8",
  burgundy: "#5C1E26",
};

export default function FilterSidebar({ filters, onChange, options, mobileOpen, onClose, resultCount }: Props) {
  const { locale } = useLang();
  const isAr = locale === "ar";

  function toggle(group: keyof FilterState, value: string) {
    const current = filters[group];
    const next = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    onChange({ ...filters, [group]: next });
  }

  function clearAll() {
    onChange({ colors: [], patterns: [], materials: [], categories: [] });
  }

  const hasAny =
    filters.colors.length + filters.patterns.length +
    filters.materials.length + filters.categories.length > 0;

  const content = (idPrefix: string) => (
    <FilterContent idPrefix={idPrefix} locale={locale} filters={filters} options={options} toggle={toggle} />
  );

  return (
    <>
      {/* Phones and tablets: a drawer from the end side */}
      <Drawer
        id="filters"
        open={mobileOpen}
        onClose={onClose}
        title={t(locale, "filterTitle")}
        closeLabel={t(locale, "close")}
        footer={
          <div className="filters__drawer-foot">
            {hasAny && (
              <button type="button" className="ds-btn ds-btn--ghost" onClick={clearAll}>
                {t(locale, "filterClear")}
              </button>
            )}
            <button type="button" className="ds-btn ds-btn--action" onClick={onClose} style={{ flex: 1 }}>
              {isAr ? "اعرض النتائج" : "Show results"}
              {typeof resultCount === "number" && ` (${resultCount})`}
            </button>
          </div>
        }
      >
        {content("m")}
      </Drawer>

      {/* Desktop: a sticky panel beside the grid */}
      <aside className="filters ds-card" aria-label={t(locale, "filterTitle")}>
        <div className="filters__head">
          <h2 className="ds-card-title">{t(locale, "filterTitle")}</h2>
          {hasAny && (
            <button type="button" className="ds-link filters__clear" onClick={clearAll}>
              {t(locale, "filterClear")}
            </button>
          )}
        </div>
        {content("d")}
      </aside>

      <style jsx global>{`
        .filters { display: none; }
        @media (min-width: 1024px) {
          .filters {
            display: flex;
            flex-direction: column;
            gap: 8px;
            width: 268px;
            flex-shrink: 0;
            position: sticky;
            top: calc(var(--nav-h) + var(--nav-top) + 24px);
            max-height: calc(100vh - var(--nav-h) - var(--nav-top) - 48px);
            max-height: calc(100svh - var(--nav-h) - var(--nav-top) - 48px);
            overflow-y: auto;
            overscroll-behavior: contain;
          }
        }
        .filters__head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .filters__clear { min-height: 44px; display: inline-flex; align-items: center; font-size: 14px; white-space: nowrap; color: var(--text-soft); background: none; border: 0; cursor: pointer; }
        .filters__drawer-foot { display: flex; gap: 8px; width: 100%; }
        .filter-group .ds-acc__btn { font-size: 15px; }
        .filter-group__count { color: var(--text-soft); font-weight: var(--w-regular); margin-inline-start: 6px; }
        .filter-chips { display: flex; flex-wrap: wrap; gap: 8px; padding-bottom: 16px; }
        .filter-chip { position: relative; display: inline-flex; }
        .filter-chip input { position: absolute; opacity: 0; width: 1px; height: 1px; pointer-events: none; }
        .filter-chip > span {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          min-height: 44px;
          padding: 0 16px;
          border-radius: var(--r-pill);
          border: 1px solid var(--hairline);
          background: var(--surface);
          color: var(--text);
          font-size: 14px;
          white-space: nowrap;
          cursor: pointer;
          user-select: none;
          transition: background-color var(--d-state) var(--ease-in-out), color var(--d-state) var(--ease-in-out), border-color var(--d-state) var(--ease-in-out);
        }
        @media (hover: hover) { .filter-chip:hover > span { border-color: var(--border); } }
        .filter-chip input:checked + span { background: var(--action-bg); color: var(--action-fg); border-color: var(--action-bg); }
        .filter-chip input:focus-visible + span { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
        .filter-chip__dot { width: 16px; height: 16px; border-radius: 50%; box-shadow: inset 0 0 0 1px var(--hairline); flex-shrink: 0; }
        .filter-chip input:checked + span .filter-chip__dot { box-shadow: 0 0 0 2px var(--action-fg); }
        .filter-chip__tick { display: inline-flex; transform: scale(0.6); opacity: 0; transition: transform var(--d-hover) var(--ease-out), opacity var(--d-hover) var(--ease-out); margin-inline-start: -4px; }
        .filter-chip input:checked + span .filter-chip__tick { transform: none; opacity: 1; }
        @media (prefers-reduced-motion: reduce) {
          .filter-chip > span, .filter-chip__tick { transition: none; }
        }
      `}</style>
    </>
  );
}

function FilterContent({ idPrefix, locale, filters, options, toggle }: {
  idPrefix: string;
  locale: "ar" | "en";
  filters: FilterState;
  options: Props["options"];
  toggle: (group: keyof FilterState, value: string) => void;
}) {
  const groups: { key: keyof FilterState; label: string; color?: boolean }[] = [
    { key: "categories", label: t(locale, "filterCategory") },
    { key: "colors", label: t(locale, "filterColor"), color: true },
    { key: "patterns", label: t(locale, "filterPattern") },
    { key: "materials", label: t(locale, "filterMaterial") },
  ];
  return (
    <div>
      {groups.map((g) => (
        <FilterGroup
          key={g.key}
          id={`${idPrefix}-${g.key}`}
          label={g.label}
          options={options[g.key]}
          selected={filters[g.key]}
          onToggle={(v) => toggle(g.key, v)}
          locale={locale}
          isColorGroup={g.color}
        />
      ))}
    </div>
  );
}

function FilterGroup({ id, label, options, selected, onToggle, locale, isColorGroup }: {
  id: string;
  label: string;
  options: { value: string; labelAr: string; labelEn: string }[];
  selected: string[];
  onToggle: (v: string) => void;
  locale: "ar" | "en";
  isColorGroup?: boolean;
}) {
  const [open, setOpen] = useState(true);
  if (options.length === 0) return null;

  return (
    <div className="ds-acc filter-group">
      <button
        type="button"
        className="ds-acc__btn"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
      >
        <span>
          {label}
          {selected.length > 0 && <span className="filter-group__count">({selected.length})</span>}
        </span>
        <span className="ds-acc__icon" aria-hidden="true">
          <CaretDownIcon size={16} />
        </span>
      </button>

      {open && (
        <div id={`${id}-panel`} className="filter-chips" role="group" aria-label={label}>
          {options.map((opt) => {
            const active = selected.includes(opt.value);
            const swatchColor = isColorGroup ? COLOR_SWATCHES[opt.value.toLowerCase()] : undefined;
            return (
              <label key={opt.value} className="filter-chip">
                <input type="checkbox" checked={active} onChange={() => onToggle(opt.value)} />
                <span>
                  {swatchColor ? (
                    <span className="filter-chip__dot" style={{ background: swatchColor }} aria-hidden="true" />
                  ) : (
                    <span className="filter-chip__tick" aria-hidden="true">
                      <CheckIcon size={12} />
                    </span>
                  )}
                  {locale === "ar" ? opt.labelAr : opt.labelEn}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
