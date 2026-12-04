"use client";
// Cart presentation layer: the side drawer, the "added" toast and the header badge pulse.
// It only uses the existing cart store (cart-context.tsx) — same items, same localStorage, same checkout.
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart, type CartItem } from "./cart-context";
import { useLang } from "@/lib/preferences/preferences";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import Drawer from "@/components/ui/Drawer";
import { MinusIcon, PlusIcon, XIcon } from "@/components/ui/Icons";
import { renderAccent } from "@/components/ui/Accent";

interface CartUICtx {
  open: boolean;
  openCart: (trigger?: HTMLElement | null) => void;
  closeCart: () => void;
  /** Adds to the cart, then toast + badge pulse + drawer. */
  addAndShow: (item: CartItem, trigger?: HTMLElement | null) => void;
  pulse: number;
}

const Ctx = createContext<CartUICtx>({
  open: false,
  openCart: () => {},
  closeCart: () => {},
  addAndShow: () => {},
  pulse: 0,
});

export const useCartUI = () => useContext(Ctx);

export function CartUIProvider({ children }: { children: React.ReactNode }) {
  const { addItem } = useCart();
  const { locale } = useLang();
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const toastTimer = useRef<number | undefined>(undefined);
  const pathname = usePathname();

  // A page change closes the drawer.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  const openCart = useCallback((el?: HTMLElement | null) => {
    setTrigger(el ?? (document.activeElement as HTMLElement | null));
    setOpen(true);
  }, []);
  const closeCart = useCallback(() => setOpen(false), []);

  const addAndShow = useCallback(
    (item: CartItem, el?: HTMLElement | null) => {
      addItem(item);
      setPulse((p) => p + 1);
      const name = locale === "ar" ? item.fabricNameAr : item.fabricNameEn;
      const m = locale === "ar" ? `${item.meters} متر` : `${item.meters} m`;
      setToast(locale === "ar" ? `أضفنا ${m} من «${name}» للسلة` : `Added ${m} of “${name}” to your cart`);
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(null), 2600);
      setTrigger(el ?? null);
      window.setTimeout(() => setOpen(true), 120);
    },
    [addItem, locale],
  );

  return (
    <Ctx.Provider value={{ open, openCart, closeCart, addAndShow, pulse }}>
      {children}
      <CartDrawer open={open} onClose={closeCart} returnFocusTo={trigger} />
      <div className={`ds-toast ds-frost${toast ? " is-on" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </Ctx.Provider>
  );
}

function CartDrawer({ open, onClose, returnFocusTo }: { open: boolean; onClose: () => void; returnFocusTo: HTMLElement | null }) {
  const { items, updateItemMeters, removeItem, total } = useCart();
  const { locale } = useLang();
  const isAr = locale === "ar";
  const anyUnpriced = items.some((i) => !(i.pricePerMeter > 0));

  return (
    <Drawer
      id="cart-drawer"
      open={open}
      onClose={onClose}
      returnFocusTo={returnFocusTo}
      closeLabel={t(locale, "close")}
      title={renderAccent(isAr ? "*سلتك*" : "Your *cart*")}
      footer={
        items.length > 0 ? (
          <div className="ds-row" style={{ "--ri": items.length } as React.CSSProperties}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 16 }}>
              <span className="ds-body">{t(locale, "total")}</span>
              <span className="ds-price" style={{ fontSize: 18 }}>
                {total > 0 ? formatPrice(total, locale) : t(locale, "demoPrice")}
              </span>
            </div>
            {anyUnpriced && total > 0 && (
              <p className="ds-label" style={{ color: "var(--text-soft)", marginBottom: 12 }}>
                {isAr ? "بعض الأقمشة سعرها عند الاستفسار." : "Some fabrics are priced on enquiry."}
              </p>
            )}
            <Link href="/payment" className="ds-btn ds-btn--action" style={{ width: "100%", minHeight: 52 }} onClick={onClose}>
              {t(locale, "checkout")}
            </Link>
            <div style={{ textAlign: "center", marginTop: 12 }}>
              <Link href="/cart" className="ds-link ds-body" style={{ color: "var(--text-strong)", display: "inline-flex", minHeight: 44, alignItems: "center" }} onClick={onClose}>
                {isAr ? "عرض السلة بالكامل" : "View full cart"}
              </Link>
            </div>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="ds-row" style={{ textAlign: "center", padding: "48px 0" }}>
          <p className="ds-body" style={{ marginBottom: 24 }}>{t(locale, "cartEmpty")}</p>
          <Link href="/fabrics" className="ds-btn ds-btn--ghost" onClick={onClose}>
            {t(locale, "continueShopping")}
          </Link>
        </div>
      ) : (
        <ul style={{ listStyle: "none", display: "flex", flexDirection: "column" }}>
          {items.map((item, i) => {
            const name = isAr ? item.fabricNameAr : item.fabricNameEn;
            const priced = item.pricePerMeter > 0;
            return (
              <li
                key={item.fabricId}
                className="ds-row"
                style={{ "--ri": i, padding: "16px 0", borderBottom: "1px solid var(--hairline)" } as React.CSSProperties}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                  <Link href={`/fabrics/${item.fabricId}`} className="ds-card-title ds-link" onClick={onClose} style={{ fontSize: 16 }}>
                    {name}
                  </Link>
                  <button
                    type="button"
                    className="ds-icon-btn"
                    onClick={() => removeItem(item.fabricId)}
                    aria-label={`${t(locale, "remove")}: ${name}`}
                    style={{ marginTop: -10, marginInlineEnd: -10, color: "var(--text-soft)" }}
                  >
                    <XIcon size={16} />
                  </button>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 12 }}>
                  <div
                    style={{ display: "inline-flex", alignItems: "center", border: "1px solid var(--hairline)", borderRadius: "var(--r-pill)" }}
                  >
                    <button
                      type="button"
                      className="ds-icon-btn"
                      onClick={() => updateItemMeters(item.fabricId, Math.max(0.5, item.meters - 0.5))}
                      aria-label={isAr ? "تقليل الأمتار" : "Decrease meters"}
                    >
                      <MinusIcon size={14} />
                    </button>
                    <span style={{ minWidth: 56, textAlign: "center", fontSize: 14, fontWeight: 500, color: "var(--text-strong)" }}>
                      {item.meters} {isAr ? "م" : "m"}
                    </span>
                    <button
                      type="button"
                      className="ds-icon-btn"
                      onClick={() => updateItemMeters(item.fabricId, item.meters + 0.5)}
                      aria-label={isAr ? "زيادة الأمتار" : "Increase meters"}
                    >
                      <PlusIcon size={14} />
                    </button>
                  </div>
                  <span className="ds-price">
                    {priced ? formatPrice(item.pricePerMeter * item.meters, locale) : t(locale, "demoPrice")}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
