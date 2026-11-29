import { getDailyStaffAttendance } from "@/features/staff/queries";
import StaffAttendanceManager from "@/components/admin/staff/StaffAttendanceManager";

export const metadata = {
  title: "Staff Attendance | Administration",
  description: "Daily faculty and staff biometric check-in and departure records.",
};

export default async function StaffAttendancePage() {
  const today = new Date().toISOString().split("T")[0];
  const attendance = await getDailyStaffAttendance(today);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Staff Attendance
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Daily faculty and employee biometric check-in times, late arrivals,
          approved leaves, and absences.
        </p>
      </div>

      <StaffAttendanceManager attendanceList={attendance} currentDate={today} />
    </div>
  );
}
