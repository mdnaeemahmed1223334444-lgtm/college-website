import { getAttendanceRecords, getAttendanceStats } from "@/features/attendance/queries";
import AttendanceReportViewer from "@/components/admin/attendance/AttendanceReportViewer";

export const metadata = {
  title: "Attendance Reports | Administration",
  description: "Generate and export student attendance summary reports with low-attendance alerts.",
};

export default async function AttendanceReportsPage() {
  const [records, stats] = await Promise.all([
    getAttendanceRecords(),
    getAttendanceStats(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Attendance Reports
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Generate attendance summary reports, identify low-attendance students
          (&lt;75%), and export to CSV.
        </p>
      </div>

      <AttendanceReportViewer records={records} stats={stats} />
    </div>
  );
}
