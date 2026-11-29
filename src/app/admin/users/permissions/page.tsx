import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Manage Roles & Permissions - Permissions view
export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/users/roles"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Manage Roles
        </Link>
        <Link
          href="/admin/users/permissions"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Assign Permissions
        </Link>
      </div>
      <PlaceholderPage href="/admin/users/permissions" title="Assign Permissions" />
    </div>
  );
}
