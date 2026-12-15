import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { getStudents } from "@/features/students/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "Pending Attendance Submissions | Administration",
};

export default async function PendingAttendancePage() {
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
          Pending Attendance Submissions
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Today&apos;s gate scan records pending review. Use the dashboard below
          to verify, edit, add, or delete entries before locking.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 flex items-center gap-2">
        ⏳ Showing today&apos;s attendance — {initialStats.absentCount} student{initialStats.absentCount !== 1 ? "s" : ""} not yet recorded.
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
