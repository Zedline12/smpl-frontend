import { Suspense } from "react";
import UsersPageClient from "@/features/admin/users/components/UsersPageClient";
import { type as adminType } from "@/features/admin/components/type";

/** `?search=` (the navbar search) starts a search; a new one starts the list over. */
export default async function Users({ searchParams }: { searchParams: Promise<{ search?: string }> }) {
  const search = (await searchParams).search ?? "";
  return (
    <div className="space-y-6">
      <div>
        <h2 className={adminType.pageTitle}>Users</h2>
        <p className="text-muted-foreground">
          Browse users by subscription status, including former payers (Lapsed).
        </p>
      </div>
      {/* UsersPageClient reads ?billing= from the URL. */}
      <Suspense>
        <UsersPageClient key={search} />
      </Suspense>
    </div>
  );
}
