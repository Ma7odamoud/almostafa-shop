// Cart page with inline quantity stepper
"use client";
import React from "react";
import Link from "next/link";
import { useLang } from "@/lib/preferences/preferences";
import { useCart } from "@/features/cart/cart-context";
import { t } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import { MinusIcon, PlusIcon, XIcon } from "@/components/ui/Icons";
import PageHeader from "@/components/ui/PageHeader";

export default function CartPage() {
  const { locale } = useLang();
  const { items, updateItemMeters, removeItem, total } = useCart();
  const isAr = locale === "ar";

  return (
    <div className="ds-page">
      <PageHeader lines={isAr ? ["سلة", "*التسوق*"] : ["Your shopping", "*cart*"]} />

      <div className="ds-container">
        {items.length === 0 ? (
          <div className="ds-card cart-empty" data-reveal="">
            <p className="ds-body" style={{ fontSize: 18, color: "var(--text-strong)" }}>{t(locale, "cartEmpty")}</p>
            <Link href="/fabrics" className="ds-btn ds-btn--action">
              {t(locale, "continueShopping")}
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <ul className="cart-list" data-stagger="">
              {items.map((item) => {
                const name = isAr ? item.fabricNameAr : item.fabricNameEn;
                const hasPrice = item.pricePerMeter > 0;
                return (
                  <li key={item.fabricId} className="ds-card cart-row" data-reveal="">
                    <div className="cart-row__top">
                      <Link href={`/fabrics/${item.fabricId}`} className="ds-card-title ds-link">
                        {name}
                      </Link>
                      <button
                        type="button"
                        className="ds-icon-btn"
                        onClick={() => removeItem(item.fabricId)}
                        aria-label={`${t(locale, "remove")}: ${name}`}
                        title={t(locale, "remove")}
                        style={{ color: "var(--text-soft)", marginTop: -10, marginInlineEnd: -10 }}
                      >
                        <XIcon size={16} />
                      </button>
                    </div>
                    <div className="cart-row__bottom">
                      <div className="cart-stepper">
                        <button
                          type="button"
                          className="ds-icon-btn"
                          onClick={() => updateItemMeters(item.fabricId, Math.max(0.5, item.meters - 0.5))}
                          aria-label={isAr ? "تقليل الأمتار" : "Decrease meters"}
                        >
                          <MinusIcon size={14} />
                        </button>
                        <span>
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
                      <div style={{ textAlign: "end" }}>
                        <p className="ds-price" style={{ fontSize: 17 }}>
                          {hasPrice ? formatPrice(item.meters * item.pricePerMeter, locale) : t(locale, "demoPrice")}
                        </p>
                        {hasPrice && (
                          <p className="ds-label" style={{ color: "var(--text-soft)", marginTop: 2 }}>
                            × {formatPrice(item.pricePerMeter, locale)}
                          </p>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <aside className="ds-card cart-summary" data-reveal="">
              <div className="cart-summary__line">
                <span>{t(locale, "deliveryFee")}</span>
                <span style={{ color: "var(--text-soft)" }}>{t(locale, "deliveryFeeTbc")}</span>
              </div>
              <div className="cart-summary__line cart-summary__total">
                <span>{t(locale, "total")}</span>
                <span className="ds-price" style={{ fontSize: 22 }}>
                  {total > 0 ? formatPrice(total, locale) : t(locale, "demoPrice")}
                </span>
              </div>
              <p className="ds-field-hint" style={{ lineHeight: 1.6 }}>{t(locale, "deliveryNote")}</p>
              <Link href="/payment" className="ds-btn ds-btn--action" style={{ width: "100%", minHeight: 52 }}>
                {t(locale, "checkout")}
              </Link>
              <Link href="/fabrics" className="ds-link cart-summary__more">
                {t(locale, "continueShopping")}
              </Link>
            </aside>
          </div>
        )}
      </div>

      <style jsx global>{`
        .cart-empty { display: flex; flex-direction: column; align-items: center; gap: 24px; padding-block: 56px; text-align: center; }
        .cart-layout { display: grid; gap: 24px; align-items: start; }
        .cart-list { list-style: none; display: flex; flex-direction: column; gap: 12px; }
        .cart-row { display: flex; flex-direction: column; gap: 12px; }
        .cart-row__top { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
        .cart-row__bottom { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
        .cart-stepper { display: inline-flex; align-items: center; border: 1px solid var(--hairline); border-radius: var(--r-pill); background: var(--surface); }
        .cart-stepper span { min-width: 60px; text-align: center; font-size: 15px; font-weight: var(--w-medium); color: var(--text-strong); }
        .cart-summary { display: flex; flex-direction: column; gap: 16px; }
        .cart-summary__line { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 15px; color: var(--text); }
        .cart-summary__total { padding-top: 16px; border-top: 1px solid var(--hairline); color: var(--text-strong); font-size: 17px; }
        .cart-summary__more { align-self: center; min-height: 44px; display: inline-flex; align-items: center; color: var(--text-strong); }
        @media (min-width: 900px) {
          .cart-layout { grid-template-columns: minmax(0, 1.6fr) minmax(300px, 1fr); gap: 32px; }
          .cart-summary { position: sticky; top: calc(var(--nav-h) + var(--nav-top) + 24px); }
        }
      `}</style>
    </div>
  );
}
