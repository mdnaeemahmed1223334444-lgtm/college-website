import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Database Backup & Restore - Backup view
export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/security/backup"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Database Backup
        </Link>
        <Link
          href="/admin/security/restore"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Database Restore
        </Link>
      </div>
      <PlaceholderPage href="/admin/security/backup" title="Database Backup & Restore" />
    </div>
  );
}
