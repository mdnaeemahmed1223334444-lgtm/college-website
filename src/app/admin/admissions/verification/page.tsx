import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Application Review & Verification - Verification view
export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/admissions/review"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Application Review
        </Link>
        <Link
          href="/admin/admissions/verification"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Applicant Verification
        </Link>
      </div>
      <PlaceholderPage href="/admin/admissions/verification" title="Applicant Verification" />
    </div>
  );
}
