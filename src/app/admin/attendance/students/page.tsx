import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { getStudents } from "@/features/students/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "Student Attendance | Administration",
  description:
    "Daily and historical student attendance records, filtered by batch, study group, and status.",
};

export default async function StudentAttendancePage() {
  const [initialRecords, initialStats, initialDevices, attSettings, students] = await Promise.all([
    getAttendanceRecords({ date: "today" }),
    getAttendanceStats("today"),
    getGateDevices(),
    getAttendanceTimeSettings(),
    getStudents(),
  ]);

  const safeRecords = initialRecords.map((r) => ({ ...r, rfid_card_id: "" }));
  const studentOptions = students.map((s) => ({
    id: s.id,
    full_name: s.full_name,
    student_code: s.student_code,
    roll: s.roll,
    batch_name: s.batch_name,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Student Attendance
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Daily gate check-in records for all students — add, edit, delete, or enable Attendance Test Mode.
        </p>
      </div>

      <AttendanceDashboard
        initialRecords={safeRecords}
        initialStats={initialStats}
        initialDevices={initialDevices}
        canManage={true}
        initialTestMode={Boolean(attSettings.test_mode)}
        students={studentOptions}
      />
    </div>
  );
}
