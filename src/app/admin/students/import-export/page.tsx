import Link from "next/link";
import { getBatches, getStudents } from "@/features/students/queries";
import BulkImportExportManager from "@/components/admin/students/BulkImportExportManager";

export const dynamic = "force-dynamic";

export default async function StudentImportExportPage() {
  const [batches, students] = await Promise.all([getBatches(), getStudents()]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/admin/students" className="hover:underline">
          Student Management
        </Link>
        <span>&rsaquo;</span>
        <span className="font-medium text-gray-900">Bulk Import / Export</span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Bulk Student Import &amp; PDF Export
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Upload Excel, MS Word, or JSON files to create multiple student profiles at once, or download every student&apos;s full profile in PDF.
          </p>
        </div>

        <Link
          href="/admin/students/list"
          className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-xs self-start"
        >
          ← Student Directory
        </Link>
      </div>

      <BulkImportExportManager batches={batches} existingStudents={students} />
    </div>
  );
}
