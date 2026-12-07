import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { studentLogoutAction } from "@/features/students/auth-actions";
import { getBrandingSettings } from "@/features/website/queries";
import { studentNav } from "@/config/navigation/student";
import StudentPortalShell from "@/components/student/StudentPortalShell";

// Student portal is protected via custom cookie session (HMAC-signed, 30 days).
export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") || "";

  // If rendering the student login page, do NOT enforce auth or wrap with StudentPortalShell
  if (pathname.includes("/student/login")) {
    return <>{children}</>;
  }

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
        roll: student.roll,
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
