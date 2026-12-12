"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { PeriodSlot, BreakSlot } from "@/features/academic/routine-defaults";
import { downloadRoutineAsPdf } from "@/lib/pdf/routine-pdf";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  localizeCollegeName,
  localizeDayName,
  localizeStudyGroup,
  pick,
  toBanglaDigits,
  type Locale,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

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
  pdfTitle?: string;
  pdfSubtitle?: string;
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
  userRole?: "student" | "teacher" | "admin" | "public";
}

function hasNonAscii(text?: string): boolean {
  return Boolean(text && /[^\x00-\x7F]/.test(text));
}

export default function UnifiedRoutineTable({
  title,
  subtitle,
  pdfTitle,
  pdfSubtitle,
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
  const { locale } = useLanguage();
  const pathname = usePathname();
  const isAdmin = userRole === "admin" || Boolean(pathname?.startsWith("/admin"));
  const effectiveLocale: Locale = isAdmin ? "en" : locale;
  const isBn = effectiveLocale === "bn";

  const [internalGroup, setInternalGroup] = useState(selectedGroup || "all");
  const activeGroup = selectedGroup ?? internalGroup;

  const [mobileDay, setMobileDay] = useState(
    collegeDays.includes(todayName) ? todayName : collegeDays[0] || "Sunday"
  );
  const [mobileViewMode, setMobileViewMode] = useState<"cards" | "table">("cards");
  const [printedDate, setPrintedDate] = useState<string>("");

  // Populate print timestamp on client only using Asia/Dhaka timezone to avoid React hydration mismatches
  useEffect(() => {
    const formatted = new Intl.DateTimeFormat("en-GB", {
      timeZone: DHAKA_TIMEZONE,
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date());
    setPrintedDate(formatted);
  }, []);

  const displayTitle =
    title ||
    pick(
      effectiveLocale,
      "7-Period Academic Class Routine",
      "৭-পিরিয়ড একাডেমিক ক্লাস রুটিন"
    );

  const displayInstitutionName = localizeCollegeName(effectiveLocale, institutionName);

  const formatPeriodLabel = (periodNumber: number) =>
    isBn ? `পিরিয়ড ${toBanglaDigits(periodNumber)}` : `Period ${periodNumber}`;

  const formatGroupLabel = (grp: { id: string; label: string }) => {
    if (!isBn) return grp.label;
    const key = grp.id.toLowerCase();
    if (key === "science" || key === "business_studies" || key === "humanities") {
      return localizeStudyGroup("bn", key);
    }
    return grp.label;
  };

  const handleGroupSelect = (group: string) => {
    setInternalGroup(group);
    if (onGroupChange) onGroupChange(group);
  };

  const handleDownloadPdf = () => {
    downloadRoutineAsPdf({
      institutionName: hasNonAscii(institutionName)
        ? "Hedayet Rashida Memorial Degree College (HRMDC)"
        : institutionName,
      title:
        pdfTitle ||
        (hasNonAscii(displayTitle) ? "7-Period Academic Class Routine" : displayTitle),
      subtitle:
        pdfSubtitle || (hasNonAscii(subtitle) ? undefined : subtitle),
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

  const displayTodayName = localizeDayName(effectiveLocale, todayName);
  const displayMobileDay = localizeDayName(effectiveLocale, mobileDay);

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
        <h1
          className={`text-xl font-black text-gray-900 ${
            isBn ? "" : "uppercase tracking-wide"
          }`}
        >
          {displayInstitutionName}
        </h1>
        <p className="text-sm font-bold text-gray-800 mt-0.5">{displayTitle}</p>
        {subtitle && <p className="text-xs text-gray-600 mt-0.5">{subtitle}</p>}
        <div className="flex items-center justify-between text-[11px] text-gray-500 mt-2 px-2">
          <span>
            {pick(
              effectiveLocale,
              "Official 7-Period Timetable (Recess / Tiffin after 3rd Period)",
              "অফিসিয়াল ৭-পিরিয়ড সময়সূচী (৩য় পিরিয়ডের পর টিফিন বিরতি)"
            )}
          </span>
          {printedDate && (
            <span>
              {pick(effectiveLocale, "Printed on:", "মুদ্রণের তারিখ:")}{" "}
              {isBn ? toBanglaDigits(printedDate) : printedDate}
            </span>
          )}
        </div>
      </div>

      {/* Screen Controls Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900">{displayTitle}</h2>
            {isWeekendToday ? (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                {pick(effectiveLocale, "🎉 Weekend Off-Day", "🎉 সাপ্তাহিক ছুটি")}
              </span>
            ) : (
              <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 flex items-center gap-1">
                <span>{pick(effectiveLocale, "📅 Today:", "📅 আজ:")}</span>{" "}
                <strong>{displayTodayName}</strong>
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
                  {formatGroupLabel(grp)}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-all active:scale-95 cursor-pointer"
            title={pick(
              effectiveLocale,
              "Download PDF directly to your device",
              "আপনার ডিভাইসে সরাসরি PDF ডাউনলোড করুন"
            )}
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
            <span>{pick(effectiveLocale, "📥 Download PDF", "📥 PDF ডাউনলোড")}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 px-3 py-2 text-xs font-bold text-gray-700 shadow-2xs transition-all active:scale-95 cursor-pointer"
            title={pick(
              effectiveLocale,
              "Open browser print dialog",
              "ব্রাউজারের প্রিন্ট ডায়ালগ খুলুন"
            )}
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
            <span>{pick(effectiveLocale, "🖨️ Print", "🖨️ প্রিন্ট")}</span>
          </button>
        </div>
      </div>

      {/* Routine Guide Notice */}
      <div className="no-print rounded-xl border border-blue-100 bg-gradient-to-r from-blue-50/80 to-indigo-50/80 p-3.5 text-xs text-blue-900 flex items-start gap-2.5 shadow-xs">
        <span className="text-lg shrink-0">ℹ️</span>
        <div className="leading-relaxed">
          <p className="font-bold">
            {pick(
              effectiveLocale,
              "7-Period Academic Routine Structure:",
              "৭-পিরিয়ড একাডেমিক রুটিন কাঠামো:"
            )}
          </p>
          {isBn ? (
            <p className="text-blue-800 mt-0.5">
              • <strong>সকালের তত্ত্বীয় ক্লাস:</strong> পিরিয়ড ১ থেকে ৩ (09:00 AM – 11:15 AM)
              <br />
              • <strong>টিফিন বিরতি:</strong> 11:15 AM – 11:45 AM (৩টি পিরিয়ডের পর ৩০ মিনিটের বিরতি)
              <br />
              • <strong>দুপুরের তত্ত্বীয় ও ব্যবহারিক ক্লাস:</strong> পিরিয়ড ৪ থেকে ৭ (11:45 AM – 02:35 PM)
              <br />
              • <strong>বিশেষ ছাড়:</strong> পিটি (PT) এবং ব্যবহারিক (Practical) ক্লাস বাধ্যতামূলক প্রস্থান কার্যক্রমের আওতাভুক্ত নয়; এগুলোর আগে বা চলাকালে প্রস্থান করলে আগেই প্রস্থান হিসেবে চিহ্নিত হয় না।
            </p>
          ) : (
            <p className="text-blue-800 mt-0.5">
              • <strong>Morning Theory:</strong> Period 1 to 3 (09:00 AM – 11:15 AM)
              <br />
              • <strong>Tiffin Break (Recess):</strong> 11:15 AM – 11:45 AM (30 minutes break after 3 periods)
              <br />
              • <strong>Afternoon Theory &amp; Lab:</strong> Period 4 to 7 (11:45 AM – 02:35 PM)
              <br />
              • <strong>Special Exemptions:</strong> Physical Training (PT) and Practical classes are non-mandatory dismissal activities; departing before or during them does not flag early departure.
            </p>
          )}
        </div>
      </div>

      {/* Mobile View Toggle & Day Tabs (Mobile Only) */}
      <div className="no-print block md:hidden space-y-3">
        <div className="flex items-center justify-between gap-2 bg-gray-100 p-1.5 rounded-xl text-xs font-bold">
          <span className="text-gray-600 pl-1">
            {pick(effectiveLocale, "Mobile View:", "মোবাইল ভিউ:")}
          </span>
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
              {pick(effectiveLocale, "📱 Day Cards", "📱 দিনভিত্তিক কার্ড")}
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
              {pick(effectiveLocale, "📊 Full Grid", "📊 সম্পূর্ণ টেবিল")}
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
                    <span>{localizeDayName(effectiveLocale, d)}</span>
                    {isToday && (
                      <span
                        className={`text-[9px] px-1 py-0.2 rounded font-black ${
                          isSelected ? "bg-white text-blue-900" : "bg-blue-100 text-blue-800"
                        }`}
                      >
                        {pick(effectiveLocale, "TODAY", "আজ")}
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
                <span
                  className={`text-xs font-bold text-gray-500 block ${
                    isBn ? "" : "uppercase tracking-wider"
                  }`}
                >
                  {pick(effectiveLocale, "Selected Day Schedule", "নির্বাচিত দিনের সময়সূচী")}
                </span>
                <span className="text-base font-black text-gray-900 flex items-center gap-1.5">
                  <span>📅 {displayMobileDay}</span>
                  {mobileDay === todayName && (
                    <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full">
                      {pick(effectiveLocale, "Active Today", "আজকের ক্লাস")}
                    </span>
                  )}
                </span>
              </div>
              <span className="text-xs font-bold text-gray-500">
                {pick(
                  effectiveLocale,
                  `${periods.length} Periods + Recess`,
                  `${toBanglaDigits(periods.length)} পিরিয়ড + বিরতি`
                )}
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
                          {formatPeriodLabel(slot.number)}
                        </span>
                        <span className="text-xs font-mono font-semibold text-gray-600">
                          {slot.defaultStart} – {slot.defaultEnd}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isPT && (
                          <span
                            className={`rounded bg-orange-200 text-orange-900 px-1.5 py-0.5 text-[9px] font-black ${
                              isBn ? "" : "uppercase"
                            }`}
                          >
                            {pick(effectiveLocale, "🏃 PT Class", "🏃 পিটি ক্লাস")}
                          </span>
                        )}
                        {isPractical && (
                          <span
                            className={`rounded bg-purple-200 text-purple-900 px-1.5 py-0.5 text-[9px] font-black ${
                              isBn ? "" : "uppercase"
                            }`}
                          >
                            {pick(effectiveLocale, "🔬 Practical Lab", "🔬 ব্যবহারিক ল্যাব")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-sm font-bold text-gray-900 leading-snug">
                      {subject}
                    </div>

                    {showTeacherName && cell?.teacherName && (
                      <div className="mt-1.5 text-xs text-gray-600 flex items-center gap-1">
                        <span>{pick(effectiveLocale, "👨‍🏫 Faculty:", "👨‍🏫 শিক্ষক:")}</span>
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
                    <span
                      className={`font-extrabold text-xs text-amber-950 ${
                        isBn ? "" : "uppercase tracking-wider"
                      }`}
                    >
                      {pick(effectiveLocale, "Tiffin Break (Recess)", "টিফিন বিরতি")}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-900">
                      {pick(effectiveLocale, "30 Min", "৩০ মিনিট")}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 mt-0.5 font-medium">
                    {tiffinBreak.defaultStart} – {tiffinBreak.defaultEnd} •{" "}
                    {pick(
                      effectiveLocale,
                      "Campus lunch & recess interval",
                      "ক্যাম্পাস টিফিন ও বিশ্রাম বিরতি"
                    )}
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
                          {formatPeriodLabel(slot.number)}
                        </span>
                        <span className="text-xs font-mono font-semibold text-gray-600">
                          {slot.defaultStart} – {slot.defaultEnd}
                        </span>
                      </div>
                      <div className="flex items-center gap-1">
                        {isPT && (
                          <span
                            className={`rounded bg-orange-200 text-orange-900 px-1.5 py-0.5 text-[9px] font-black ${
                              isBn ? "" : "uppercase"
                            }`}
                          >
                            {pick(effectiveLocale, "🏃 PT Class", "🏃 পিটি ক্লাস")}
                          </span>
                        )}
                        {isPractical && (
                          <span
                            className={`rounded bg-purple-200 text-purple-900 px-1.5 py-0.5 text-[9px] font-black ${
                              isBn ? "" : "uppercase"
                            }`}
                          >
                            {pick(effectiveLocale, "🔬 Practical Lab", "🔬 ব্যবহারিক ল্যাব")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-sm font-bold text-gray-900 leading-snug">
                      {subject}
                    </div>

                    {showTeacherName && cell?.teacherName && (
                      <div className="mt-1.5 text-xs text-gray-600 flex items-center gap-1">
                        <span>{pick(effectiveLocale, "👨‍🏫 Faculty:", "👨‍🏫 শিক্ষক:")}</span>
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
                <th
                  className={`px-2 py-3 border-r border-slate-800 w-20 text-center shrink-0 ${
                    isBn ? "" : "uppercase tracking-wider"
                  }`}
                >
                  {pick(effectiveLocale, "Day", "বার")}
                </th>
                {morningPeriods.map((slot) => (
                  <th
                    key={slot.number}
                    className="px-2 py-2.5 border-r border-slate-800 text-center min-w-[95px] lg:min-w-[110px]"
                  >
                    <div className="font-black text-xs text-white">
                      {formatPeriodLabel(slot.number)}
                    </div>
                    <div className="text-[10px] text-blue-200 font-mono mt-0.5">
                      {slot.defaultStart} – {slot.defaultEnd}
                    </div>
                  </th>
                ))}

                {/* Official Tiffin Break Column after Period 3 */}
                <th className="break-column px-1.5 py-2.5 border-r border-amber-300 bg-amber-500 text-slate-900 text-center w-20 min-w-[75px] shrink-0">
                  <div className="flex items-center justify-center gap-1 font-black text-[11px] text-slate-950">
                    <span>☕</span>
                    <span>{pick(effectiveLocale, "TIFFIN", "টিফিন")}</span>
                  </div>
                  <div className="text-[9px] font-mono font-bold text-slate-900 mt-0.5 whitespace-nowrap">
                    {tiffinBreak.defaultStart}–{tiffinBreak.defaultEnd}
                  </div>
                  <div
                    className={`text-[8px] font-extrabold text-amber-950 ${
                      isBn ? "" : "uppercase tracking-wider"
                    }`}
                  >
                    {pick(effectiveLocale, "(Break)", "(বিরতি)")}
                  </div>
                </th>

                {afternoonPeriods.map((slot) => (
                  <th
                    key={slot.number}
                    className="px-2 py-2.5 border-r border-slate-800 text-center min-w-[95px] lg:min-w-[110px] last:border-0"
                  >
                    <div className="font-black text-xs text-white">
                      {formatPeriodLabel(slot.number)}
                    </div>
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
                        <span
                          className={`text-xs ${
                            isBn ? "" : "uppercase tracking-wide"
                          }`}
                        >
                          {localizeDayName(effectiveLocale, day)}
                        </span>
                        {isToday && (
                          <span
                            className={`rounded bg-blue-600 text-white text-[9px] font-black px-1.5 py-0.5 animate-pulse ${
                              isBn ? "" : "uppercase tracking-wider"
                            }`}
                          >
                            {pick(effectiveLocale, "⭐ TODAY", "⭐ আজ")}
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
                                  {pick(effectiveLocale, "🏃 PT", "🏃 পিটি")}
                                </span>
                              )}
                              {isPractical && (
                                <span className="shrink-0 rounded bg-purple-100 text-purple-900 border border-purple-300 px-1 py-0.2 text-[9px] font-black">
                                  {pick(effectiveLocale, "🔬 Lab", "🔬 ল্যাব")}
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
                        <span
                          className={`text-[9px] font-extrabold ${
                            isBn ? "" : "uppercase tracking-tight"
                          }`}
                        >
                          {pick(effectiveLocale, "Recess", "বিরতি")}
                        </span>
                        <span className="text-[9px] text-amber-700 font-mono">
                          {pick(effectiveLocale, "30 Min", "৩০ মিনিট")}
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
                                  {pick(effectiveLocale, "🏃 PT", "🏃 পিটি")}
                                </span>
                              )}
                              {isPractical && (
                                <span className="shrink-0 rounded bg-purple-100 text-purple-900 border border-purple-300 px-1 py-0.2 text-[9px] font-black">
                                  {pick(effectiveLocale, "🔬 Lab", "🔬 ল্যাব")}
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
              {pick(effectiveLocale, "Blue Highlight: Today's Classes", "নীল রঙ: আজকের ক্লাস")}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-orange-400"></span>
              {pick(effectiveLocale, "🏃 PT: Physical Training", "🏃 পিটি: শারীরিক শিক্ষা (PT)")}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-purple-400"></span>
              {pick(effectiveLocale, "🔬 Lab: Practical Class", "🔬 ল্যাব: ব্যবহারিক ক্লাস")}
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              {pick(
                effectiveLocale,
                "☕ Recess: Tiffin Break (11:15–11:45 AM)",
                "☕ বিরতি: টিফিন বিরতি (11:15–11:45 AM)"
              )}
            </span>
          </div>

          <div className="font-medium text-gray-600">
            {pick(
              effectiveLocale,
              "🎉 Friday & Saturday are official weekly college holidays.",
              "🎉 শুক্রবার ও শনিবার কলেজের সরকারি সাপ্তাহিক ছুটি।"
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
