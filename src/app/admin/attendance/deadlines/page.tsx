import Link from "next/link";
import PlaceholderPage from "@/components/shared/PlaceholderPage";

// Attendance Deadlines (Integrated with Attendance Rules & Time Settings)
export default function Page() {
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/attendance/rules"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Attendance Rules &amp; Time Settings
        </Link>
        <Link
          href="/admin/attendance/deadlines"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Attendance Deadlines
        </Link>
      </div>
      <PlaceholderPage href="/admin/attendance/deadlines" title="Attendance Deadlines" />
    </div>
  );
}
