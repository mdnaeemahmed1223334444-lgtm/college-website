import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Feature Configuration (Consolidated into Website Management -> Feature Switches)
export default function Page() {
  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
        <div className="text-blue-900">
          <strong className="font-bold">Feature Switches:</strong> Feature toggles for student portals, online admission, and results are located under <strong>Website Management &rarr; Feature Switches</strong>.
        </div>
        <Link
          href="/admin/website/features"
          className="rounded bg-blue-700 px-3 py-1 font-semibold text-white hover:bg-blue-800 transition shrink-0"
        >
          Open Feature Switches &rarr;
        </Link>
      </div>
      <PlaceholderPage href="/admin/settings/features" />
    </div>
  );
}
