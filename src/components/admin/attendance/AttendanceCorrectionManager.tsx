"use client";

import { useState } from "react";

type CorrectionStatus = "pending" | "approved" | "rejected";

interface AttendanceCorrection {
  id: string;
  student_name: string;
  student_code: string;
  date: string;
  original_status: string;
  requested_status: string;
  reason: string;
  submitted_by: string;
  submitted_at: string;
  status: CorrectionStatus;
}

const SAMPLE_CORRECTIONS: AttendanceCorrection[] = [
  {
    id: "1",
    student_name: "Mariam Akter",
    student_code: "HRMDC-26-8501",
    date: "2026-11-25",
    original_status: "absent",
    requested_status: "leave",
    reason: "Medical certificate submitted — admitted to hospital",
    submitted_by: "Class Teacher",
    submitted_at: "2026-11-26T09:30:00",
    status: "pending",
  },
  {
    id: "2",
    student_name: "Rakibul Islam",
    student_code: "HRMDC-26-8502",
    date: "2026-11-24",
    original_status: "absent",
    requested_status: "present",
    reason: "RFID scanner malfunction on that day — student was physically present",
    submitted_by: "Admin",
    submitted_at: "2026-11-25T11:00:00",
    status: "pending",
  },
  {
    id: "3",
    student_name: "Sumaiya Begum",
    student_code: "HRMDC-26-8503",
    date: "2026-11-20",
    original_status: "late",
    requested_status: "present",
    reason: "College bus was delayed. Principal confirmed on-time arrival.",
    submitted_by: "Class Teacher",
    submitted_at: "2026-11-21T10:15:00",
    status: "approved",
  },
];

export default function AttendanceCorrectionManager() {
  const [corrections, setCorrections] = useState<AttendanceCorrection[]>(SAMPLE_CORRECTIONS);
  const [filterStatus, setFilterStatus] = useState<string>("pending");
  const [adminRemark, setAdminRemark] = useState<Record<string, string>>({});

  const filtered = corrections.filter(
    (c) => filterStatus === "all" || c.status === filterStatus
  );

  function handleAction(id: string, action: "approved" | "rejected") {
    setCorrections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: action } : c))
    );
  }

  const pendingCount = corrections.filter((c) => c.status === "pending").length;

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-amber-700 tracking-wider">Pending</div>
          <div className="text-2xl font-extrabold text-amber-900 mt-1">
            {corrections.filter((c) => c.status === "pending").length}
          </div>
          <div className="text-xs text-amber-600 mt-0.5">Awaiting admin review</div>
        </div>
        <div className="rounded-xl border border-green-100 bg-green-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-green-700 tracking-wider">Approved</div>
          <div className="text-2xl font-extrabold text-green-900 mt-1">
            {corrections.filter((c) => c.status === "approved").length}
          </div>
          <div className="text-xs text-green-600 mt-0.5">Corrections applied</div>
        </div>
        <div className="rounded-xl border border-rose-100 bg-rose-50 p-4 shadow-xs">
          <div className="text-xs font-bold uppercase text-rose-700 tracking-wider">Rejected</div>
          <div className="text-2xl font-extrabold text-rose-900 mt-1">
            {corrections.filter((c) => c.status === "rejected").length}
          </div>
          <div className="text-xs text-rose-600 mt-0.5">Requests denied</div>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 text-sm font-semibold text-amber-800 flex items-center gap-2">
          ⚠️ {pendingCount} correction request{pendingCount > 1 ? "s" : ""} require your review.
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="font-bold text-sm text-gray-900">
              Attendance Correction Requests ({filtered.length})
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Review and approve or reject manual attendance change requests
            </p>
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-lg border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All ({corrections.length})</option>
            <option value="pending">Pending ({corrections.filter((c) => c.status === "pending").length})</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>

        <div className="divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <div className="px-6 py-10 text-center text-gray-400">
              <div className="text-3xl mb-2">✅</div>
              <p className="font-semibold text-gray-600">No correction requests found</p>
              <p className="text-xs mt-1">All attendance corrections have been reviewed.</p>
            </div>
          ) : (
            filtered.map((c) => (
              <div key={c.id} className="p-4 sm:p-5 hover:bg-gray-50/50 transition">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900 text-sm">{c.student_name}</span>
                      <span className="font-mono text-xs text-indigo-700 bg-indigo-50 rounded px-1.5 py-0.5">{c.student_code}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          c.status === "pending"
                            ? "bg-amber-100 text-amber-800"
                            : c.status === "approved"
                            ? "bg-green-100 text-green-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    <div className="mt-2 text-xs text-gray-600 space-y-1">
                      <p>
                        <span className="font-semibold text-gray-700">Date:</span> {c.date} &nbsp;|&nbsp;
                        <span className="font-semibold text-gray-700">Change:</span>{" "}
                        <span className="line-through text-rose-600 uppercase">{c.original_status}</span>{" "}
                        → <span className="font-bold text-green-700 uppercase">{c.requested_status}</span>
                      </p>
                      <p>
                        <span className="font-semibold text-gray-700">Reason:</span> {c.reason}
                      </p>
                      <p className="text-gray-400">
                        Submitted by {c.submitted_by} on{" "}
                        {new Date(c.submitted_at).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })}
                      </p>
                    </div>

                    {c.status === "pending" && (
                      <div className="mt-3">
                        <input
                          type="text"
                          placeholder="Admin remark (optional)..."
                          value={adminRemark[c.id] || ""}
                          onChange={(e) =>
                            setAdminRemark((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          className="w-full sm:w-80 rounded-lg border border-gray-300 px-3 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {c.status === "pending" && (
                    <div className="flex gap-2 sm:flex-col sm:items-end shrink-0">
                      <button
                        onClick={() => handleAction(c.id, "approved")}
                        className="rounded-lg bg-green-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-green-700 shadow-xs transition"
                      >
                        ✓ Approve
                      </button>
                      <button
                        onClick={() => handleAction(c.id, "rejected")}
                        className="rounded-lg bg-rose-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-rose-700 shadow-xs transition"
                      >
                        ✗ Reject
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">
        Note: Corrections approved here update the official attendance ledger. All actions are logged in the admin activity history.
      </p>
    </div>
  );
}
