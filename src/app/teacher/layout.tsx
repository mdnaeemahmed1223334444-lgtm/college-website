import TeacherPortalShell from "@/components/teacher/TeacherPortalShell";
import { requireRole } from "@/lib/auth/current-user";
import { teacherNav } from "@/config/navigation/teacher";
import { getBrandingSettings } from "@/features/website/queries";

export const dynamic = "force-dynamic";

// Only the "teacher" role may enter. (middleware.ts is the first check, this is the second.)
export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const [user, branding] = await Promise.all([
    requireRole(["teacher"]),
    getBrandingSettings(),
  ]);

  return (
    <TeacherPortalShell
      nav={teacherNav}
      userName={user.fullName}
      collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      shortName={branding.shortName || "HRMDC"}
      logoUrl={branding.logoUrl}
    >
      {children}
    </TeacherPortalShell>
  );
}
