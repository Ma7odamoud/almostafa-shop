import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "الشحن وسياسة الاسترجاع | Shipping & Returns",
  description:
    "تفاصيل التوصيل داخل القاهرة والجيزة وسياسة قص الأقمشة والاسترجاع في دار المصطفى — Delivery details and fabric cut return policy at Al-Mostafa.",
  path: "/shipping-policy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
