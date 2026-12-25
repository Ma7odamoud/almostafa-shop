// Dedicated Admin Featured Fabrics page (/admin/featured)
import { redirect } from "next/navigation";
import { getAdminSession } from "@/features/auth/session.server";
import AdminDashboard from "@/features/admin/components/AdminDashboard";

export default async function AdminFeaturedPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  return <AdminDashboard email={session.email} initialTab="featured" />;
}
