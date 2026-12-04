import { redirect } from "next/navigation";

/** Avatars now live on Ads Studio's Catalog page. */
export default function AvatarsAppearancePage() {
  redirect("/admin/catalog/studio/ads?tab=avatars");
}
