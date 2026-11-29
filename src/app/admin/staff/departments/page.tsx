import Link from "next/link";
import { getTeacherProfiles } from "@/features/staff/queries";
import DepartmentAssignmentManager from "@/components/admin/staff/DepartmentAssignmentManager";

export const metadata = {
  title: "Department & Subject Assignment | Administration",
};

export default async function Page() {
  const teachers = await getTeacherProfiles();
  return (
    <div className="space-y-4">
      <div className="flex border-b border-gray-200">
        <Link
          href="/admin/staff/departments"
          className="border-b-2 border-blue-600 px-4 py-2 text-xs font-bold text-blue-700"
        >
          Department Assignment &amp; HOD
        </Link>
        <Link
          href="/admin/staff/subjects"
          className="border-b-2 border-transparent px-4 py-2 text-xs font-medium text-gray-500 hover:text-gray-700 hover:border-gray-300 transition"
        >
          Subject Assignment Matrix
        </Link>
      </div>
      <DepartmentAssignmentManager teachers={teachers} />
    </div>
  );
}
