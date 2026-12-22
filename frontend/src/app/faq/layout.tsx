import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "الأسئلة الشائعة | FAQ",
  description:
    "إجابات واضحة حول شراء الأقمشة بالمتر، الأمتار المطلوبة للتفصيل، البروفات، والتوصيل — Answers to common questions about ordering fabrics and bespoke tailoring at Al-Mostafa.",
  path: "/faq",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
