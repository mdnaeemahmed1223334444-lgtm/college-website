import Link from "next/link";
import { getBatches, getStudents } from "@/features/students/queries";
import { getBrandingSettings } from "@/features/website/queries";
import AdminIdCardsManager from "@/components/admin/students/AdminIdCardsManager";

export const dynamic = "force-dynamic";

export default async function AdminStudentIdGenerationPage() {
  const [students, batches, branding] = await Promise.all([
    getStudents(),
    getBatches(),
    getBrandingSettings(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href="/admin/students" className="hover:underline">
          Student Management
        </Link>
        <span>&rsaquo;</span>
        <span className="font-medium text-gray-900">Student ID Generation</span>
      </div>

      <AdminIdCardsManager
        students={students}
        batches={batches}
        branding={{
          collegeName: branding.collegeName || "Hedayet Rashida Memorial Degree College",
          shortName: branding.shortName || "HRMDC",
          logoUrl: branding.logoUrl,
          eiin: branding.eiin || "108386",
          collegeCode: branding.collegeCode || "DB-1043, NU-6633",
        }}
      />
    </div>
  );
}
