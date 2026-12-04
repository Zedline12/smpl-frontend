import { redirect } from "next/navigation";

/** How It Works now lives on each model's Catalog page. */
export default function HowItWorksPage() {
  redirect("/admin/catalog");
}
