// Admin layout — not linked from customer nav
import type { Metadata } from "next";
import "@/styles/admin.css";

export const metadata: Metadata = {
  title: "Admin — Al-Mostafa (Not public)",
  robots: "noindex, nofollow",
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="adm-root">
      {children}
    </div>
  );
}
