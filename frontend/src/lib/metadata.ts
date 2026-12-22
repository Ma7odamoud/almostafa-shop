import type { Metadata } from "next";

export const SITE_NAME = "Al-Mostafa | المصطفى";
export const DEFAULT_TITLE = "Al-Mostafa | المصطفى — Fine Fabrics & Bespoke Tailoring";
export const DEFAULT_DESCRIPTION =
  "دار المصطفى للأقمشة الرجالية الفاخرة والتفصيل بالمقاس في وسط البلد، القاهرة — Fine menswear fabrics and bespoke tailoring in Downtown Cairo.";
export const DEFAULT_OG_IMAGE = "/og-image.png";

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  image?: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  image = DEFAULT_OG_IMAGE,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const fullTitle = `${title} — ${SITE_NAME}`;
  const isDefaultImage = image === DEFAULT_OG_IMAGE;

  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    robots: noIndex ? { index: false, follow: false } : undefined,
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      type: "website",
      images: [
        isDefaultImage
          ? { url: image, width: 1200, height: 630, alt: SITE_NAME }
          : { url: image, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [image],
    },
  };
}
