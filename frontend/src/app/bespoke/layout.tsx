import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "التفصيل الخاص | Bespoke Tailoring",
  description:
    "بدل وجاكيتات مفصّلة على مقاسك وذوقك بأرقى الأقمشة الرجالية في معرض المصطفى بوسط البلد — Bespoke suits and jackets crafted to your exact measurements in Downtown Cairo.",
  path: "/bespoke",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
