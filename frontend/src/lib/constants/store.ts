// Store contact, storefront photo, and map settings — single source of truth.
// To replace placeholders later:
// 1. Storefront photo: drop your photo at `frontend/public/assets/showroom/showroom.jpg`
//    OR update `STOREFRONT_PHOTO` below to your image path under `frontend/public/`.
// 2. Store map location: replace `MAP_LAT`, `MAP_LNG`, and `MAP_LINK` below with your real Google Maps link & coordinates.
export const STORE_SETTINGS = {
  ADDRESS_AR: "وسط البلد، القاهرة، مصر",
  ADDRESS_EN: "Downtown Cairo, Egypt",
  HOURS_AR: "السبت – الخميس: 10:00 ص – 10:00 م",
  HOURS_EN: "Sat – Thu: 10:00 AM – 10:00 PM",
  EMAIL: "contactalmostafainfo@gmail.com",
  PHONE: "",

  // ── STOREFRONT PHOTO PLACEHOLDER ──
  // Replace with your real storefront photo path (e.g. "/assets/showroom/showroom.jpg").
  STOREFRONT_PHOTO: "/assets/showroom/storefront-placeholder.svg",

  // ── LOCATION MAP PLACEHOLDERS (Downtown Cairo) ──
  // Replace with your exact Google Maps coordinates and share URL.
  MAP_LAT: 30.0444,
  MAP_LNG: 31.2357,
  MAP_LINK: "",
  MAP_PLACEHOLDER_LINK: "https://www.google.com/maps/search/?api=1&query=30.0444,31.2357",
};

export function hasRealValue(val?: string): boolean {
  if (!val) return false;
  return val.trim().length > 0 && !val.includes("[to be provided]") && !val.includes("to be provided");
}

/** Returns the real Google Maps URL when configured, otherwise the placeholder Google Maps URL. */
export function getStoreMapUrl(): string {
  return hasRealValue(STORE_SETTINGS.MAP_LINK)
    ? STORE_SETTINGS.MAP_LINK
    : STORE_SETTINGS.MAP_PLACEHOLDER_LINK;
}

/** Returns the embeddable Google Maps iframe URL for the configured coordinates. */
export function getStoreMapEmbedUrl(locale: "ar" | "en"): string {
  const { MAP_LAT, MAP_LNG } = STORE_SETTINGS;
  return `https://maps.google.com/maps?q=${MAP_LAT},${MAP_LNG}&hl=${locale}&z=16&output=embed`;
}
