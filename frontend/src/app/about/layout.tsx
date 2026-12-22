import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "قصتنا وتراثنا | Our Heritage",
  description:
    "تعرف على قصة دار المصطفى للأقمشة الرجالية الفاخرة والتفصيل الكلاسيكي في وسط البلد، القاهرة — Discover the heritage of House of Al-Mostafa in Downtown Cairo.",
  path: "/about",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
