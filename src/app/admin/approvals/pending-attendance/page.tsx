import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "Pending Attendance Submissions | Administration",
};

export default async function PendingAttendancePage() {
  const [initialRecords, initialStats, initialDevices] = await Promise.all([
    getAttendanceRecords({ date: "today" }),
    getAttendanceStats("today"),
    getGateDevices(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Pending Attendance Submissions
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Today&apos;s gate scan records pending review. Use the dashboard below
          to verify, filter, and manually mark any missing entries before locking.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 flex items-center gap-2">
        ⏳ Showing today&apos;s attendance — {initialStats.absentCount} student{initialStats.absentCount !== 1 ? "s" : ""} not yet recorded.
      </div>

      <AttendanceDashboard
        initialRecords={initialRecords}
        initialStats={initialStats}
        initialDevices={initialDevices}
      />
    </div>
  );
}
