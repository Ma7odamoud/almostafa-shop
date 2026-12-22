import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata({
  title: "سلة التسوق | Shopping Cart",
  description: "مراجعة الأقمشة والكميات المختارة في سلة التسوق — Review your selected fabrics and meterage.",
  path: "/cart",
  noIndex: true,
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
