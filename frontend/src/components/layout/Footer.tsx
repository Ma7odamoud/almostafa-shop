"use client";
// Footer: one full-width dark block with 32px top corners. Brand + store details at the start, three link columns
// at the end. Column titles use the accent face; links underline on hover only. One fade-in for the whole block.
import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { STORE_SETTINGS } from "@/lib/constants/store";
import { ClockIcon, EnvelopeIcon, MapPinIcon } from "@/components/ui/Icons";

export default function Footer() {
  const pathname = usePathname();
  const { locale } = useLang();
  if (pathname?.startsWith("/admin")) return null;
  const isAr = locale === "ar";
  const year = new Date().getFullYear();

  const columns = [
    {
      title: isAr ? "المتجر" : "Shop",
      links: [
        { href: "/", label: t(locale, "home") },
        { href: "/fabrics", label: t(locale, "fabrics") },
        { href: "/bespoke", label: isAr ? "التفصيل الخاص" : "Bespoke Tailoring" },
        { href: "/about", label: isAr ? "قصتنا وتراثنا" : "Our Heritage" },
        { href: "/contact", label: t(locale, "contact") },
      ],
    },
    {
      title: isAr ? "الأقسام" : "Collections",
      links: [
        { href: "/fabrics?category=suit", label: isAr ? "أقمشة البدل" : "Suiting Fabrics" },
        { href: "/fabrics?category=jacket", label: isAr ? "أقمشة الجاكيتات" : "Jacketing" },
        { href: "/fabrics?category=trousers", label: isAr ? "أقمشة البناطيل" : "Trousering" },
        { href: "/fabrics?category=coat", label: isAr ? "أقمشة المعاطف" : "Overcoating" },
      ],
    },
    {
      title: isAr ? "المساعدة" : "Help",
      links: [
        { href: "/care-guide", label: isAr ? "دليل المقاسات والعناية" : "Measurement & Care Guide" },
        { href: "/faq", label: isAr ? "الأسئلة الشائعة" : "FAQ" },
        { href: "/shipping-policy", label: isAr ? "الشحن وسياسة الاسترجاع" : "Shipping & Return Policy" },
        { href: "/privacy", label: isAr ? "الخصوصية والشروط" : "Privacy & Terms" },
      ],
    },
  ];

  return (
    <footer className="site-footer" data-reveal="fade">
      <div className="ds-container">
        <div className="site-footer__grid">
          <div className="site-footer__brand">
            <Link href="/" aria-label={isAr ? "المصطفى — الرئيسية" : "Al-Mostafa — Home"} style={{ display: "inline-block" }}>
              <Image src="/logo.png" alt="" width={150} height={109} style={{ width: 150, height: "auto" }} />
            </Link>
            <p className="site-footer__text">
              {isAr
                ? "دار المصطفى للأقمشة الرجالية الفاخرة والتفصيل حسب الطلب — حرفية كلاسيكية في قلب القاهرة."
                : "House of Al-Mostafa for fine menswear fabrics and bespoke tailoring — classic craftsmanship in the heart of Cairo."}
            </p>
            <ul className="site-footer__contact">
              <li>
                <EnvelopeIcon size={16} />
                <a href={`mailto:${STORE_SETTINGS.EMAIL}`} className="ds-link" style={{ wordBreak: "break-all", display: "inline-flex", alignItems: "center", minHeight: 44 }}>
                  {STORE_SETTINGS.EMAIL}
                </a>
              </li>
              <li>
                <MapPinIcon size={16} />
                <span>{isAr ? STORE_SETTINGS.ADDRESS_AR : STORE_SETTINGS.ADDRESS_EN}</span>
              </li>
              <li>
                <ClockIcon size={16} />
                <span>{isAr ? STORE_SETTINGS.HOURS_AR : STORE_SETTINGS.HOURS_EN}</span>
              </li>
            </ul>
          </div>

          <div className="site-footer__cols">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h3 className="site-footer__title">
                  <span className="accent-word">{col.title}</span>
                </h3>
                <ul>
                  {col.links.map(({ href, label }) => (
                    <li key={href}>
                      <Link href={href} className="ds-link site-footer__link">
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="site-footer__bottom">
          <p>
            © {year} {isAr ? "المصطفى — " : "AL-MOSTAFA — "}
            {t(locale, "footerRights")}
          </p>
          <p>{isAr ? "القاهرة · مصر" : "CAIRO · EGYPT"}</p>
        </div>
      </div>

      <style jsx global>{`
        .site-footer {
          margin-top: var(--section-y);
          background: var(--footer-bg);
          color: var(--footer-muted);
          border-start-start-radius: var(--r-footer);
          border-start-end-radius: var(--r-footer);
          padding-top: clamp(48px, 7vw, 96px);
          padding-bottom: calc(24px + env(safe-area-inset-bottom));
        }
        .site-footer :focus-visible { outline-color: var(--footer-fg); }
        .site-footer__grid {
          display: grid;
          gap: 48px;
          padding-bottom: 48px;
        }
        .site-footer__brand { display: flex; flex-direction: column; gap: 20px; align-items: flex-start; }
        .site-footer__text { font-size: 15px; line-height: 1.65; max-width: 36ch; }
        .site-footer__contact { list-style: none; display: flex; flex-direction: column; gap: 10px; font-size: 14px; }
        .site-footer__contact li { display: flex; gap: 10px; align-items: center; }
        .site-footer__contact a { color: var(--footer-fg); }
        .site-footer__cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px 24px; }
        .site-footer__title { font-size: 18px; margin-bottom: 12px; color: var(--footer-fg); }
        .site-footer__title .accent-word { color: var(--footer-fg); }
        .site-footer__cols ul { list-style: none; }
        .site-footer__link {
          display: inline-flex;
          align-items: center;
          min-height: 44px;
          font-size: 15px;
          color: var(--footer-muted);
        }
        .site-footer__link:hover { color: var(--footer-fg); }
        .site-footer__bottom {
          display: flex;
          flex-wrap: wrap;
          justify-content: space-between;
          gap: 8px 24px;
          padding-top: 24px;
          border-top: 1px solid var(--footer-hairline);
          font-size: 12px;
          letter-spacing: 0.04em;
        }
        @media (min-width: 640px) {
          .site-footer__cols { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        }
        @media (min-width: 1024px) {
          .site-footer__grid { grid-template-columns: 1fr 1.6fr; gap: 64px; }
        }
      `}</style>
    </footer>
  );
}
