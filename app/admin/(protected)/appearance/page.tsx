import { redirect } from "next/navigation";

/** Moved into the Catalog. */
export default function AppearancePage() {
  redirect("/admin/catalog");
}
