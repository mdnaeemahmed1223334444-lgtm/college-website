import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { studentLogoutAction } from "@/features/students/auth-actions";
import { getBrandingSettings } from "@/features/website/queries";
import { studentNav } from "@/config/navigation/student";
import StudentPortalShell from "@/components/student/StudentPortalShell";

export const dynamic = "force-dynamic";

// Protected Student Portal layout — separated via the (portal) route group so /student/login
// never shares this layout or relies on middleware x-pathname headers.
export default async function StudentPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [student, branding] = await Promise.all([
    getAuthenticatedStudent(),
    getBrandingSettings(),
  ]);

  if (!student) {
    redirect("/student/login");
  }

  return (
    <StudentPortalShell
      nav={studentNav}
      student={{
        fullName: student.full_name,
        studentCode: student.student_code,
        batchName: student.batch_name,
        roll: student.roll ?? undefined,
        studyGroup: student.study_group,
        photoUrl: student.photo_url,
      }}
      collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      shortName={branding.shortName || "HRMDC"}
      logoUrl={branding.logoUrl}
      logoutAction={studentLogoutAction}
    >
      {children}
    </StudentPortalShell>
  );
}
