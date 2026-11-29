import AttendanceCorrectionManager from "@/components/admin/attendance/AttendanceCorrectionManager";

export const metadata = {
  title: "Attendance Correction Requests | Administration",
};

export default function AttendanceCorrectionsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Attendance Correction Requests
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Review correction requests submitted by class teachers. Approve or
          reject each request with an optional admin remark.
        </p>
      </div>

      <AttendanceCorrectionManager />
    </div>
  );
}
