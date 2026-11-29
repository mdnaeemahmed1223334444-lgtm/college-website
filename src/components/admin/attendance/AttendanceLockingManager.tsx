"use client";

import { useState } from "react";

type LockStatus = "open" | "locked";

interface MonthLock {
  month: string;
  label: string;
  status: LockStatus;
  locked_at?: string;
  locked_by?: string;
  records: number;
}

const INITIAL_MONTHS: MonthLock[] = [
  { month: "2026-11", label: "November 2026", status: "open", records: 142 },
  { month: "2026-10", label: "October 2026", status: "locked", locked_at: "2026-11-01T10:00:00", locked_by: "Admin", records: 198 },
  { month: "2026-09", label: "September 2026", status: "locked", locked_at: "2026-10-02T09:30:00", locked_by: "Admin", records: 210 },
  { month: "2026-08", label: "August 2026", status: "locked", locked_at: "2026-09-01T11:00:00", locked_by: "Admin", records: 185 },
];

export default function AttendanceLockingManager() {
  const [months, setMonths] = useState<MonthLock[]>(INITIAL_MONTHS);
  const [confirmUnlock, setConfirmUnlock] = useState<string | null>(null);

  function toggleLock(month: string, action: "lock" | "unlock") {
    setMonths((prev) =>
      prev.map((m) =>
        m.month === month
          ? {
              ...m,
              status: action === "lock" ? "locked" : "open",
              locked_at:
                action === "lock" ? new Date().toISOString() : undefined,
              locked_by: action === "lock" ? "Admin" : undefined,
            }
          : m
      )
    );
    setConfirmUnlock(null);
  }

  const openMonths = months.filter((m) => m.status === "open");
  const lockedMonths = months.filter((m) => m.status === "locked");

  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
        <p className="font-semibold mb-1">📌 About Attendance Locking</p>
        <p className="text-xs text-blue-700 leading-relaxed">
          Locking a month freezes all attendance records for that period — no further
          corrections, manual overrides, or gate scan entries will be accepted.
          Use this after end-of-month review to prevent unauthorized changes before
          result processing. Unlocking requires admin confirmation and is logged.
        </p>
      </div>

      {/* Open Months */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50">
          <h2 className="font-bold text-sm text-gray-900">Open Periods — Editable ({openMonths.length})</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Attendance in these months can still be corrected or updated.
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {openMonths.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-400 text-sm">All months are locked.</div>
          ) : (
            openMonths.map((m) => (
              <div key={m.month} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-900 text-sm">{m.label}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {m.records} gate records · Status:{" "}
                    <span className="font-semibold text-emerald-700">Open / Editable</span>
                  </p>
                </div>
                <button
                  onClick={() => toggleLock(m.month, "lock")}
                  className="rounded-lg bg-gray-800 px-4 py-1.5 text-xs font-bold text-white hover:bg-gray-900 shadow-xs transition shrink-0"
                >
                  🔒 Lock Month
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Locked Months */}
      <div className="rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 bg-gray-50/50">
          <h2 className="font-bold text-sm text-gray-900">Locked Periods — Frozen ({lockedMonths.length})</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            No attendance changes are accepted for these months.
          </p>
        </div>
        <div className="divide-y divide-gray-100">
          {lockedMonths.length === 0 ? (
            <div className="px-6 py-8 text-center text-gray-400 text-sm">No months locked yet.</div>
          ) : (
            lockedMonths.map((m) => (
              <div key={m.month} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="font-bold text-gray-900 text-sm flex items-center gap-2">
                    🔒 {m.label}
                    <span className="rounded-full bg-gray-100 text-gray-700 text-[10px] font-bold px-2 py-0.5 uppercase">
                      Locked
                    </span>
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {m.records} records · Locked by {m.locked_by} on{" "}
                    {m.locked_at
                      ? new Date(m.locked_at).toLocaleString("en-BD", { timeZone: "Asia/Dhaka" })
                      : "—"}
                  </p>
                </div>

                {confirmUnlock === m.month ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold text-amber-700">Confirm unlock?</span>
                    <button
                      onClick={() => toggleLock(m.month, "unlock")}
                      className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 shadow-xs transition"
                    >
                      Yes, Unlock
                    </button>
                    <button
                      onClick={() => setConfirmUnlock(null)}
                      className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 shadow-xs transition"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setConfirmUnlock(m.month)}
                    className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 shadow-xs transition shrink-0"
                  >
                    🔓 Unlock Month
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <p className="text-xs text-gray-400 text-center">
        All lock and unlock actions are recorded in the System Activity Log.
      </p>
    </div>
  );
}
