"use client";
// Live suggestions under the header search. Uses the same cached search endpoint as the listing
// (6 card-sized results), debounced and cancelling stale requests, so typing never queues up work.
import React, { useEffect, useState } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import { catalogService } from "@/features/catalog/services/catalog";
import type { FabricSummary } from "@/features/catalog/types";
import { thumbnailSrc } from "@/lib/images";
import { formatPrice } from "@/lib/format";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 200;

export default function SearchSuggestions({ query, locale, onPick }: { query: string; locale: Locale; onPick: () => void }) {
  const [results, setResults] = useState<FabricSummary[]>([]);
  const q = query.trim();

  useEffect(() => {
    if (q.length < MIN_CHARS) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      catalogService
        .list({ search: q, pageSize: 6 }, controller.signal)
        .then((r) => setResults(r.items))
        .catch(() => {});
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [q]);

  if (q.length < MIN_CHARS || results.length === 0) return null;

  const isAr = locale === "ar";
  return (
    <ul className="search-sug" aria-label={isAr ? "اقتراحات البحث" : "Search suggestions"} data-stagger="">
      {results.map((f, i) => {
        const photo = f.photos[0]?.src;
        return (
          <li key={f.id} className="ds-enter" style={{ "--i": Math.min(i, 5) } as React.CSSProperties}>
            <Link href={`/fabrics/${f.id}`} onClick={onPick} className="search-sug__link">
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbnailSrc(photo)} alt="" width={44} height={55} loading="lazy" decoding="async" className="search-sug__img" />
              ) : (
                <span className="search-sug__img" />
              )}
              <span className="search-sug__name">{isAr ? f.nameAr || f.nameEn : f.nameEn || f.nameAr}</span>
              {f.pricePerMeter > 0 && <span className="search-sug__price">{formatPrice(f.pricePerMeter, locale)}</span>}
            </Link>
          </li>
        );
      })}
      <style jsx global>{`
        .search-sug { list-style: none; margin: 8px auto 0; padding: 0; max-width: 680px; display: flex; flex-direction: column; gap: 4px; }
        .search-sug__link {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 56px;
          padding: 6px 8px;
          border-radius: var(--r-small);
          text-decoration: none;
          color: var(--text-strong);
          transition: background-color var(--d-hover) var(--ease-in-out);
        }
        @media (hover: hover) { .search-sug__link:hover { background: var(--hairline); } }
        .search-sug__link:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }
        .search-sug__img { width: 44px; height: 55px; object-fit: cover; border-radius: 10px; flex-shrink: 0; background: var(--surface-raised); }
        .search-sug__name { flex: 1; min-width: 0; font-size: 15px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .search-sug__price { color: var(--text-soft); font-size: 14px; white-space: nowrap; }
      `}</style>
    </ul>
  );
}
