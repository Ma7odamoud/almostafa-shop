import { t, type Locale } from "@/lib/i18n";

/** The website's stock wording: "sold out", "only X m left" (below 10 m) or just "in stock". */
export function stockLabel(fabric: { availability: string; remainingMeters: number | null }, locale: Locale): string {
  if (fabric.availability === "sold_out") return t(locale, "soldOut");
  if (fabric.remainingMeters != null) return t(locale, "remainingMeters").replace("{n}", String(fabric.remainingMeters));
  return t(locale, "inStock");
}

export function isSoldOut(fabric: { availability: string }): boolean {
  return fabric.availability === "sold_out";
}
