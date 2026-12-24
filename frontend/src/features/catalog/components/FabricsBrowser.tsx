// Fabrics browse page — unified continuous grid + search + accordion filters
"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import ProductCard from "@/features/catalog/components/ProductCard";
import PageHeader from "@/components/ui/PageHeader";
import FilterSidebar from "@/features/catalog/components/FilterSidebar";
import { MagnifyingGlassIcon, SlidersIcon, XIcon } from "@/components/ui/Icons";
import type { FabricFacets, FabricSummary } from "@/features/catalog/types";
import type { PagedResult } from "@/lib/api/types";
import { catalogService } from "@/features/catalog/services/catalog";
import { errorMessage } from "@/lib/api/errors";

const CATEGORIES = [
  { key: "suit",     labelAr: "بدل",     labelEn: "Suits" },
  { key: "jacket",   labelAr: "جاكيتات", labelEn: "Jackets" },
  { key: "trousers", labelAr: "بناطيل",  labelEn: "Trousers" },
  { key: "coat",     labelAr: "معاطف",   labelEn: "Coats" },
];

const PAGE_SIZE = 24;

/** Distinct values of one attribute across the given fabrics, with their Arabic and English labels. */
function optionsFrom(items: FabricSummary[], key: "color" | "pattern" | "material") {
  const seen = new Map<string, { value: string; labelAr: string; labelEn: string }>();
  for (const f of items) {
    const value = f[key];
    if (!value || seen.has(value)) continue;
    const label = f[`${key}Label` as const];
    seen.set(value, { value, labelAr: label?.ar || value, labelEn: label?.en || value });
  }
  return [...seen.values()];
}

/** Grid slots: one column on narrow phones, two on large phones and tablets, three to four on desktop. */
const GRID_SIZES = "(max-width: 379px) 92vw, (max-width: 1024px) 48vw, 300px";

interface Props {
  initialResult: PagedResult<FabricSummary>;
  initialFacets: FabricFacets | null;
}

/**
 * Fabric browser. The first page of results and the filter options are rendered on the server (see
 * app/fabrics/page.tsx); the browser only calls the API when the visitor changes the search or a filter.
 */
export default function FabricsBrowser({ initialResult, initialFacets }: Props) {
  const { locale } = useLang();
  const searchParams = useSearchParams();
  const router = useRouter();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("category") ?? "";

  const [fabrics, setFabrics] = useState<FabricSummary[]>(initialResult.items);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [totalCount, setTotalCount] = useState(initialResult.totalCount);
  const [page, setPage] = useState(1);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [filters, setFilters] = useState({
    colors: [] as string[],
    patterns: [] as string[],
    materials: [] as string[],
    categories: initialCategory ? [initialCategory] : ([] as string[]),
  });

  useEffect(() => {
    // Re-sync when the URL changes (e.g. a search from the header) — only if it differs from the current state.
    const q = searchParams.get("q") ?? "";
    const cat = searchParams.get("category");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSearchQuery((prev) => (prev === q ? prev : q));
    if (cat) {
      setFilters((prev) => (prev.categories.length === 1 && prev.categories[0] === cat ? prev : { ...prev, categories: [cat] }));
    }
  }, [searchParams]);

  // Debounce typing so the API is queried once the visitor pauses.
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(searchQuery.trim()), 250);
    return () => clearTimeout(id);
  }, [searchQuery]);

  // Filter options: colours / patterns / materials present in the catalogue (server-computed).
  const facets = initialFacets;

  // Filtering, search and pagination run on the backend; previous results stay visible while refreshing.
  // The first render already has the server's results, so the initial run is skipped.
  const isFirstRun = useRef(true);
  // Which search the grid currently shows; while a newer one is loading the grid fades back (cross-fade).
  const requestKey = JSON.stringify([debouncedQuery, filters]);
  const [shownKey, setShownKey] = useState(requestKey);
  const refreshing = shownKey !== requestKey;
  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }
    const controller = new AbortController();
    catalogService
      .list({ search: debouncedQuery, ...filters, page: 1, pageSize: PAGE_SIZE }, controller.signal)
      .then((result) => {
        setFabrics(result.items);
        setTotalCount(result.totalCount);
        setPage(1);
        setLoadError("");
        setLoading(false);
        setShownKey(JSON.stringify([debouncedQuery, filters]));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError(errorMessage(err, locale));
        setLoading(false);
        setShownKey(JSON.stringify([debouncedQuery, filters]));
      });
    return () => controller.abort();
  }, [debouncedQuery, filters, locale]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      const result = await catalogService.list({ search: debouncedQuery, ...filters, page: page + 1, pageSize: PAGE_SIZE });
      setFabrics((prev) => [...prev, ...result.items]);
      setTotalCount(result.totalCount);
      setPage(result.page);
    } catch (err) {
      setLoadError(errorMessage(err, locale));
    } finally {
      setLoadingMore(false);
    }
  }

  // If the server sent no filter options (or an empty group), build that group from the fabrics already on the
  // page, so colour / pattern / material filters are always offered. Front-end only; the API is unchanged.
  const options = useMemo(() => ({
    colors: facets?.colors?.length ? facets.colors : optionsFrom(initialResult.items, "color"),
    patterns: facets?.patterns?.length ? facets.patterns : optionsFrom(initialResult.items, "pattern"),
    materials: facets?.materials?.length ? facets.materials : optionsFrom(initialResult.items, "material"),
    categories: CATEGORIES.map((c) => ({ value: c.key, labelAr: c.labelAr, labelEn: c.labelEn })),
  }), [facets, initialResult.items]);

  const filtered = fabrics;

  const hasFilters =
    filters.colors.length +
      filters.patterns.length +
      filters.materials.length +
      filters.categories.length >
    0;

  function clearSearch() {
    setSearchQuery("");
    if (searchParams.get("q")) {
      router.replace("/fabrics");
    }
  }

  const isAr = locale === "ar";
  const activeCategory = filters.categories.length === 1 ? filters.categories[0] : filters.categories.length === 0 ? "" : null;
  const activeCount = filters.colors.length + filters.patterns.length + filters.materials.length + filters.categories.length;

  function pickCategory(key: string) {
    setFilters((prev) => ({ ...prev, categories: key ? [key] : [] }));
  }

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["كل", "*الأقمشة*"] : ["All", "*fabrics*"]}>
        <div className="browse-search ds-enter" style={{ "--i": 2 } as React.CSSProperties}>
          <span className="browse-search__icon" aria-hidden="true">
            <MagnifyingGlassIcon size={18} />
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isAr ? "ابحث بالاسم أو الخامة..." : "Search fabric or material..."}
            aria-label={isAr ? "بحث في الأقمشة" : "Search fabrics"}
          />
          {searchQuery && (
            <button type="button" className="ds-icon-btn browse-search__clear" onClick={clearSearch} aria-label={isAr ? "مسح البحث" : "Clear search"}>
              <XIcon size={16} />
            </button>
          )}
        </div>
      </PageHeader>

      <div className="ds-container">
        {/* Category pills + filter button */}
        <div className="browse-bar">
          <div className="browse-cats" role="group" aria-label={t(locale, "filterCategory")}>
            <div className="ds-tabs">
              <button type="button" className="ds-tab" aria-pressed={activeCategory === ""} onClick={() => pickCategory("")}>
                {isAr ? "الكل" : "All"}
              </button>
              {CATEGORIES.map((c) => (
                <button key={c.key} type="button" className="ds-tab" aria-pressed={activeCategory === c.key} onClick={() => pickCategory(c.key)}>
                  {isAr ? c.labelAr : c.labelEn}
                </button>
              ))}
            </div>
          </div>
          <div className="browse-bar__end">
            <span className="ds-label browse-count" aria-live="polite">
              {totalCount} {isAr ? "قماش" : "fabrics"}
            </span>
            <button type="button" className="ds-btn ds-btn--ghost ds-btn--sm browse-filter-btn" onClick={() => setMobileFilterOpen(true)} aria-haspopup="dialog">
              <SlidersIcon size={16} />
              <span>{t(locale, "filterTitle")}</span>
              {hasFilters && <span className="browse-filter-btn__count">{activeCount}</span>}
            </button>
          </div>
        </div>

        <div className="browse-layout">
          <FilterSidebar
            filters={filters}
            onChange={setFilters}
            options={options}
            mobileOpen={mobileFilterOpen}
            onClose={() => setMobileFilterOpen(false)}
            resultCount={totalCount}
          />

          <div className={`browse-main ds-view${refreshing ? " is-leaving" : ""}`} aria-busy={refreshing || loading}>
            {loading && <p className="browse-msg">{t(locale, "loading")}</p>}

            {!loading && loadError && (
              <div role="alert" className="ds-card browse-empty">
                <p className="ds-body" style={{ color: "var(--color-error)" }}>{loadError}</p>
                <button type="button" className="ds-btn ds-btn--ghost" onClick={() => window.location.reload()}>
                  {isAr ? "إعادة المحاولة" : "Retry"}
                </button>
              </div>
            )}
            {!loading && !loadError && filtered.length === 0 && (
              <div className="ds-card browse-empty">
                <p className="ds-body">
                  {hasFilters || searchQuery.trim()
                    ? t(locale, "noResults")
                    : isAr
                      ? "لا توجد أقمشة معروضة حالياً. يمكنك التواصل معنا للاستفسار عن المتوفر في المعرض."
                      : "No fabrics are listed right now. Contact us to inquire about current showroom stock."}
                </p>
                <div className="ds-actions" style={{ justifyContent: "center" }}>
                  {searchQuery.trim() && (
                    <button type="button" className="ds-btn ds-btn--ghost" onClick={clearSearch}>
                      {isAr ? "مسح البحث" : "Clear search"}
                    </button>
                  )}
                  {hasFilters && (
                    <button type="button" className="ds-btn ds-btn--action" onClick={() => setFilters({ colors: [], patterns: [], materials: [], categories: [] })}>
                      {t(locale, "filterClear")}
                    </button>
                  )}
                </div>
              </div>
            )}

            {!loading && filtered.length > 0 && (
              <div className="browse-grid" data-stagger="" key={shownKey}>
                {filtered.map((f, index) => (
                  <ProductCard key={f.id} fabric={f} eager={index < 2} sizes={GRID_SIZES} />
                ))}
              </div>
            )}
            {!loading && fabrics.length < totalCount && (
              <div className="browse-more">
                <button type="button" className="ds-btn ds-btn--ghost" onClick={loadMore} disabled={loadingMore} aria-busy={loadingMore}>
                  {loadingMore ? t(locale, "loading") : isAr ? "عرض المزيد" : "Load more"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <style jsx global>{`
        .browse-search { position: relative; width: min(440px, 100%); display: flex; align-items: center; }
        .browse-search__icon { position: absolute; inset-inline-start: 18px; color: var(--text-soft); display: flex; pointer-events: none; }
        .browse-search input {
          width: 100%;
          min-height: 48px;
          padding-inline: 46px 48px;
          border-radius: var(--r-pill);
          border: 1px solid var(--hairline);
          background: var(--surface-raised);
          color: var(--text-strong);
          font-size: 15px;
        }
        .browse-search input:focus { border-color: var(--border); }
        .browse-search input:focus:not(:focus-visible) { outline: none; }
        .browse-search input:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
        .browse-search input::-webkit-search-cancel-button { display: none; }
        .browse-search__clear { position: absolute; inset-inline-end: 2px; color: var(--text-soft); }

        .browse-bar { display: flex; flex-direction: column; gap: 12px; margin-bottom: 24px; }
        .browse-cats { overflow-x: auto; scrollbar-width: none; max-width: 100%; }
        .browse-cats::-webkit-scrollbar { display: none; }
        .browse-cats .ds-tabs { flex-wrap: nowrap; }
        .browse-cats .ds-tab { white-space: nowrap; }
        .browse-bar__end { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
        .browse-count { color: var(--text-soft); }
        .browse-filter-btn { min-height: 44px; }
        .browse-filter-btn__count {
          min-width: 22px;
          height: 22px;
          padding: 0 6px;
          border-radius: var(--r-pill);
          background: var(--action-bg);
          color: var(--action-fg);
          font-size: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .browse-layout { display: flex; gap: 32px; align-items: flex-start; }
        .browse-main { flex: 1; min-width: 0; }
        .browse-grid { display: grid; gap: var(--card-gap); grid-template-columns: 1fr; }
        @media (min-width: 380px) { .browse-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; } }
        @media (min-width: 640px) { .browse-grid { gap: var(--card-gap); } }
        @media (min-width: 900px) { .browse-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (min-width: 1400px) { .browse-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
        .browse-msg { color: var(--text-soft); text-align: center; padding: 48px 16px; }
        .browse-empty { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; padding-block: 48px; }
        .browse-more { display: flex; justify-content: center; margin-top: 40px; }
        @media (min-width: 768px) {
          .browse-bar { flex-direction: row; align-items: center; justify-content: space-between; }
          .browse-cats { margin-inline: 0; padding-inline: 0; }
          .browse-bar__end { gap: 16px; }
        }
        @media (min-width: 1024px) {
          .browse-filter-btn { display: none; }
        }
      `}</style>
    </div>
  );
}
