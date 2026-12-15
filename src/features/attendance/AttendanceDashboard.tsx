"use client";

import React, { useMemo, useState } from "react";
import type {
  StudentAttendanceRecord,
  AttendanceStats,
  GateDeviceRecord,
  AttendanceStatus,
} from "./types";
import { toggleAttendanceTestModeAction } from "@/features/academic/attendance-settings-actions";

export interface AttendanceStudentOption {
  id: string;
  full_name: string;
  student_code: string;
  roll?: number | null;
  batch_name?: string | null;
}

interface Props {
  initialRecords: StudentAttendanceRecord[];
  initialStats: AttendanceStats;
  initialDevices: GateDeviceRecord[];
  canManage?: boolean;
  initialTestMode?: boolean;
  students?: AttendanceStudentOption[];
}

function toInputTime(raw?: string | null): string {
  if (!raw) return "";
  const m = raw.match(/(\d{2}:\d{2})/);
  return m ? m[1] : "";
}

export default function AttendanceDashboard({
  initialRecords,
  initialStats,
  initialDevices,
  canManage = false,
  initialTestMode = false,
  students = [],
}: Props) {
  const [records, setRecords] = useState<StudentAttendanceRecord[]>(initialRecords);
  const [stats, setStats] = useState<AttendanceStats>(initialStats);
  const [devices, setDevices] = useState<GateDeviceRecord[]>(initialDevices);
  const [testMode, setTestMode] = useState<boolean>(initialTestMode);
  const [togglingTestMode, setTogglingTestMode] = useState<boolean>(false);

  // Filter modes: "all" (all historical dates), "today", "yesterday", "custom"
  const [dateFilterMode, setDateFilterMode] = useState<"all" | "today" | "yesterday" | "custom">("all");
  const [customDate, setCustomDate] = useState<string>(initialStats.date);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // Toast feedback for CRUD & Test Mode actions
  const [actionBanner, setActionBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Manual / API Test Scan state
  const [testIdentifier, setTestIdentifier] = useState<string>(
    students[0]?.student_code || ""
  );
  const [testSubmitting, setTestSubmitting] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    status: string;
    message: string;
    student_name?: string;
    time?: string;
    date?: string;
    test_mode?: boolean;
  } | null>(null);

  // Add Attendance Modal State
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addStudentSearch, setAddStudentSearch] = useState("");
  const [addForm, setAddForm] = useState({
    student_id: students[0]?.id || "",
    date: initialStats.date,
    status: "present" as AttendanceStatus,
    in_time: "09:00",
    out_time: "",
    remarks: "Manual entry by Admin",
    send_email: false,
  });
  const [addSubmitting, setAddSubmitting] = useState(false);

  // Edit Attendance Modal State
  const [editingRecord, setEditingRecord] = useState<StudentAttendanceRecord | null>(null);
  const [editForm, setEditForm] = useState({
    date: "",
    status: "present" as AttendanceStatus,
    in_time: "",
    out_time: "",
    remarks: "",
  });
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filteredStudentOptions = useMemo(() => {
    const q = addStudentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        String(s.roll ?? "").includes(q) ||
        (s.batch_name || "").toLowerCase().includes(q)
    );
  }, [students, addStudentSearch]);

  // Refresh attendance data based on current active filters
  async function refreshData(mode = dateFilterMode, cDate = customDate) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (mode === "today") {
        params.set("date", "today");
      } else if (mode === "yesterday") {
        params.set("date", "yesterday");
      } else if (mode === "custom" && cDate) {
        params.set("date", cDate);
      } else {
        params.set("date", "all");
      }

      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (searchQuery.trim()) {
        params.set("search", searchQuery.trim());
      }

      const res = await fetch(`/api/attendance/records?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setRecords(json.records);
          setStats(json.stats);
          setDevices(json.devices);
          if (typeof json.testMode === "boolean") {
            setTestMode(json.testMode);
          }
        }
      }
    } catch (err) {
      console.error("Failed to refresh attendance:", err);
    } finally {
      setLoading(false);
    }
  }

  // Toggle Attendance Test Mode ON / OFF
  async function handleToggleTestMode() {
    if (!canManage || togglingTestMode) return;
    const nextValue = !testMode;
    setTogglingTestMode(true);
    setActionBanner(null);
    try {
      const res = await toggleAttendanceTestModeAction(nextValue);
      if (res.success) {
        setTestMode(nextValue);
        setActionBanner({
          type: "success",
          text: nextValue
            ? "Attendance Test Mode turned ON — you can now submit the same student's attendance multiple times in a row."
            : "Attendance Test Mode turned OFF — normal daily check-in/check-out rules are active.",
        });
      } else {
        setActionBanner({
          type: "error",
          text: res.error || "Failed to update Attendance Test Mode.",
        });
      }
    } catch (err: any) {
      setActionBanner({
        type: "error",
        text: err?.message || "Failed to update Attendance Test Mode.",
      });
    } finally {
      setTogglingTestMode(false);
    }
  }

  // Open Add Modal
  function openAddModal() {
    setAddStudentSearch("");
    setAddForm({
      student_id: students[0]?.id || "",
      date: stats.date || initialStats.date,
      status: "present",
      in_time: "09:00",
      out_time: "",
      remarks: "Manual entry by Admin",
      send_email: false,
    });
    setIsAddOpen(true);
  }

  // Submit Add Attendance
  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!addForm.student_id) {
      setActionBanner({ type: "error", text: "Please select a student first." });
      return;
    }
    setAddSubmitting(true);
    setActionBanner(null);
    try {
      const res = await fetch("/api/attendance/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(addForm),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setIsAddOpen(false);
        setActionBanner({ type: "success", text: json.message || "Attendance added." });
        await refreshData(dateFilterMode, customDate);
      } else {
        setActionBanner({ type: "error", text: json.error || "Failed to add attendance." });
      }
    } catch (err: any) {
      setActionBanner({ type: "error", text: err?.message || "Network error." });
    } finally {
      setAddSubmitting(false);
    }
  }

  // Open Edit Modal
  function openEditModal(rec: StudentAttendanceRecord) {
    setEditingRecord(rec);
    setEditForm({
      date: rec.date,
      status: rec.status,
      in_time: toInputTime(rec.in_time) || "09:00",
      out_time: toInputTime(rec.out_time),
      remarks: rec.remarks || "",
    });
  }

  // Submit Edit Attendance
  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecord) return;
    setEditSubmitting(true);
    setActionBanner(null);
    try {
      const res = await fetch("/api/attendance/records", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingRecord.id,
          date: editForm.date,
          status: editForm.status,
          in_time: editForm.in_time,
          out_time: editForm.out_time,
          remarks: editForm.remarks,
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setEditingRecord(null);
        setActionBanner({
          type: "success",
          text: `Updated attendance for ${editingRecord.student_name}.`,
        });
        await refreshData(dateFilterMode, customDate);
      } else {
        setActionBanner({ type: "error", text: json.error || "Failed to update attendance." });
      }
    } catch (err: any) {
      setActionBanner({ type: "error", text: err?.message || "Network error." });
    } finally {
      setEditSubmitting(false);
    }
  }

  // Delete Attendance Record
  async function handleDeleteRecord(rec: StudentAttendanceRecord) {
    if (
      !window.confirm(
        `Delete attendance record for ${rec.student_name} (${rec.student_code}) on ${rec.formatted_date || rec.date}?`
      )
    ) {
      return;
    }
    setDeletingId(rec.id);
    setActionBanner(null);
    try {
      const res = await fetch(`/api/attendance/records?id=${encodeURIComponent(rec.id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setActionBanner({
          type: "success",
          text: `Deleted attendance record for ${rec.student_name}.`,
        });
        await refreshData(dateFilterMode, customDate);
      } else {
        setActionBanner({ type: "error", text: json.error || "Failed to delete attendance." });
      }
    } catch (err: any) {
      setActionBanner({ type: "error", text: err?.message || "Network error." });
    } finally {
      setDeletingId(null);
    }
  }

  // Handle Preset Mode Change
  function handleModeChange(mode: "all" | "today" | "yesterday" | "custom") {
    setDateFilterMode(mode);
    refreshData(mode, customDate);
  }

  // Handle Custom Date Picker Change
  function handleCustomDateChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setCustomDate(val);
    setDateFilterMode("custom");
    refreshData("custom", val);
  }

  // Export filtered records to CSV (never includes private RFID codes)
  function handleExportCsv() {
    if (filteredRecords.length === 0) return;

    const headers = [
      "Date (DD-MM-YYYY)",
      "Day",
      "Student ID Code",
      "Student Name",
      "Class / Batch",
      "Check-In Time",
      "Check-Out Time",
      "Status",
      "Scanner",
      "Remarks",
    ];
    const rows = filteredRecords.map((r) => [
      `"${r.formatted_date || r.date}"`,
      `"${r.day_of_week || ""}"`,
      `"${r.student_code}"`,
      `"${r.student_name.replace(/"/g, '""')}"`,
      `"${(r.batch_name || "General").replace(/"/g, '""')}"`,
      `"${r.formatted_time || r.in_time}"`,
      `"${r.formatted_out_time || r.out_time || "—"}"`,
      `"${r.status.toUpperCase()}"`,
      `"${r.device_id || "GATE-01"}"`,
      `"${(r.remarks || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `college_attendance_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Submit scan via API directly from browser
  async function handleApiSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!testIdentifier.trim()) return;

    setTestSubmitting(true);
    setTestResult(null);

    try {
      const res = await fetch("/api/attendance/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          device_id: "GATE-01",
          token: "dmc_gate01_secret_key_2026",
          card_data: testIdentifier.trim(),
        }),
      });

      const json = await res.json();
      setTestResult({
        success: json.success,
        status: json.status || "UNKNOWN",
        message: json.message || "Processed",
        student_name: json.student_name,
        time: json.time,
        date: json.date,
        test_mode: json.test_mode,
      });

      if (json.success) {
        await refreshData(dateFilterMode, customDate);
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        status: "NETWORK_ERROR",
        message: err.message || "Failed to reach scan API",
      });
    } finally {
      setTestSubmitting(false);
    }
  }

  // Filter records based on UI search and status
  const filteredRecords = records.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = r.student_name.toLowerCase().includes(q);
      const matchCode = r.student_code.toLowerCase().includes(q);
      const matchBatch = (r.batch_name || "").toLowerCase().includes(q);
      const matchDate = (r.formatted_date || r.date).includes(q);
      if (!matchName && !matchCode && !matchBatch && !matchDate) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Feedback Banner */}
      {actionBanner && (
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xs ${
            actionBanner.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-900"
          }`}
        >
          <span>
            {actionBanner.type === "success" ? "✅ " : "❌ "}
            {actionBanner.text}
          </span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="text-xs font-bold hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* ── System Status, Test Mode Switch & Gate Devices Bar ── */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500"></span>
            </span>
            <div>
              <h2 className="text-base font-bold text-gray-900">
                Campus Gate Attendance System
              </h2>
              <p className="text-xs text-gray-500">
                Real-time sync • <code className="font-mono text-gray-700">Asia/Dhaka</code> •{" "}
                <span className="font-semibold text-blue-700">✉️ Email Alerts Active</span>{" "}
                <span className="text-gray-400">(WhatsApp paused)</span>
              </p>
            </div>
          </div>

          {/* Connected Hardware Scanner Status */}
          <div className="flex flex-wrap items-center gap-2">
            {devices.map((dev) => (
              <div
                key={dev.id}
                className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs"
              >
                <div
                  className={`h-2 w-2 rounded-full ${
                    dev.status === "online" ? "bg-emerald-500" : "bg-gray-400"
                  }`}
                />
                <span className="font-semibold text-gray-800">{dev.device_id}</span>
                <span className="text-gray-400">|</span>
                <span className="text-gray-500">{dev.location}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    dev.status === "online"
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {dev.status}
                </span>
              </div>
            ))}

            <button
              type="button"
              onClick={() => refreshData()}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-xs disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>{loading ? "Refreshing..." : "🔄 Refresh Data"}</span>
            </button>
          </div>
        </div>

        {/* Prominent Admin Attendance Test Mode Toggle */}
        {canManage && (
          <div
            className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
              testMode
                ? "border-amber-300 bg-amber-50/90"
                : "border-gray-200 bg-gray-50/80"
            }`}
          >
            <div className="flex items-start gap-2.5">
              <span className="text-lg leading-none mt-0.5">🧪</span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-gray-900">
                    Attendance Test Mode
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                      testMode
                        ? "bg-amber-500 text-white"
                        : "bg-gray-200 text-gray-700"
                    }`}
                  >
                    {testMode ? "ON — Unlimited Repeats" : "OFF — Normal Mode"}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mt-0.5">
                  {testMode
                    ? "Active: You can submit attendance for the same student multiple times in a row (bypasses 3-minute duplicate block & check-out lock)."
                    : "Turn ON when testing so you can scan and submit the same student's attendance multiple times."}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={testMode}
              onClick={handleToggleTestMode}
              disabled={togglingTestMode}
              className={`inline-flex items-center gap-2.5 self-start sm:self-center shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold shadow-xs transition cursor-pointer disabled:opacity-60 ${
                testMode
                  ? "bg-amber-600 text-white hover:bg-amber-700"
                  : "bg-gray-900 text-white hover:bg-gray-800"
              }`}
            >
              <span
                className={`relative inline-flex h-4 w-8 items-center rounded-full transition-colors ${
                  testMode ? "bg-amber-300" : "bg-gray-600"
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    testMode ? "translate-x-4" : "translate-x-1"
                  }`}
                />
              </span>
              <span>
                {togglingTestMode
                  ? "Updating..."
                  : testMode
                  ? "Turn OFF Test Mode"
                  : "Turn ON Test Mode"}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* ── Daily Summary Cards ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-blue-800">Total Enrolled</div>
          <div className="mt-2 text-2xl font-extrabold text-blue-900">{stats.totalStudents}</div>
          <div className="mt-1 text-[11px] text-blue-700">Active College Students</div>
        </div>

        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">Present (On-Time)</div>
          <div className="mt-2 text-2xl font-extrabold text-emerald-900">{stats.presentCount}</div>
          <div className="mt-1 text-[11px] text-emerald-700">Arrived before cutoff</div>
        </div>

        <div className="rounded-xl border border-amber-100 bg-amber-50/60 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-800">Late Arrivals</div>
          <div className="mt-2 text-2xl font-extrabold text-amber-900">{stats.lateCount}</div>
          <div className="mt-1 text-[11px] text-amber-700">Arrived after cutoff</div>
        </div>

        <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-800">Attendance Rate</div>
          <div className="mt-2 text-2xl font-extrabold text-purple-900">{stats.attendanceRate}%</div>
          <div className="mt-1 text-[11px] text-purple-700">Today&apos;s Gate Turnout</div>
        </div>
      </div>

      {/* ── Test Scan Console for Instant Verification (Admin only) ── */}
      {canManage && (
        <div className="rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50/70 to-blue-50/70 p-4 shadow-xs">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-base">⚡</span>
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                Live Gate Simulator / Quick Scan Test
              </h3>
              {testMode && (
                <span className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">
                  TEST MODE ON
                </span>
              )}
            </div>
            <p className="text-xs text-gray-600 mb-3">
              Simulate a gate tap by typing a Student ID Code (e.g.{" "}
              <code className="bg-white px-1 py-0.5 rounded font-mono text-indigo-800">
                STU-2026-1003
              </code>
              ). This also triggers the automated attendance email to the student.
            </p>

            <form onSubmit={handleApiSubmit} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={testIdentifier}
                onChange={(e) => setTestIdentifier(e.target.value)}
                placeholder="Enter Student ID Code..."
                className="flex-1 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-mono font-medium text-gray-900 shadow-xs focus:border-indigo-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={testSubmitting}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-700 shadow-xs disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>{testSubmitting ? "Processing..." : "⚡ Log Gate Tap"}</span>
              </button>
            </form>

            {/* Test Result Display */}
            {testResult && (
              <div
                className={`mt-3 rounded-lg p-3 text-xs border ${
                  testResult.success
                    ? testResult.status === "PRESENT"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : "bg-amber-50 border-amber-200 text-amber-900"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    <span>{testResult.success ? "✅" : "❌"}</span>
                    <span>STATUS: {testResult.status}</span>
                    {testResult.test_mode && (
                      <span className="rounded bg-amber-200 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-950">
                        TEST MODE
                      </span>
                    )}
                  </span>
                  <span className="font-mono">
                    {testResult.date && `${testResult.date}, `}
                    {testResult.time}
                  </span>
                </div>
                <div className="mt-1 text-xs">
                  {testResult.student_name && (
                    <p className="font-semibold">Student: {testResult.student_name}</p>
                  )}
                  <p>{testResult.message}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Attendance Log Table & Filters ── */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        {/* Table Filter Header */}
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div>
              <h3 className="font-bold text-sm text-gray-900">
                Attendance Log Records ({filteredRecords.length})
              </h3>
              <p className="text-xs text-gray-500">
                Displaying:{" "}
                <span className="font-semibold text-gray-800">
                  {dateFilterMode === "all"
                    ? "Complete Attendance History (All Dates)"
                    : dateFilterMode === "today"
                    ? `Today (${stats.formatted_date})`
                    : dateFilterMode === "yesterday"
                    ? "Yesterday"
                    : `Selected Date (${customDate})`}
                </span>
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {canManage && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition-colors cursor-pointer"
                >
                  <span>＋ Add Attendance</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>📥 Export CSV Report</span>
              </button>
            </div>
          </div>

          {/* Quick Date Presets and Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-gray-200/60">
            <span className="text-xs font-semibold text-gray-500">Date Range:</span>

            <button
              type="button"
              onClick={() => handleModeChange("all")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilterMode === "all"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
              }`}
            >
              All Dates (Full History)
            </button>

            <button
              type="button"
              onClick={() => handleModeChange("today")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilterMode === "today"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
              }`}
            >
              Today
            </button>

            <button
              type="button"
              onClick={() => handleModeChange("yesterday")}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilterMode === "yesterday"
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100"
              }`}
            >
              Yesterday
            </button>

            {/* Custom Date Picker */}
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={customDate}
                onChange={handleCustomDateChange}
                className="rounded-lg border border-gray-300 bg-white px-2 py-1 text-xs text-gray-700 shadow-xs focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              {/* Search Input */}
              <input
                type="text"
                placeholder="Search student, ID, batch..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs text-gray-700 shadow-xs focus:border-indigo-500 focus:outline-none w-48"
              />

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 shadow-xs focus:border-indigo-500 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="present">Present Only</option>
                <option value="late">Late Only</option>
                <option value="absent">Absent Only</option>
                <option value="leave">Leave Only</option>
              </select>
            </div>
          </div>
        </div>

        {/* Mobile Card View (< md) — Zero Horizontal Overflow */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredRecords.length === 0 ? (
            <div className="px-4 py-8 text-center text-gray-500">
              <div className="text-2xl mb-2">📋</div>
              <p className="font-semibold text-gray-700 text-xs">No attendance records found.</p>
              <p className="text-xs text-gray-400 mt-1">
                Try selecting &quot;All Dates (Full History)&quot; above, tap a card at the gate, or click &quot;Add Attendance&quot;.
              </p>
            </div>
          ) : (
            filteredRecords.map((r) => (
              <div key={r.id} className="p-3.5 space-y-2 hover:bg-indigo-50/20">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-gray-900 truncate">{r.student_name}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span className="font-mono font-bold text-indigo-700">{r.student_code}</span>
                      <span>•</span>
                      <span>{r.batch_name || "General"}</span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      r.status === "present"
                        ? "bg-emerald-100 text-emerald-800"
                        : r.status === "late"
                        ? "bg-amber-100 text-amber-800"
                        : r.status === "leave"
                        ? "bg-blue-100 text-blue-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 bg-gray-50 rounded-lg px-2.5 py-1.5">
                  <div>
                    <span className="font-semibold text-gray-800">{r.formatted_date || r.date}</span>
                    {r.day_of_week && <span className="text-gray-400"> ({r.day_of_week.slice(0, 3)})</span>}
                  </div>
                  <div className="font-mono">
                    <span className="font-bold text-gray-800">
                      In:{" "}
                      {r.status === "absent" && r.in_time?.startsWith("00:00")
                        ? "—"
                        : r.formatted_time || r.in_time}
                    </span>
                    {(r.formatted_out_time || r.out_time) && (
                      <span className="text-gray-500 ml-2">
                        Out: {r.formatted_out_time || r.out_time}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span className="text-[11px] text-gray-500 truncate" title={r.remarks || ""}>
                    {r.remarks || "Gate Tap"}
                  </span>
                  {canManage && (
                    <div className="inline-flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRecord(r)}
                        disabled={deletingId === r.id}
                        className="rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition cursor-pointer"
                      >
                        {deletingId === r.id ? "..." : "Delete"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Compact Desktop Table (md+) — All Columns & Actions Fit Together */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 text-gray-500 font-bold uppercase tracking-wider border-b border-gray-200">
              <tr>
                <th className="px-3 py-2.5">Student</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Date</th>
                <th className="px-3 py-2.5 whitespace-nowrap">In / Out</th>
                <th className="px-3 py-2.5 whitespace-nowrap">Status</th>
                <th className="hidden lg:table-cell px-3 py-2.5">Remarks</th>
                {canManage && <th className="px-3 py-2.5 text-right whitespace-nowrap">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-gray-700">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="px-4 py-8 text-center text-gray-500">
                    <div className="text-2xl mb-2">📋</div>
                    <p className="font-semibold text-gray-700">No attendance records found.</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Try selecting &quot;All Dates (Full History)&quot; above, tap a card at the gate, or click &quot;Add Attendance&quot;.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredRecords.map((r) => (
                  <tr key={r.id} className="hover:bg-indigo-50/20 transition-colors">
                    <td className="px-3 py-2.5 max-w-[220px]">
                      <div className="font-semibold text-gray-900 truncate" title={r.student_name}>
                        {r.student_name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-gray-500 truncate">
                        <span className="font-mono font-bold text-indigo-700 shrink-0">
                          {r.student_code}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="truncate" title={r.batch_name || "General"}>
                          {r.batch_name || "General"}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-semibold text-gray-900">
                        {r.formatted_date || r.date}
                      </div>
                      <div className="text-[11px] text-gray-500">{r.day_of_week || "—"}</div>
                    </td>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">
                      <div className="font-bold text-gray-800">
                        {r.status === "absent" && r.in_time?.startsWith("00:00")
                          ? "—"
                          : r.formatted_time || r.in_time}
                      </div>
                      {(r.formatted_out_time || r.out_time) && (
                        <div className="text-[11px] text-gray-500">
                          Out: {r.formatted_out_time || r.out_time}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide ${
                          r.status === "present"
                            ? "bg-emerald-100 text-emerald-800"
                            : r.status === "late"
                            ? "bg-amber-100 text-amber-800"
                            : r.status === "leave"
                            ? "bg-blue-100 text-blue-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td
                      className="hidden lg:table-cell px-3 py-2.5 text-gray-500 max-w-[175px] truncate"
                      title={r.remarks || "Gate Tap"}
                    >
                      {r.remarks || "Gate Tap"}
                    </td>
                    {canManage && (
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(r)}
                            className="rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(r)}
                            disabled={deletingId === r.id}
                            className="rounded-md border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition cursor-pointer"
                          >
                            {deletingId === r.id ? "..." : "Delete"}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── ADD ATTENDANCE MODAL ── */}
      {canManage && isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setIsAddOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b bg-gray-50 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Add Attendance Record</h3>
                <p className="text-xs text-gray-500">
                  Manually log attendance for any enrolled student.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Search &amp; Select Student <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={addStudentSearch}
                  onChange={(e) => setAddStudentSearch(e.target.value)}
                  placeholder="Type name, roll, or Student ID Code to filter..."
                  className="mb-2 w-full rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-blue-500 focus:outline-none"
                />
                <select
                  required
                  value={addForm.student_id}
                  onChange={(e) => setAddForm((f) => ({ ...f, student_id: e.target.value }))}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-medium text-gray-900 focus:border-blue-500 focus:outline-none"
                >
                  <option value="">— Select Student —</option>
                  {filteredStudentOptions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.full_name} ({s.student_code}
                      {s.roll != null ? ` • Roll #${s.roll}` : ""}
                      {s.batch_name ? ` • ${s.batch_name}` : ""})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={addForm.date}
                    onChange={(e) => setAddForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={addForm.status}
                    onChange={(e) =>
                      setAddForm((f) => ({ ...f, status: e.target.value as AttendanceStatus }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:outline-none"
                  >
                    <option value="present">Present</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Check-In Time
                  </label>
                  <input
                    type="time"
                    value={addForm.in_time}
                    onChange={(e) => setAddForm((f) => ({ ...f, in_time: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Check-Out Time (Optional)
                  </label>
                  <input
                    type="time"
                    value={addForm.out_time}
                    onChange={(e) => setAddForm((f) => ({ ...f, out_time: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={addForm.remarks}
                  onChange={(e) => setAddForm((f) => ({ ...f, remarks: e.target.value }))}
                  placeholder="Optional note..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={addForm.send_email}
                  onChange={(e) => setAddForm((f) => ({ ...f, send_email: e.target.checked }))}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="font-semibold">Send attendance email notification to student</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="rounded-lg bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                >
                  {addSubmitting ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT ATTENDANCE MODAL ── */}
      {canManage && editingRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setEditingRecord(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b bg-gray-50 px-5 py-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Edit Attendance Record</h3>
                <p className="text-xs text-gray-500">
                  {editingRecord.student_name} •{" "}
                  <span className="font-mono font-semibold text-blue-700">
                    {editingRecord.student_code}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.date}
                    onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Status <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, status: e.target.value as AttendanceStatus }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold focus:border-blue-500 focus:outline-none"
                  >
                    <option value="present">Present</option>
                    <option value="late">Late</option>
                    <option value="absent">Absent</option>
                    <option value="leave">Leave</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Check-In Time
                  </label>
                  <input
                    type="time"
                    value={editForm.in_time}
                    onChange={(e) => setEditForm((f) => ({ ...f, in_time: e.target.value }))}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Check-Out Time (Optional)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={editForm.out_time}
                      onChange={(e) => setEditForm((f) => ({ ...f, out_time: e.target.value }))}
                      className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-xs font-mono focus:border-blue-500 focus:outline-none"
                    />
                    {editForm.out_time && (
                      <button
                        type="button"
                        onClick={() => setEditForm((f) => ({ ...f, out_time: "" }))}
                        title="Clear check-out time"
                        className="rounded-lg border border-gray-300 px-2 py-2 text-xs text-gray-500 hover:bg-gray-100 cursor-pointer"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">Remarks</label>
                <input
                  type="text"
                  value={editForm.remarks}
                  onChange={(e) => setEditForm((f) => ({ ...f, remarks: e.target.value }))}
                  placeholder="Optional remarks..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xs focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editSubmitting}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {editSubmitting ? "Updating..." : "Update Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
