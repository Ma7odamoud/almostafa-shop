import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "إتمام الطلب | Checkout",
  description: "أكمل طلب الأقمشة وتفاصيل التوصيل مع دار المصطفى — Complete your fabric order with Al-Mostafa.",
  path: "/payment",
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
