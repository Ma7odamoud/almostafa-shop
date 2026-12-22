import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "دليل المقاسات والعناية | Measurement & Care Guide",
  description:
    "احسب الأمتار المطلوبة لكل قطعة وتعرف على طرق العناية بأقمشة الصوف والكتان والكاشمير — Meterage guide and fabric care tips from Al-Mostafa.",
  path: "/care-guide",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
