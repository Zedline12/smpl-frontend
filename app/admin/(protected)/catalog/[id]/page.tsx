import { Suspense } from "react";
import { OfferingPage } from "@/features/admin/catalog/OfferingPage";

/** Catalog → one model, Smpl generator or Smpl compute tool. */
export default async function CatalogOfferingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <OfferingPage id={decodeURIComponent(id)} />
    </Suspense>
  );
}
