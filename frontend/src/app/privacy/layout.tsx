import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "الخصوصية والشروط | Privacy & Terms",
  description:
    "سياسة الخصوصية وشروط الاستخدام لمتجر دار المصطفى للأقمشة والتفصيل — Privacy policy and terms of use for Al-Mostafa.",
  path: "/privacy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
