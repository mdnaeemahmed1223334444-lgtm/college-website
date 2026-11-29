import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "Student Attendance | Administration",
  description:
    "Daily and historical student RFID gate attendance records, filtered by batch, study group, and status.",
};

export default async function StudentAttendancePage() {
  const [initialRecords, initialStats, initialDevices] = await Promise.all([
    getAttendanceRecords({ date: "today" }),
    getAttendanceStats("today"),
    getGateDevices(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Student Attendance
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Daily RFID gate check-in records for all students — filter by date,
          batch, study group, or status.
        </p>
      </div>

      <AttendanceDashboard
        initialRecords={initialRecords}
        initialStats={initialStats}
        initialDevices={initialDevices}
      />
    </div>
  );
}
