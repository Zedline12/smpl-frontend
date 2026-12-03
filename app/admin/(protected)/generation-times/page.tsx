import { GenerationTimesManager } from "@/features/admin/generation-times/GenerationTimesManager";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default function GenerationTimesPage() {
  return (
    <AdminPage>
      <PageHeader
        title="Generation times"
        subtitle="How long each model takes, for the progress bars users see. Set a base per model and settings; it adjusts automatically as real jobs finish."
      />
      <GenerationTimesManager />
    </AdminPage>
  );
}
