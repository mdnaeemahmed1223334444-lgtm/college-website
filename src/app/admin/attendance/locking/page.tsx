import AttendanceLockingManager from "@/components/admin/attendance/AttendanceLockingManager";

export const metadata = {
  title: "Attendance Locking | Administration",
  description: "Lock attendance periods to prevent further changes after end-of-month review.",
};

export default function AttendanceLockingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Attendance Locking
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Lock monthly attendance periods to freeze all records before result
          processing. Prevents corrections, overrides, or new gate entries.
        </p>
      </div>

      <AttendanceLockingManager />
    </div>
  );
}
