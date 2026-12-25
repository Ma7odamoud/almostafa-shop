"use client";
// Sticky pill navigation. Links at the start, logo in the centre, tools at the end.
// On the home page it floats transparent over the hero and turns solid (hairline + soft shadow) after 80px.
// It hides while scrolling down and comes back on scroll up. Menu and cart open as side drawers.
import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useTheme, useLang } from "@/lib/preferences/preferences";
import { useCart } from "@/features/cart/cart-context";
import { useCartUI } from "@/features/cart/cart-ui";
import { t } from "@/lib/i18n";
import SearchSuggestions from "@/features/catalog/components/SearchSuggestions";
import Drawer from "@/components/ui/Drawer";
import { renderAccent } from "@/components/ui/Accent";
import {
  ListIcon,
  XIcon,
  SunIcon,
  MoonIcon,
  CaretLeftIcon,
  CaretRightIcon,
  ConcreteShoppingBagIcon,
  MagnifyingGlassIcon,
} from "@/components/ui/Icons";

const SOLID_AFTER = 80;

export default function Header() {
  const { theme, toggleTheme } = useTheme();
  const { locale, toggleLocale } = useLang();
  const { items } = useCart();
  const { openCart, pulse, open: cartOpen } = useCartUI();
  const pathname = usePathname();
  const router = useRouter();

  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const searchPanelRef = React.useRef<HTMLDivElement>(null);
  const searchTriggerRef = React.useRef<HTMLButtonElement | null>(null);

  const cartCount = items.length; // number of fabrics (not metres)
  const isHome = pathname === "/";
  const isAr = locale === "ar";

  useEffect(() => {
    let lastY = window.scrollY;
    function onScroll() {
      const y = window.scrollY;
      setScrolled(y > SOLID_AFTER);
      if (Math.abs(y - lastY) > 6) {
        setHidden(y > lastY && y > 320);
        lastY = y;
      }
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const closeAndRestore = () => {
      setSearchOpen(false);
      window.requestAnimationFrame(() => searchTriggerRef.current?.focus({ preventScroll: true }));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeAndRestore();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (searchPanelRef.current?.contains(target)) return;
      if (searchTriggerRef.current?.contains(target)) return;
      setSearchOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [searchOpen]);

  const transparent = isHome && !scrolled && !searchOpen;
  const isHidden = hidden && !searchOpen && !menuOpen && !cartOpen;

  if (pathname?.startsWith("/admin")) return null;

  const links = [
    { href: "/fabrics", label: t(locale, "fabrics") },
    { href: "/bespoke", label: isAr ? "التفصيل" : "Bespoke" },
    { href: "/about", label: isAr ? "قصتنا" : "Our story" },
    { href: "/contact", label: t(locale, "contact") },
  ];

  const themeLabel =
    theme === "dark" ? (isAr ? "التحويل للوضع الفاتح" : "Switch to light mode") : isAr ? "التحويل للوضع الداكن" : "Switch to dark mode";

  return (
    <>
      <header className={`site-nav${transparent ? " is-transparent" : ""}${isHidden ? " is-hidden" : ""}`}>
        <div className="site-nav__pill">
          {/* START: menu (mobile) / links (desktop) */}
          <div className="site-nav__start">
            <button
              type="button"
              className="ds-icon-btn site-nav__menu-btn"
              onClick={() => setMenuOpen(true)}
              aria-label={isAr ? "فتح القائمة" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="menu-drawer"
            >
              <ListIcon size={22} />
            </button>
            <nav className="site-nav__links" aria-label={isAr ? "التصفح الرئيسي" : "Main"}>
              {links.map(({ href, label }) => (
                <Link key={href} href={href} className="site-nav__link" aria-current={pathname === href ? "page" : undefined}>
                  {label}
                </Link>
              ))}
            </nav>
          </div>

          {/* CENTRE: logo */}
          <Link href="/" className="site-nav__logo" aria-label={isAr ? "المصطفى — الرئيسية" : "Al-Mostafa — Home"}>
            <Image src="/logo.png" alt="" width={110} height={80} priority style={{ width: "auto", height: "100%" }} />
          </Link>

          {/* END: tools */}
          <div className="site-nav__end">
            <button
              type="button"
              className="site-nav__search-pill"
              onClick={(e) => {
                searchTriggerRef.current = e.currentTarget;
                setSearchOpen((s) => !s);
              }}
              aria-expanded={searchOpen}
              aria-controls="site-search"
            >
              <MagnifyingGlassIcon size={16} />
              <span>{isAr ? "ابحث عن قماش..." : "Search fabrics..."}</span>
            </button>
            <button
              type="button"
              className="ds-icon-btn site-nav__search-icon"
              onClick={(e) => {
                searchTriggerRef.current = e.currentTarget;
                setSearchOpen((s) => !s);
              }}
              aria-label={isAr ? "بحث" : "Search"}
              aria-expanded={searchOpen}
              aria-controls="site-search"
            >
              {searchOpen ? <XIcon size={20} /> : <MagnifyingGlassIcon size={20} />}
            </button>
            <button type="button" className="ds-icon-btn site-nav__desktop-only" onClick={toggleTheme} aria-label={themeLabel} title={themeLabel}>
              {theme === "dark" ? <SunIcon size={19} /> : <MoonIcon size={19} />}
            </button>
            <span className="site-nav__desktop-only">
              <LanguageButton isAr={isAr} onClick={toggleLocale} />
            </span>
            <button
              type="button"
              className="ds-icon-btn site-nav__cart"
              onClick={(e) => openCart(e.currentTarget)}
              aria-label={isAr ? `سلة التسوق (${cartCount})` : `Shopping cart (${cartCount})`}
              aria-haspopup="dialog"
              aria-controls="cart-drawer"
            >
              <ConcreteShoppingBagIcon size={20} />
              {cartCount > 0 && (
                <span key={pulse} className={`site-nav__badge${pulse ? " ds-pulse" : ""}`} aria-hidden="true">
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search panel (frosted) */}
        {searchOpen && (
          <div id="site-search" ref={searchPanelRef} className="site-nav__search ds-frost">
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const q = searchInput.trim();
                setSearchOpen(false);
                router.push(q ? `/fabrics?q=${encodeURIComponent(q)}` : "/fabrics");
              }}
              style={{ display: "flex", gap: 8, alignItems: "center" }}
            >
              <input
                type="search"
                autoFocus
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder={isAr ? "ابحث عن قماش أو خامة..." : "Search fabric or material..."}
                aria-label={isAr ? "بحث عن قماش" : "Search fabrics"}
                className="site-nav__search-input"
              />
              <button type="submit" className="ds-btn ds-btn--action">
                {isAr ? "بحث" : "Search"}
              </button>
            </form>
            <SearchSuggestions query={searchInput} locale={locale} onPick={() => setSearchOpen(false)} />
          </div>
        )}
      </header>

      {/* Pages without a hero start below the floating bar */}
      {!isHome && <div aria-hidden="true" style={{ height: "calc(var(--nav-h) + 2 * var(--nav-top))" }} />}

      {/* Menu drawer */}
      <Drawer
        id="menu-drawer"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        closeLabel={isAr ? "إغلاق القائمة" : "Close menu"}
        title={renderAccent(isAr ? "*المصطفى*" : "Al-*Mostafa*")}
        footer={
          <div className="ds-row" style={{ "--ri": 7, display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" } as React.CSSProperties}>
            <button type="button" className="ds-btn ds-btn--ghost ds-btn--sm" onClick={toggleTheme}>
              {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
              {theme === "dark" ? t(locale, "themeLight") : t(locale, "themeDark")}
            </button>
            <LanguageButton isAr={isAr} onClick={toggleLocale} />
          </div>
        }
      >
        <nav style={{ display: "flex", flexDirection: "column" }} aria-label={isAr ? "قائمة التصفح" : "Navigation menu"}>
          {[{ href: "/", label: t(locale, "home") }, ...links, { href: "/cart", label: `${t(locale, "cart")} (${cartCount})` }].map(
            ({ href, label }, i) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className="ds-row menu-link"
                aria-current={pathname === href ? "page" : undefined}
                style={{ "--ri": i } as React.CSSProperties}
              >
                <span>{label}</span>
                {isAr ? <CaretLeftIcon size={16} /> : <CaretRightIcon size={16} />}
              </Link>
            ),
          )}
        </nav>
      </Drawer>

      <style jsx global>{`
        .site-nav {
          position: fixed;
          top: var(--nav-top);
          inset-inline: 0;
          z-index: 1000;
          padding-inline: calc(var(--gutter) - 12px);
          transition: transform var(--d-state) var(--ease-in-out);
          pointer-events: none;
        }
        .site-nav.is-hidden { transform: translate3d(0, calc(-100% - var(--nav-top) - 8px), 0); }
        .site-nav__pill {
          pointer-events: auto;
          position: relative;
          max-width: calc(var(--maxw) + 24px);
          margin-inline: auto;
          height: var(--nav-h);
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          align-items: center;
          padding-inline: 12px;
          border-radius: var(--r-pill);
          color: var(--text-strong);
          isolation: isolate;
        }
        /* The solid fill (bg + hairline + soft shadow) is a layer that fades with opacity. */
        .site-nav__pill::before {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: inherit;
          background: var(--bg);
          border: 1px solid var(--hairline);
          box-shadow: var(--shadow-float);
          transition: opacity var(--d-state) var(--ease-in-out);
        }
        .site-nav__pill::after {
          content: "";
          position: absolute;
          inset: 0;
          z-index: -1;
          border-radius: inherit;
          border: 1px solid color-mix(in srgb, var(--paper) 22%, transparent);
          opacity: 0;
          transition: opacity var(--d-state) var(--ease-in-out);
        }
        /* Transparent over the hero: paper text, no fill. */
        .site-nav.is-transparent .site-nav__pill { color: var(--paper); }
        .site-nav.is-transparent .site-nav__pill::before { opacity: 0; }
        .site-nav.is-transparent .site-nav__pill::after { opacity: 1; }
        .site-nav.is-transparent :focus-visible { outline-color: var(--paper); }
        .site-nav__start, .site-nav__end { display: flex; align-items: center; gap: 2px; min-width: 0; }
        .site-nav__end { justify-content: flex-end; }
        .site-nav__logo { display: flex; align-items: center; justify-content: center; height: calc(var(--nav-h) - 8px); padding-inline: 8px; }
        .site-nav__links { display: none; margin-inline-start: -12px; }
        .site-nav__link {
          display: inline-flex;
          align-items: center;
          min-height: 44px;
          padding-inline: 12px;
          font-size: 15px;
          font-weight: var(--w-medium);
          white-space: nowrap;
          color: inherit;
          text-decoration: underline;
          text-decoration-color: transparent;
          text-underline-offset: 6px;
          transition: text-decoration-color var(--d-hover) var(--ease-in-out);
        }
        .site-nav__link:hover, .site-nav__link[aria-current="page"] { color: inherit; text-decoration-color: currentColor; }
        html[lang="en"] .site-nav__link {
          font-size: 11.5px;
          font-weight: var(--w-medium);
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .site-nav__search-pill { display: none; }
        .site-nav__desktop-only { display: none !important; }
        .site-nav__cart { position: relative; }
        .site-nav__badge {
          position: absolute;
          top: 4px;
          inset-inline-end: 2px;
          min-width: 18px;
          height: 18px;
          padding: 0 5px;
          border-radius: var(--r-pill);
          background: var(--action-bg);
          color: var(--action-fg);
          font-size: 11px;
          font-weight: var(--w-bold);
          line-height: 18px;
          text-align: center;
          font-variant-numeric: tabular-nums;
        }
        .site-nav.is-transparent .site-nav__badge { background: var(--paper); color: var(--ink); }
        .site-nav.is-transparent .ds-icon-btn:hover { background: color-mix(in srgb, var(--paper) 14%, transparent); }

        .site-nav__search {
          pointer-events: auto;
          max-width: 720px;
          margin: 8px auto 0;
          padding: 12px;
          border-radius: var(--r-drawer);
          box-shadow: var(--shadow-float);
          animation: ds-rise var(--d-state) var(--ease-out) both;
          --rise: -8px;
        }
        .site-nav__search-input {
          flex: 1;
          min-width: 0;
          min-height: 44px;
          padding: 0 18px;
          border-radius: var(--r-pill) !important;
          border: 1px solid var(--hairline) !important;
          background: var(--surface-raised) !important;
          color: var(--text-strong) !important;
          font-family: inherit;
          outline-offset: 2px;
        }

        .menu-link {
          display: flex;
          align-items: center;
          justify-content: space-between;
          min-height: 56px;
          padding-inline: 4px;
          border-bottom: 1px solid var(--hairline);
          color: var(--text-strong);
          font-size: 18px;
          font-weight: var(--w-medium);
        }
        .menu-link:hover { color: var(--text-strong); }
        .menu-link[aria-current="page"] span { text-decoration: underline; text-underline-offset: 6px; }

        @media (min-width: 1024px) {
          .site-nav__menu-btn { display: none !important; }
          .site-nav__links { display: flex; }
          .site-nav__search-icon { display: none !important; }
          .site-nav__desktop-only { display: inline-flex !important; }
          .site-nav__search-pill {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            height: 44px;
            min-width: 200px;
            padding-inline: 16px;
            margin-inline-end: 4px;
            border-radius: var(--r-pill);
            border: 1px solid var(--hairline);
            background: var(--surface-raised);
            color: var(--text-soft);
            font-family: inherit;
            font-size: 14px;
            white-space: nowrap;
            cursor: pointer;
            transition: background-color var(--d-hover) var(--ease-in-out);
          }
          .site-nav.is-transparent .site-nav__search-pill {
            background: var(--frost-img-bg);
            border-color: var(--frost-img-border);
            color: var(--paper);
            -webkit-backdrop-filter: var(--frost-blur);
            backdrop-filter: var(--frost-blur);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .site-nav, .site-nav__search, .site-nav__pill::before, .site-nav__pill::after { transition: none; animation: none; }
        }
      `}</style>
    </>
  );
}

/** Language switch (same flags and labels as before). */
function LanguageButton({ isAr, onClick }: { isAr: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isAr ? "Switch to English" : "التحويل للغة العربية"}
      title={isAr ? "Switch to English" : "التحويل للغة العربية"}
      className="ds-icon-btn"
      style={{ flexDirection: "column", gap: 2, width: "auto", minWidth: 44, padding: "0 6px" }}
    >
      <span style={{ width: 20, height: 13, borderRadius: 2, overflow: "hidden", display: "block" }}>
        {isAr ? (
          <svg viewBox="0 0 60 30" width="20" height="13" xmlns="http://www.w3.org/2000/svg">
            <rect width="60" height="30" fill="#012169" />
            <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
            <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="4" />
            <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
            <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
          </svg>
        ) : (
          <svg viewBox="0 0 60 36" width="20" height="13" xmlns="http://www.w3.org/2000/svg">
            <rect width="60" height="12" fill="#CE1126" />
            <rect y="12" width="60" height="12" fill="#FFFFFF" />
            <rect y="24" width="60" height="12" fill="#000000" />
            <circle cx="30" cy="18" r="3.2" fill="#C9A84C" />
          </svg>
        )}
      </span>
      <span style={{ fontSize: 10, lineHeight: 1, fontFamily: isAr ? "var(--font-en)" : "var(--font-ar)" }}>{isAr ? "English" : "العربية"}</span>
    </button>
  );
}
