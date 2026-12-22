import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "إلغاء التنبيه | Stop Notification",
  description: "إلغاء تنبيه توفر القماش — Stop a back-in-stock fabric notification.",
  path: "/notify/unsubscribe",
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
