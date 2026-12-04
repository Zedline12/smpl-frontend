import { Suspense } from "react";
import { StudioPage } from "@/features/admin/catalog/StudioPage";

/** Catalog → one studio (Ads Studio's avatars live here). */
export default async function CatalogStudioPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <StudioPage id={decodeURIComponent(id)} />
    </Suspense>
  );
}
