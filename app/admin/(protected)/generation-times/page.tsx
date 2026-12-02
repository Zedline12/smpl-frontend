import { GenerationTimesManager } from "@/features/admin/generation-times/GenerationTimesManager";
import { cn } from "@/lib/utils";
import { type as adminType } from "@/features/admin/components/type";

export default function GenerationTimesPage() {
  return (
    <div className="p-6">
      <h1 className={cn("mb-2", adminType.pageTitle)}>Generation times</h1>
      <p className="mb-8 max-w-2xl text-sm text-white/50">
        How long each model takes, for the progress bars users see. Set a base per model and settings; it adjusts
        automatically as real jobs finish.
      </p>
      <GenerationTimesManager />
    </div>
  );
}
