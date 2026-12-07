import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getStudentAttendanceSummary } from "@/features/attendance/queries";
import StudentAttendanceClient from "@/components/student/StudentAttendanceClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Attendance | Student Portal",
  description: "View your campus gate attendance history and monthly statistics.",
};

export default async function StudentAttendancePage() {
  const student = await getAuthenticatedStudent();
  if (!student) redirect("/student/login");

  const attendance = await getStudentAttendanceSummary(student.id);

  return (
    <StudentAttendanceClient
      rfidCardId={student.rfid_card_id}
      attendance={
        attendance
          ? {
              presentDays: attendance.present_days,
              lateDays: attendance.late_days,
              absentDays: attendance.absent_days,
              totalDays: attendance.total_class_days,
              percentage: attendance.percentage,
              records: attendance.records.map((r) => ({
                id: r.id,
                dateLabel: r.formatted_date || r.date,
                dayOfWeek: r.day_of_week || "",
                inTime: r.formatted_time || r.in_time || "—",
                outTime: r.formatted_out_time || r.out_time || "—",
                status: r.status,
                deviceId: r.device_id || "GATE-01",
              })),
            }
          : null
      }
    />
  );
}
