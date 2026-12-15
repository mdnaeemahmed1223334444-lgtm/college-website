import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import AttendanceDashboard from "@/features/attendance/AttendanceDashboard";

export const metadata = {
  title: "Class Attendance | Teacher Portal",
  description: "View daily student attendance records and live gate scan logs.",
};

export default async function TeacherAttendancePage() {
  const [initialRecords, initialStats, initialDevices] = await Promise.all([
    getAttendanceRecords(),
    getAttendanceStats(),
    getGateDevices(),
  ]);

  const safeRecords = initialRecords.map((r) => ({ ...r, rfid_card_id: "" }));

  return (
    <AttendanceDashboard
      initialRecords={safeRecords}
      initialStats={initialStats}
      initialDevices={initialDevices}
      canManage={false}
    />
  );
}
