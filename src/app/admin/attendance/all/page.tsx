import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "View All Attendance | Administration",
  description: "Complete RFID gate attendance log — all dates, all students.",
};

export default async function ViewAllAttendancePage() {
  const [initialRecords, initialStats, initialDevices] = await Promise.all([
    getAttendanceRecords(),
    getAttendanceStats(),
    getGateDevices(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          View All Attendance
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Complete RFID gate scan history — real-time check-in timestamps,
          departure records, and manual overrides across all dates.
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
