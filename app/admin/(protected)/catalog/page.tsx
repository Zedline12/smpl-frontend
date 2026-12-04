import { Suspense } from "react";
import { CatalogManager } from "@/features/admin/catalog/CatalogManager";

/** Catalog: models, Smpl generators, Smpl compute and studios, as cards. */
export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogManager />
    </Suspense>
  );
}
