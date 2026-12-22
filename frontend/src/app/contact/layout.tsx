import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "تواصل معنا وحجز موعد | Contact & Tailoring",
  description:
    "تواصل مع دار المصطفى أو احجز موعد قياس وتفصيل خاص في معرضنا بوسط البلد، القاهرة — Contact Al-Mostafa or book a private tailoring fitting in Downtown Cairo.",
  path: "/contact",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
