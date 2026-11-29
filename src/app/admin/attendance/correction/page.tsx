import AttendanceCorrectionManager from "@/components/admin/attendance/AttendanceCorrectionManager";

export const metadata = {
  title: "Attendance Correction | Administration",
  description: "Review and approve student attendance correction requests.",
};

export default function AttendanceCorrectionPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Attendance Correction
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Manually adjust or approve student attendance records submitted by
          class teachers or via admin override.
        </p>
      </div>

      <AttendanceCorrectionManager />
    </div>
  );
}
