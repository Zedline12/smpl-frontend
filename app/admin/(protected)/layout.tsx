import React from "react";
import { AdminNavbar } from "@/features/admin/components/AdminNavbar";
import { AdminSidebar } from "@/features/admin/components/AdminSidebar";
import { cookies } from "next/headers";
import { fetchWithToken } from "@/lib/fetcher";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get("token")?.value;
  if (!token) {
    redirect("/admin/login");
  }

  const res = await fetchWithToken("/auth/admin/me");
  if (!res.ok) {
    redirect("/admin/login");
  }
  return (
    <div className="min-h-screen bg-background text-white selection:bg-blue-500/30">
      <AdminNavbar />
      <div className="flex">
        <AdminSidebar />
        <main className="admin-kit min-w-0 flex-1 space-y-8 overflow-x-hidden px-4 pt-4 pb-10 sm:px-6 sm:pt-6">
          {children}
        </main>
      </div>
    </div>
  );
}
