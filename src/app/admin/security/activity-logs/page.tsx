import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Activity Logs & Admin History - Activity Logs view
export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/security/activity-logs"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Activity Logs
        </Link>
        <Link
          href="/admin/security/admin-history"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Admin Action History
        </Link>
      </div>
      <PlaceholderPage href="/admin/security/activity-logs" title="Activity Logs & Admin History" />
    </div>
  );
}
