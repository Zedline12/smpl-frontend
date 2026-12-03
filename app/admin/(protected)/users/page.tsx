import { Suspense } from "react";
import UsersPageClient from "@/features/admin/users/components/UsersPageClient";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

/** `?search=` (the navbar search) starts a search; a new one starts the list over. */
export default async function Users({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const search = (await searchParams).search ?? "";
  return (
    <AdminPage>
      <PageHeader title="Users" subtitle="Browse users by subscription status, including former payers (Lapsed)." />
      {/* UsersPageClient reads ?billing= from the URL. */}
      <Suspense>
        <UsersPageClient key={search} />
      </Suspense>
    </AdminPage>
  );
}
