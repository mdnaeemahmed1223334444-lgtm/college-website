import { requireRole } from "@/lib/auth/current-user";
import { getStudentStats } from "@/features/students/queries";
import { getAttendanceStats } from "@/features/attendance/queries";
import { getNotices } from "@/features/content/queries";
import { getBrandingSettings } from "@/features/website/queries";
import { formatDhakaDate, formatDhakaDayOfWeek, getDhakaDate } from "@/lib/utils/datetime";
import TeacherDashboardClient from "@/components/teacher/TeacherDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Teacher Dashboard | HRMDC Faculty Portal",
};

export default async function TeacherDashboardPage() {
  const todayIso = getDhakaDate();
  const todayLabel = formatDhakaDate(todayIso);
  const todayDay = formatDhakaDayOfWeek(todayIso);

  const [user, branding, studentStats, attendanceStats, notices] = await Promise.all([
    requireRole(["teacher"]),
    getBrandingSettings(),
    getStudentStats(),
    getAttendanceStats(todayIso),
    getNotices({ status: "published", limit: 4 }),
  ]);

  return (
    <TeacherDashboardClient
      teacherName={user.fullName || "Faculty Member"}
      collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      todayDay={todayDay}
      todayLabel={todayLabel}
      totalStudents={studentStats.totalStudents}
      activeStudents={studentStats.activeStudents}
      attendanceRate={attendanceStats.attendanceRate}
      presentToday={attendanceStats.presentCount}
      lateToday={attendanceStats.lateCount}
      noticeCount={notices.length}
      recentNotices={notices.map((n) => ({
        id: n.id,
        title: n.title,
        category: n.category || "General",
        publishedAt: n.published_at,
        isUrgent: Boolean(n.is_urgent),
      }))}
    />
  );
}
