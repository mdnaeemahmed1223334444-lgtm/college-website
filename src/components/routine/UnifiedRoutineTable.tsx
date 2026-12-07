"use client";

import React, { useState } from "react";
import type { PeriodSlot, BreakSlot } from "@/features/academic/routine-defaults";
import { downloadRoutineAsPdf } from "@/lib/pdf/routine-pdf";

export interface RoutineCellData {
  periodNumber: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacherName?: string;
  isPT?: boolean;
  isPractical?: boolean;
  studyGroup?: string;
  batchName?: string;
}

export interface UnifiedRoutineTableProps {
  title?: string;
  subtitle?: string;
  institutionName?: string;
  todayName: string;
  periods: PeriodSlot[];
  tiffinBreak: BreakSlot;
  collegeDays: string[];
  gridByDay: Record<string, RoutineCellData[]>;
  availableGroups?: Array<{ id: string; label: string }>;
  selectedGroup?: string;
  onGroupChange?: (group: string) => void;
  showTeacherName?: boolean;
  userRole?: "student" | "teacher" | "admin";
}

export default function UnifiedRoutineTable({
  title = "7-Period Academic Class Routine",
  subtitle,
  institutionName = "Hedayet Rashida Memorial Degree College (HRMDC)",
  todayName,
  periods,
  tiffinBreak,
  collegeDays,
  gridByDay,
  availableGroups,
  selectedGroup,
  onGroupChange,
  showTeacherName = true,
  userRole = "student",
}: UnifiedRoutineTableProps) {
  const [activeGroup, setActiveGroup] = useState(selectedGroup || "all");
  const [mobileDay, setMobileDay] = useState(
    collegeDays.includes(todayName) ? todayName : collegeDays[0] || "Sunday"
  );
  const [mobileViewMode, setMobileViewMode] = useState<"cards" | "table">("cards");

  const handleGroupSelect = (group: string) => {
    setActiveGroup(group);
    if (onGroupChange) onGroupChange(group);
  };

  const handleDownloadPdf = () => {
    downloadRoutineAsPdf({
      institutionName,
      title,
      subtitle,
      periods,
      tiffinBreak,
      collegeDays,
      gridByDay,
      showTeacherName,
    });
  };

  const handlePrint = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const isWeekendToday = ["Friday", "Saturday"].includes(todayName);

  // Periods before and after tiffin break
  const morningPeriods = periods.filter((p) => p.number <= tiffinBreak.afterPeriod);
  const afternoonPeriods = periods.filter((p) => p.number > tiffinBreak.afterPeriod);

  return (
    <div className="space-y-4">
      {/* Print Stylesheet */}
      <style jsx global>{`
        @media print {
          @page {
            size: landscape;
            margin: 8mm;
          }
          body {
            background: #ffffff !important;
            color: #000000 !important;
            font-size: 11px !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Hide non-printable portal elements */
          header,
          nav,
          aside,
          footer,
          .no-print,
          button,
          .portal-sidebar,
          .site-header {
            display: none !important;
          }
          .print-only {
            display: block !important;
          }
          .routine-container {
            border: none !important;
            box-shadow: none !important;
            max-width: 100% !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .routine-table {
            border: 1.5px solid #1e293b !important;
            width: 100% !important;
          }
          .routine-table th,
          .routine-table td {
            border: 1px solid #475569 !important;
            padding: 6px 4px !important;
          }
          .break-column {
            background-color: #fef3c7 !important;
            border-left: 2px dashed #d97706 !important;
            border-right: 2px dashed #d97706 !important;
          }
          .today-row {
            background-color: #eff6ff !important;
          }
        }
        @media screen {
          .print-only {
            display: none !important;
          }
        }
      `}</style>

      {/* Official Print Header (Visible only when printing or saving as PDF) */}
      <div className="print-only text-center pb-3 border-b-2 border-gray-900 mb-4">
        <h1 className="text-xl font-black text-gray-900 uppercase tracking-wide">
          {institutionName}
        </h1>
        <p className="text-sm font-bold text-gray-800 mt-0.5">{title}</p>
        {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
        <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 px-2">
          <span>Official 7-Period Timetable (Recess / Tiffin after 3rd Period)</span>
          <span>Printed on: {new Date().toLocaleDateString("en-GB")}</span>
        </div>
      </div>

      {/* Screen Controls Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900">{title}</h2>
            {isWeekendToday ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                🎉 Weekend Off-Day
              </span>
            ) : (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 flex items-center gap-1">
                <span>📅 Today:</span> <strong>{todayName}</strong>
              </span>
            )}
          </div>
          {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {availableGroups && availableGroups.length > 0 && (
            <div className="flex items-center rounded-lg border border-gray-300 p-0.5 bg-gray-50 text-xs">
              {availableGroups.map((grp) => (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleGroupSelect(grp.id)}
                  className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                    activeGroup === grp.id
                      ? "bg-blue-600 text-white shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {grp.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
            title="Download PDF directly to your device"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
              />
            </svg>
            <span>📥 Download PDF</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 px-3 py-2 text-xs font-bold text-gray-700 shadow-2xs transition-all active:scale-95 cursor-pointer"
            title="Open browser print dialog"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
              />
            </svg>
            <span>🖨️ Print</span>
          </button>
        </div>
      </div>

      {/* Routine Guide Notice */}
      <div className="no-print rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 p-3.5 text-xs text-blue-900 flex items-start gap-2.5 shadow-xs">
        <span className="text-lg shrink-0">ℹ️</span>
        <div className="leading-relaxed">
          <p className="font-bold">7-Period Academic Routine Structure:</p>
          <p className="text-blue-800 mt-0.5">
            • <strong>Morning Theory:</strong> Period 1 to 3 (09:00 AM – 11:15 AM)
            <br />
            • <strong>Tiffin Break (Recess):</strong> 11:15 AM – 11:45 AM (30 minutes break after 3 periods)
            <br />
            • <strong>Afternoon Theory & Lab:</strong> Period 4 to 7 (11:45 AM – 02:35 PM)
            <br />
            • <strong>Special Exemptions:</strong> Physical Training (PT) and Practical classes are non-mandatory dismissal activities; departing before or during them does not flag early departure.
          </p>
        </div>
      </div>

      {/* Mobile View Toggle & Day Tabs (Mobile Only) */}
      <div className="no-print block md:hidden space-y-3">
        <div className="flex items-center justify-between gap-2 bg-gray-100 p-1.5 rounded-xl text-xs font-bold">
          <span className="text-gray-600 pl-1">Mobile View:</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMobileViewMode("cards")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                mobileViewMode === "cards"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-transparent text-gray-700 hover:bg-gray-200"
              }`}
            >
              📱 Day Cards
            </button>
            <button
              type="button"
              onClick={() => setMobileViewMode("table")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                mobileViewMode === "table"
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-transparent text-gray-700 hover:bg-gray-200"
              }`}
            >
              📊 Full Grid
            </button>
          </div>
        </div>

        {mobileViewMode === "cards" && (
          <div className="space-y-3">
            {/* Horizontal Day Selector Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {collegeDays.map((d) => {
                const isSelected = d === mobileDay;
                const isToday = d === todayName;

                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setMobileDay(d)}
                    className={`shrink-0 flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold transition-all duration-200 active:scale-95 ${
                      isSelected
                        ? "bg-[#101f32] text-white shadow-sm ring-2 ring-[#101f32]/20"
                        : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <span>{d}</span>
                    {isToday && (
                      <span
                        className={`text-[9px] px-1 py-0.2 rounded font-black ${
                          isSelected ? "bg-white text-blue-900" : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        TODAY
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Day Header */}
            <div
              key={mobileDay}
              className="profile-panel-switch bg-white rounded-xl border border-gray-200 p-3 shadow-xs flex items-center justify-between"
            >
              <div>
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider block">
                  Selected Day Schedule
                </span>
                <span className="text-base font-black text-gray-900 flex items-center gap-1.5">
                  <span>📅 {mobileDay}</span>
                  {mobileDay === todayName && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      Active Today
                    </span>
                  )}
                </span>
              </div>
              <span className="text-xs font-bold text-gray-500">
                7 Periods + Recess
              </span>
            </div>

            {/* Vertical Period Cards for Selected Day */}
            <div className="space-y-2">
              {/* Periods 1 to 3 */}
              {morningPeriods.map((slot) => {
                const daySlots = gridByDay[mobileDay] || [];
                const cell = daySlots.find((c) => c.periodNumber === slot.number);
                const subject = cell?.subject || "—";
                const isPT = Boolean(cell?.isPT);
                const isPractical = Boolean(cell?.isPractical);

                return (
                  <div
                    key={slot.number}
                    className={`rounded-xl border p-3.5 shadow-2xs transition-all ${
                      isPT
                        ? "bg-orange-50/70 border-orange-200"
                        : isPractical
                        ? "bg-purple-50/70 border-purple-200"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-slate-900 text-white font-mono font-bold text-[10px] px-2 py-0.5">
                          Period {slot.number}
                        </span>
                        <span className="text-xs font-mono font-semibold text-gray-600">
                          {slot.defaultStart} – {slot.defaultEnd}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isPT && (
                          <span className="rounded bg-orange-200 text-orange-900 px-1.5 py-0.5 text-[9px] font-black uppercase">
                            🏃 PT Class
                          </span>
                        )}
                        {isPractical && (
                          <span className="rounded bg-purple-200 text-purple-900 px-1.5 py-0.5 text-[9px] font-black uppercase">
                            🔬 Practical Lab
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-sm font-bold text-gray-900 leading-snug">
                      {subject}
                    </div>

                    {showTeacherName && cell?.teacherName && (
                      <div className="mt-1.5 text-xs text-gray-600 flex items-center gap-1">
                        <span>👨‍🏫 Faculty:</span>
                        <span className="font-medium text-gray-800">{cell.teacherName}</span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Tiffin Break Banner */}
              <div className="rounded-xl border border-amber-300 bg-gradient-to-r from-amber-50 to-amber-100/80 p-3.5 shadow-2xs flex items-center gap-3">
                <span className="text-2xl">🥪</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-xs text-amber-950 uppercase tracking-wider">
                      Tiffin Break (Recess)
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-900">
                      30 Min
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5 font-medium">
                    {tiffinBreak.defaultStart} – {tiffinBreak.defaultEnd} • Campus lunch & recess interval
                  </p>
                </div>
              </div>

              {/* Periods 4 to 7 */}
              {afternoonPeriods.map((slot) => {
                const daySlots = gridByDay[mobileDay] || [];
                const cell = daySlots.find((c) => c.periodNumber === slot.number);
                const subject = cell?.subject || "—";
                const isPT = Boolean(cell?.isPT);
                const isPractical = Boolean(cell?.isPractical);

                return (
                  <div
                    key={slot.number}
                    className={`rounded-xl border p-3.5 shadow-2xs transition-all ${
                      isPT
                        ? "bg-orange-50/70 border-orange-200"
                        : isPractical
                        ? "bg-purple-50/70 border-purple-200"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md bg-slate-900 text-white font-mono font-bold text-[10px] px-2 py-0.5">
                          Period {slot.number}
                        </span>
                        <span className="text-xs font-mono font-semibold text-gray-600">
                          {slot.defaultStart} – {slot.defaultEnd}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isPT && (
                          <span className="rounded bg-orange-200 text-orange-900 px-1.5 py-0.5 text-[9px] font-black uppercase">
                            🏃 PT Class
                          </span>
                        )}
                        {isPractical && (
                          <span className="rounded bg-purple-200 text-purple-900 px-1.5 py-0.5 text-[9px] font-black uppercase">
                            🔬 Practical Lab
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-sm font-bold text-gray-900 leading-snug">
                      {subject}
                    </div>

                    {showTeacherName && cell?.teacherName && (
                      <div className="mt-1.5 text-xs text-gray-600 flex items-center gap-1">
                        <span>👨‍🏫 Faculty:</span>
                        <span className="font-medium text-gray-800">{cell.teacherName}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Master 7-Period Unified Routine Table (Desktop & Mobile Grid mode, and Print) */}
      <div
        className={`routine-container rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden ${
          mobileViewMode === "cards" ? "hidden md:block print:block" : "block"
        }`}
      >
        <div className="overflow-x-auto scrollbar-thin scrollbar-thumb-gray-300">
          <table className="routine-table w-full text-left border-collapse text-xs min-w-[760px]">
            <thead>
              <tr className="bg-slate-900 text-white font-bold border-b border-slate-800">
                <th className="px-2 py-3 border-r border-slate-800 uppercase tracking-wider w-20 text-center shrink-0">
                  Day
                </th>
                {morningPeriods.map((slot) => (
                  <th
                    key={slot.number}
                    className="px-2 py-2.5 border-r border-slate-800 text-center min-w-[95px] lg:min-w-[110px]"
                  >
                    <div className="font-black text-xs text-white">Period {slot.number}</div>
                    <div className="text-[10px] text-blue-200 font-mono mt-0.5">
                      {slot.defaultStart} – {slot.defaultEnd}
                    </div>
                  </th>
                ))}

                {/* Official Tiffin Break Column after Period 3 */}
                <th className="break-column px-1.5 py-2.5 border-r border-amber-300 bg-amber-500 text-slate-900 text-center w-20 min-w-[75px] shrink-0">
                  <div className="flex items-center justify-center gap-1 font-black text-[11px] text-slate-950">
                    <span>☕</span>
                    <span>TIFFIN</span>
                  </div>
                  <div className="text-[9px] font-mono font-bold text-slate-900 mt-0.5 whitespace-nowrap">
                    {tiffinBreak.defaultStart}–{tiffinBreak.defaultEnd}
                  </div>
                  <div className="text-[8px] uppercase tracking-wider font-extrabold text-amber-950">
                    (Break)
                  </div>
                </th>

                {afternoonPeriods.map((slot) => (
                  <th
                    key={slot.number}
                    className="px-2 py-2.5 border-r border-slate-800 text-center min-w-[95px] lg:min-w-[110px] last:border-0"
                  >
                    <div className="font-black text-xs text-white">Period {slot.number}</div>
                    <div className="text-[10px] text-blue-200 font-mono mt-0.5">
                      {slot.defaultStart} – {slot.defaultEnd}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {collegeDays.map((day) => {
                const isToday = day === todayName;
                const daySlots = gridByDay[day] || [];

                return (
                  <tr
                    key={day}
                    className={`transition-colors ${
                      isToday
                        ? "today-row bg-blue-50/70 ring-2 ring-blue-500 ring-inset font-medium"
                        : "hover:bg-gray-50/50"
                    }`}
                  >
                    {/* Day Column */}
                    <td
                      className={`px-3 py-3 border-r border-gray-200 text-center ${
                        isToday ? "bg-blue-100/80 font-black text-blue-900" : "bg-gray-50 font-bold text-gray-900"
                      }`}
                    >
                      <div className="flex flex-col items-center justify-center gap-1">
                        <span className="text-xs uppercase tracking-wide">{day}</span>
                        {isToday && (
                          <span className="rounded bg-blue-600 text-white text-[9px] font-black px-1.5 py-0.5 uppercase tracking-wider animate-pulse">
                            ⭐ TODAY
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Periods 1 to 3 */}
                    {morningPeriods.map((slot) => {
                      const cell = daySlots.find((c) => c.periodNumber === slot.number);
                      const subject = cell?.subject || "—";
                      const isPT = Boolean(cell?.isPT);
                      const isPractical = Boolean(cell?.isPractical);

                      return (
                        <td
                          key={slot.number}
                          className={`px-2.5 py-2.5 border-r border-gray-200 align-top ${
                            isPT
                              ? "bg-orange-50/60"
                              : isPractical
                              ? "bg-purple-50/60"
                              : ""
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-bold text-gray-900 leading-tight block">
                                {subject}
                              </span>
                              {isPT && (
                                <span className="shrink-0 rounded bg-orange-100 text-orange-900 border border-orange-300 px-1 py-0.2 text-[9px] font-black">
                                  🏃 PT
                                </span>
                              )}
                              {isPractical && (
                                <span className="shrink-0 rounded bg-purple-100 text-purple-900 border border-purple-300 px-1 py-0.2 text-[9px] font-black">
                                  🔬 Lab
                                </span>
                              )}
                            </div>

                            {showTeacherName && cell?.teacherName && (
                              <div className="text-[10px] text-gray-600 truncate flex items-center gap-1">
                                <span>👨‍🏫</span>
                                <span className="truncate">{cell.teacherName}</span>
                              </div>
                            )}

                            {cell?.batchName && userRole === "teacher" && (
                              <div className="text-[9px] text-gray-500 font-medium truncate">
                                📚 {cell.batchName}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Tiffin Break Column Cell */}
                    <td className="break-column px-2 py-2.5 border-r border-amber-300 bg-amber-50/70 text-center align-middle">
                      <div className="flex flex-col items-center justify-center text-amber-900">
                        <span className="text-sm">🥪</span>
                        <span className="text-[9px] font-extrabold uppercase tracking-tight">
                          Recess
                        </span>
                        <span className="text-[9px] text-amber-700 font-mono">
                          30 Min
                        </span>
                      </div>
                    </td>

                    {/* Periods 4 to 7 */}
                    {afternoonPeriods.map((slot) => {
                      const cell = daySlots.find((c) => c.periodNumber === slot.number);
                      const subject = cell?.subject || "—";
                      const isPT = Boolean(cell?.isPT);
                      const isPractical = Boolean(cell?.isPractical);

                      return (
                        <td
                          key={slot.number}
                          className={`px-2.5 py-2.5 border-r border-gray-200 last:border-0 align-top ${
                            isPT
                              ? "bg-orange-50/60"
                              : isPractical
                              ? "bg-purple-50/60"
                              : ""
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1">
                              <span className="font-bold text-gray-900 leading-tight block">
                                {subject}
                              </span>
                              {isPT && (
                                <span className="shrink-0 rounded bg-orange-100 text-orange-900 border border-orange-300 px-1 py-0.2 text-[9px] font-black">
                                  🏃 PT
                                </span>
                              )}
                              {isPractical && (
                                <span className="shrink-0 rounded bg-purple-100 text-purple-900 border border-purple-300 px-1 py-0.2 text-[9px] font-black">
                                  🔬 Lab
                                </span>
                              )}
                            </div>

                            {showTeacherName && cell?.teacherName && (
                              <div className="text-[10px] text-gray-600 truncate flex items-center gap-1">
                                <span>👨‍🏫</span>
                                <span className="truncate">{cell.teacherName}</span>
                              </div>
                            )}

                            {cell?.batchName && userRole === "teacher" && (
                              <div className="text-[9px] text-gray-500 font-medium truncate">
                                📚 {cell.batchName}
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer Note */}
        <div className="bg-gray-50 px-4 py-3 border-t border-gray-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-gray-500">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="flex items-center gap-1 font-bold text-gray-700">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-blue-600"></span>
              Blue Highlight: Today's Classes
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-orange-400"></span>
              🏃 PT: Physical Training
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-purple-400"></span>
              🔬 Lab: Practical Class
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              ☕ Recess: Tiffin Break (11:15–11:45 AM)
            </span>
          </div>

          <div className="font-medium text-gray-600">
            🎉 Friday & Saturday are official weekly college holidays.
          </div>
        </div>
      </div>
    </div>
  );
}
