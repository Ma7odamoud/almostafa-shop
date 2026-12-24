import type { Metadata } from "next";
import { Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import "@/styles/design-system.css";
import { Providers } from "./providers";
import StyledJsxRegistry from "./registry";
import { getPreferences } from "@/lib/preferences/server";
import { siteUrl } from "@/lib/constants/site";
import { DEFAULT_DESCRIPTION, DEFAULT_OG_IMAGE, DEFAULT_TITLE, SITE_NAME } from "@/lib/metadata";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const prefs = await getPreferences();
  return (
    <html
      lang={prefs.locale}
      dir={prefs.locale === "ar" ? "rtl" : "ltr"}
      data-theme={prefs.theme}
      className={cormorant.variable}
      suppressHydrationWarning
    >
      <head>
        {/* Enables scroll-reveal styles only when JavaScript can reveal them again (no invisible content without JS). */}
        <script
          dangerouslySetInnerHTML={{
            __html: "if('IntersectionObserver' in window)document.documentElement.classList.add('motion-ok')",
          }}
        />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        {/* Arabic pages use the Tajawal web font; fetching it with the HTML (instead of after the CSS) means text is
            usually drawn once in the right font, so lines don't reflow and the layout doesn't jump. ~27 KB in total. */}
        {prefs.locale === "ar" &&
          ["Regular", "Medium", "Bold"].map((weight) => (
            <link key={weight} rel="preload" as="font" type="font/woff2" crossOrigin="anonymous"
              href={`/fonts/tajawal/Tajawal-${weight}-Arabic.woff2`} />
          ))}
      </head>
      <body>
        <a href="#main-content" className="ds-skip-link">
          {prefs.locale === "ar" ? "تخطي إلى المحتوى الرئيسي" : "Skip to main content"}
        </a>
        <StyledJsxRegistry>
        <Providers locale={prefs.locale} theme={prefs.theme} fromCookie={prefs.fromCookie}>
          <Header />
          <main id="main-content" style={{ minHeight: "70svh" }}>
            {children}
          </main>
          <Footer />
        </Providers>
        </StyledJsxRegistry>
      </body>
    </html>
  );
}
