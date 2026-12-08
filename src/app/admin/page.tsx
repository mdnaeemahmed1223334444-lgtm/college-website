import { getStudentStats, getBatches } from "@/features/students/queries";
import { getStaffStats } from "@/features/staff/queries";
import {
  getAttendanceStats,
  getAttendanceRecords,
  getGateDevices,
} from "@/features/attendance/queries";
import { getContentDashboardStats, getNotices } from "@/features/content/queries";
import { getBrandingSettings } from "@/features/website/queries";
import { adminNav } from "@/config/navigation/admin";
import { formatDhakaDate, formatDhakaDayOfWeek, getDhakaDate } from "@/lib/utils/datetime";
import AdminDashboardClient from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Dashboard | HRMDC Administration",
};

export default async function AdminDashboardPage() {
  const todayIso = getDhakaDate();
  const todayLabel = formatDhakaDate(todayIso);
  const todayDay = formatDhakaDayOfWeek(todayIso);

  const [
    branding,
    studentStats,
    batches,
    staffStats,
    attendanceStats,
    recentScans,
    gateDevices,
    contentStats,
    recentNotices,
  ] = await Promise.all([
    getBrandingSettings(),
    getStudentStats(),
    getBatches(),
    getStaffStats(),
    getAttendanceStats(todayIso),
    getAttendanceRecords({ date: "today", limit: 5 }),
    getGateDevices(),
    getContentDashboardStats(),
    getNotices({ status: "published", limit: 4 }),
  ]);

  return (
    <AdminDashboardClient
      collegeName={branding.collegeName || "Hedayet Rashida Memorial Degree College"}
      shortName={branding.shortName || "HRMDC"}
      eiin={branding.eiin || "108386"}
      collegeCode={branding.collegeCode || "DB-1043, NU-6633"}
      todayLabel={todayLabel}
      todayDay={todayDay}
      studentStats={studentStats}
      batches={batches.map((b) => ({
        id: b.id,
        name: b.name,
        status: b.status,
        currentYear: b.current_year,
        examYear: b.exam_year,
      }))}
      staffStats={{
        totalStaff: staffStats.totalStaff,
        totalTeachers: staffStats.totalTeachers,
        totalSupportStaff: staffStats.totalSupportStaff,
        activeCount: staffStats.activeCount,
        onLeaveCount: staffStats.onLeaveCount,
        departmentCount: staffStats.departmentCount,
      }}
      attendanceStats={{
        dateLabel: attendanceStats.formatted_date || todayLabel,
        totalStudents: attendanceStats.totalStudents,
        presentCount: attendanceStats.presentCount,
        lateCount: attendanceStats.lateCount,
        absentCount: attendanceStats.absentCount,
        leaveCount: attendanceStats.leaveCount,
        attendanceRate: attendanceStats.attendanceRate,
      }}
      recentScans={recentScans.map((r) => ({
        id: r.id,
        studentName: r.student_name,
        studentCode: r.student_code,
        batchName: r.batch_name || "General",
        inTime: r.formatted_time || r.in_time || "—",
        status: r.status,
      }))}
      gateDevices={gateDevices.map((d) => ({
        id: d.id,
        name: d.name,
        location: d.location,
        status: d.status,
      }))}
      contentStats={{
        totalNotices: contentStats.totalNotices,
        urgentNotices: contentStats.urgentNotices,
        totalNews: contentStats.totalNews,
        totalEvents: contentStats.totalEvents,
        totalDocuments: contentStats.totalDocuments,
        totalHolidays: contentStats.totalHolidays,
      }}
      recentNotices={recentNotices.map((n) => ({
        id: n.id,
        title: n.title,
        category: n.category || "General",
        publishedAt: n.published_at,
        isUrgent: Boolean(n.is_urgent),
      }))}
      modules={adminNav}
    />
  );
}
