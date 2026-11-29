"use client";

import { useState, useMemo } from "react";
import type { StudentAttendanceRecord, AttendanceStats } from "@/features/attendance/types";

interface Props {
  records: StudentAttendanceRecord[];
  stats: AttendanceStats;
}

export default function AttendanceReportViewer({ records, stats }: Props) {
  const [threshold, setThreshold] = useState(75);
  const [search, setSearch] = useState("");

  // Aggregate per-student summary from raw records
  const studentMap = useMemo(() => {
    const map = new Map<
      string,
      {
        student_code: string;
        student_name: string;
        batch_name: string;
        present: number;
        late: number;
        absent: number;
        leave: number;
        total: number;
      }
    >();

    for (const r of records) {
      if (!map.has(r.student_id)) {
        map.set(r.student_id, {
          student_code: r.student_code,
          student_name: r.student_name,
          batch_name: r.batch_name || "General",
          present: 0,
          late: 0,
          absent: 0,
          leave: 0,
          total: 0,
        });
      }
      const s = map.get(r.student_id)!;
      s.total++;
      if (r.status === "present") s.present++;
      else if (r.status === "late") s.late++;
      else if (r.status === "absent") s.absent++;
      else if (r.status === "leave") s.leave++;
    }

    return Array.from(map.values());
  }, [records]);

  const withPercentage = studentMap.map((s) => ({
    ...s,
    percentage:
      s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 100,
  }));

  const filtered = withPercentage.filter((s) => {
    if (
      search &&
      !s.student_name.toLowerCase().includes(search.toLowerCase()) &&
      !s.student_code.toLowerCase().includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const lowAttendance = filtered.filter((s) => s.percentage < threshold);
  const sortedAll = [...filtered].sort((a, b) => a.percentage - b.percentage);

  function exportCsv(data: typeof sortedAll) {
    if (data.length === 0) return;
    const headers = ["Student ID", "Name", "Class/Batch", "Present", "Late", "Absent", "Leave", "Total Days", "Attendance %"];
    const rows = data.map((s) => [
      s.student_code,
      `"${s.student_name}"`,
      `"${s.batch_name}"`,
      s.present,
      s.late,
      s.absent,
      s.leave,
      s.total,
      `${s.percentage}%`,
    ]);
    const csv =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute(
      "download",
      `attendance_report_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* Overview KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-blue-700 tracking-wider">Total Students</div>
          <div className="text-2xl font-extrabold text-blue-900 mt-1">{stats.totalStudents}</div>
          <div className="text-xs text-blue-600 mt-0.5">Active enrolled</div>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-emerald-700 tracking-wider">Today Present</div>
          <div className="text-2xl font-extrabold text-emerald-900 mt-1">{stats.presentCount}</div>
          <div className="text-xs text-emerald-600 mt-0.5">On-time arrivals</div>
        </div>
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-amber-700 tracking-wider">Today Late</div>
          <div className="text-2xl font-extrabold text-amber-900 mt-1">{stats.lateCount}</div>
          <div className="text-xs text-amber-600 mt-0.5">After cutoff time</div>
        </div>
        <div className="rounded-xl border border-purple-100 bg-purple-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-purple-700 tracking-wider">Attendance Rate</div>
          <div className="text-2xl font-extrabold text-purple-900 mt-1">{stats.attendanceRate}%</div>
          <div className="text-xs text-purple-600 mt-0.5">Today's gate turnout</div>
        </div>
      </div>

      {/* Low Attendance Alert */}
      {lowAttendance.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="font-bold text-rose-800 text-sm flex items-center gap-2">
              ⚠️ Low Attendance Alert — {lowAttendance.length} student{lowAttendance.length > 1 ? "s" : ""} below {threshold}%
            </h3>
            <button
              onClick={() => exportCsv(lowAttendance)}
              className="text-xs font-bold text-rose-700 border border-rose-300 bg-white rounded-lg px-3 py-1 hover:bg-rose-50 transition"
            >
              📥 Export Low Attendance CSV
            </button>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="font-bold text-rose-700 border-b border-rose-200">
                <tr>
                  <th className="py-2 pr-4">Student</th>
                  <th className="py-2 pr-4">ID</th>
                  <th className="py-2 pr-4">Batch</th>
                  <th className="py-2 pr-4">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-100">
                {lowAttendance.slice(0, 10).map((s) => (
                  <tr key={s.student_code}>
                    <td className="py-2 pr-4 font-semibold text-gray-900">{s.student_name}</td>
                    <td className="py-2 pr-4 font-mono text-indigo-700">{s.student_code}</td>
                    <td className="py-2 pr-4 text-gray-600">{s.batch_name}</td>
                    <td className="py-2 pr-4">
                      <span className="font-bold text-rose-700">{s.percentage}%</span>
                    </td>
                  </tr>
                ))}
                {lowAttendance.length > 10 && (
                  <tr>
                    <td colSpan={4} className="py-2 text-rose-500 font-semibold">
                      …and {lowAttendance.length - 10} more. Export CSV to see all.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Report Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-gray-900">Student Attendance Summary</h3>
            <p className="text-xs text-gray-500 mt-0.5">Based on all RFID gate records in the system</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              placeholder="Search student or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none w-44"
            />
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-500 font-medium">Low &lt;</span>
              <input
                type="number"
                min={0}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-14 rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-center focus:border-indigo-500 focus:outline-none"
              />
              <span className="text-xs text-gray-500 font-medium">%</span>
            </div>
            <button
              onClick={() => exportCsv(sortedAll)}
              disabled={sortedAll.length === 0}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-xs disabled:opacity-50 transition"
            >
              📥 Export Full CSV
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          {sortedAll.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-400">
              <div className="text-3xl mb-2">📋</div>
              <p className="font-semibold text-gray-600">No attendance data found</p>
              <p className="text-xs mt-1">Records appear here once students start scanning at the gate.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Student ID</th>
                  <th className="px-4 py-3">Batch</th>
                  <th className="px-4 py-3 text-center">Present</th>
                  <th className="px-4 py-3 text-center">Late</th>
                  <th className="px-4 py-3 text-center">Absent</th>
                  <th className="px-4 py-3 text-center">Leave</th>
                  <th className="px-4 py-3 text-center">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-700">
                {sortedAll.map((s) => (
                  <tr
                    key={s.student_code}
                    className={`hover:bg-indigo-50/20 transition-colors ${
                      s.percentage < threshold ? "bg-rose-50/30" : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-semibold text-gray-900">{s.student_name}</td>
                    <td className="px-4 py-3 font-mono text-indigo-700">{s.student_code}</td>
                    <td className="px-4 py-3 text-gray-600">{s.batch_name}</td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-700">{s.present}</td>
                    <td className="px-4 py-3 text-center font-bold text-amber-700">{s.late}</td>
                    <td className="px-4 py-3 text-center font-bold text-rose-700">{s.absent}</td>
                    <td className="px-4 py-3 text-center font-bold text-blue-700">{s.leave}</td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          s.percentage >= 90
                            ? "bg-emerald-100 text-emerald-800"
                            : s.percentage >= threshold
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {s.percentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
