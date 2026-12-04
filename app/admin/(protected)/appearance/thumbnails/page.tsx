import { redirect } from "next/navigation";

/** Thumbnails now live on each model's Catalog page. */
export default function ModelThumbnailsPage() {
  redirect("/admin/catalog");
}
