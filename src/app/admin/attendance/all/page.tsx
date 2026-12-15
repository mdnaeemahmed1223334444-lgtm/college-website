import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { getStudents } from "@/features/students/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "View All Attendance | Administration",
  description: "Complete campus gate attendance log — all dates, all students.",
};

export default async function ViewAllAttendancePage() {
  const [initialRecords, initialStats, initialDevices, attSettings, students] = await Promise.all([
    getAttendanceRecords(),
    getAttendanceStats(),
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
          View All Attendance
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Complete campus gate scan history — add, edit, or delete attendance records and toggle test mode.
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
