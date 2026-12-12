"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AnimatedCounter,
  AnimatedProgressBar,
  CircularProgressRing,
  StaggerReveal,
} from "@/components/student/motion/MotionPrimitives";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  formatLocaleNumber,
  localizeAttendanceStatus,
  localizeDayName,
  toBanglaDigits,
} from "@/lib/i18n/translations";

export interface AttendanceRecordItem {
  id: string;
  dateLabel: string;
  dayOfWeek: string;
  inTime: string;
  outTime: string;
  status: string;
  deviceId: string;
}

export interface StudentAttendanceViewData {
  presentDays: number;
  lateDays: number;
  absentDays: number;
  totalDays: number;
  percentage: number;
  records: AttendanceRecordItem[];
}

const statusColor: Record<string, string> = {
  present: "bg-emerald-100 text-emerald-800 border-emerald-200",
  late: "bg-amber-100 text-amber-800 border-amber-200",
  absent: "bg-rose-100 text-rose-800 border-rose-200",
  leave: "bg-blue-100 text-blue-800 border-blue-200",
};

const FILTERS = ["all", "present", "late", "absent"] as const;

export default function StudentAttendanceClient({
  attendance,
  rfidCardId,
}: {
  attendance: StudentAttendanceViewData | null;
  rfidCardId?: string | null;
}) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const { locale, pick } = useLanguage();

  const filteredRecords = useMemo(() => {
    if (!attendance) return [];
    if (filter === "all") return attendance.records;
    return attendance.records.filter((r) => r.status.toLowerCase() === filter);
  }, [attendance, filter]);

  if (!attendance) {
    return (
      <div className="space-y-5 w-full max-w-full">
        <StaggerReveal className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
              {pick("My Attendance Records", "আমার উপস্থিতির রেকর্ড")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {pick(
                "Complete campus gate check-in & departure history — Asia/Dhaka",
                "ক্যাম্পাস গেটে প্রবেশ ও প্রস্থানের সম্পূর্ণ ইতিহাস — বাংলাদেশ সময়"
              )}
            </p>
          </div>
          <Link
            href="/student/dashboard"
            prefetch={false}
            className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
          >
            {pick("← Dashboard", "← ড্যাশবোর্ড")}
          </Link>
        </StaggerReveal>

        <StaggerReveal
          delayMs={80}
          className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500 shadow-2xs"
        >
          <p className="text-4xl mb-3">📊</p>
          <p className="font-bold text-slate-900">
            {pick("No attendance data available", "কোনো উপস্থিতির তথ্য পাওয়া যায়নি")}
          </p>
          <p className="text-sm mt-1">
            {pick(
              "Your attendance records will appear here after your ID card is scanned at the campus gate.",
              "ক্যাম্পাস গেটে আপনার আইডি কার্ড স্ক্যান করার পর এখানে উপস্থিতির রেকর্ড দেখা যাবে।"
            )}
          </p>
        </StaggerReveal>
      </div>
    );
  }

  const isEligible = attendance.percentage >= 75;

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-full">
      {/* Header */}
      <StaggerReveal className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {pick("My Attendance Records", "আমার উপস্থিতির রেকর্ড")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pick(
              "Complete campus gate check-in & departure history — Bangladesh Standard Time (Asia/Dhaka)",
              "ক্যাম্পাস গেটে প্রবেশ ও প্রস্থানের সম্পূর্ণ ইতিহাস — বাংলাদেশ স্ট্যান্ডার্ড সময়"
            )}
          </p>
        </div>
        <Link
          href="/student/dashboard"
          prefetch={false}
          className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
        >
          {pick("← Back to Dashboard", "← ড্যাশবোর্ডে ফিরে যান")}
        </Link>
      </StaggerReveal>

      {/* Stat Cards with Counting Animations */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            key: "present",
            label: localizeAttendanceStatus(locale, "present"),
            value: attendance.presentDays,
            sub: pick("Days", "দিন"),
            style: "border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-white text-emerald-900",
          },
          {
            key: "late",
            label: localizeAttendanceStatus(locale, "late"),
            value: attendance.lateDays,
            sub: pick("Days", "দিন"),
            style: "border-amber-200/80 bg-gradient-to-br from-amber-50 to-white text-amber-900",
          },
          {
            key: "absent",
            label: localizeAttendanceStatus(locale, "absent"),
            value: attendance.absentDays,
            sub: pick("Days", "দিন"),
            style: "border-rose-200/80 bg-gradient-to-br from-rose-50 to-white text-rose-900",
          },
          {
            key: "rate",
            label: pick("Rate", "উপস্থিতির হার"),
            value: attendance.percentage,
            suffix: "%",
            sub: isEligible
              ? pick("Exam Eligible", "পরীক্ষার যোগ্য")
              : pick("Below 75%", "৭৫%-এর নিচে"),
            style: isEligible
              ? "border-blue-200/80 bg-gradient-to-br from-blue-50 to-white text-blue-900"
              : "border-red-200 bg-gradient-to-br from-red-50 to-white text-red-900",
          },
        ].map((card, i) => (
          <StaggerReveal key={card.key} delayMs={60 + i * 55}>
            <div className={`sp-card-interactive rounded-2xl border p-4 shadow-2xs ${card.style}`}>
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                {card.label}
              </div>
              <div className="mt-1.5 text-2xl sm:text-3xl font-black">
                <AnimatedCounter value={card.value} suffix={card.suffix || ""} />
              </div>
              <div className="text-xs opacity-75 font-semibold mt-0.5">{card.sub}</div>
            </div>
          </StaggerReveal>
        ))}
      </div>

      {/* Circular Ring + Linear Progress Eligibility Card */}
      <StaggerReveal
        delayMs={240}
        className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-4"
      >
        <CircularProgressRing
          percentage={attendance.percentage}
          size={86}
          strokeWidth={8}
          colorClass={isEligible ? "text-emerald-500" : "text-rose-500"}
          sublabel={pick("Score", "হার")}
        />
        <div className="flex-1 min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span className="text-slate-700">
              {pick(
                "Attendance Rate vs. 75% Exam Requirement",
                "উপস্থিতির হার বনাম ৭৫% পরীক্ষার আবশ্যকতা"
              )}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                isEligible
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                  : "bg-rose-50 text-rose-700 border border-rose-200"
              }`}
            >
              {formatLocaleNumber(locale, attendance.percentage)}%{" "}
              {isEligible ? pick("• Eligible", "• যোগ্য") : pick("• Low", "• কম")}
            </span>
          </div>
          <AnimatedProgressBar
            percentage={attendance.percentage}
            threshold={75}
            barClassName={
              isEligible
                ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                : "bg-gradient-to-r from-rose-500 to-orange-500"
            }
          />
          <p className="text-[11px] text-slate-500">
            {pick("Total College Days Recorded:", "মোট নথিভুক্ত কলেজ দিবস:")}{" "}
            <strong className="text-slate-800">
              {formatLocaleNumber(locale, attendance.totalDays)}
            </strong>
          </p>
        </div>
      </StaggerReveal>

      {/* Gate Info Banner */}
      <StaggerReveal
        delayMs={290}
        className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs text-indigo-950 flex items-start gap-3"
      >
        <span className="text-xl shrink-0">🪪</span>
        <div className="leading-relaxed">
          <span className="font-extrabold">
            {pick("Automated Campus Gate Attendance:", "স্বয়ংক্রিয় ক্যাম্পাস গেট উপস্থিতি:")}
          </span>{" "}
          {pick(
            "Tap your college ID card at Gate 01 to record attendance. All times are displayed in Bangladesh Standard Time (UTC+6, 12-hour format).",
            "উপস্থিতি নথিভুক্ত করতে গেট ০১-এ আপনার কলেজ আইডি কার্ড স্ক্যান করুন। সকল সময় বাংলাদেশ স্ট্যান্ডার্ড সময় (UTC+6, ১২-ঘণ্টা ফরম্যাট) অনুযায়ী দেখানো হয়েছে।"
          )}
          {rfidCardId && (
            <>
              {" "}
              {pick("Your card ID:", "আপনার কার্ড আইডি:")}{" "}
              <code className="font-mono font-bold bg-white/80 px-1.5 py-0.5 rounded border border-indigo-200">
                {rfidCardId}
              </code>
              .
            </>
          )}
        </div>
      </StaggerReveal>

      {/* Filterable History Table & Mobile Card Stack */}
      <StaggerReveal
        delayMs={340}
        className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden"
      >
        <div className="p-3.5 sm:p-4 border-b border-slate-200/80 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="font-extrabold text-sm text-slate-900">
              {pick(
                `Attendance History (${filteredRecords.length} records)`,
                `উপস্থিতির ইতিহাস (${toBanglaDigits(filteredRecords.length)}টি রেকর্ড)`
              )}
            </h3>
            <p className="text-[11px] text-slate-500">
              {pick("Filter by status below", "নিচে অবস্থা অনুযায়ী ফিল্টার করুন")}
            </p>
          </div>

          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar"
            role="tablist"
            aria-label="Filter attendance by status"
          >
            {FILTERS.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(f)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap ${
                    active
                      ? "bg-[#101f32] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {f === "all" ? pick("All", "সকল") : localizeAttendanceStatus(locale, f)}
                </button>
              );
            })}
          </div>
        </div>

        <div key={filter} className="profile-panel-switch">
          {/* Mobile Cards List (< sm) */}
          <div className="block sm:hidden divide-y divide-slate-100">
            {filteredRecords.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500">
                {filter === "all"
                  ? pick("No attendance records found.", "কোনো উপস্থিতির রেকর্ড পাওয়া যায়নি।")
                  : pick(
                      `No ${filter} attendance records found.`,
                      `কোনো ${localizeAttendanceStatus(locale, filter)} উপস্থিতির রেকর্ড পাওয়া যায়নি।`
                    )}
              </div>
            ) : (
              filteredRecords.map((r) => (
                <div key={r.id} className="p-3.5 space-y-1.5 hover:bg-slate-50/60 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-xs text-slate-900">
                        {r.dateLabel}
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium truncate">
                        ({localizeDayName(locale, r.dayOfWeek)})
                      </span>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                        statusColor[r.status] || "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {localizeAttendanceStatus(locale, r.status)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 font-mono">
                    <span>
                      🟢 {pick("In:", "প্রবেশ:")} <strong className="text-slate-900">{r.inTime}</strong>
                    </span>
                    <span>
                      🔴 {pick("Out:", "প্রস্থান:")} <strong className="text-slate-900">{r.outTime}</strong>
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (>= sm) */}
          <div className="hidden sm:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">{pick("Date", "তারিখ")}</th>
                  <th className="px-4 py-3">{pick("Day", "বার")}</th>
                  <th className="px-4 py-3">{pick("Check-In Time", "প্রবেশের সময়")}</th>
                  <th className="px-4 py-3">{pick("Check-Out", "প্রস্থান")}</th>
                  <th className="px-4 py-3">{pick("Status", "অবস্থা")}</th>
                  <th className="px-4 py-3">{pick("Gate", "গেট")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      {filter === "all"
                        ? pick("No attendance records found.", "কোনো উপস্থিতির রেকর্ড পাওয়া যায়নি।")
                        : pick(
                            `No ${filter} attendance records found.`,
                            `কোনো ${localizeAttendanceStatus(locale, filter)} উপস্থিতির রেকর্ড পাওয়া যায়নি।`
                          )}
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((r) => (
                    <tr key={r.id} className="hover:bg-blue-50/35 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{r.dateLabel}</td>
                      <td className="px-4 py-3 text-slate-600">{localizeDayName(locale, r.dayOfWeek)}</td>
                      <td className="px-4 py-3 font-mono text-slate-800">{r.inTime}</td>
                      <td className="px-4 py-3 font-mono text-slate-500">{r.outTime}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            statusColor[r.status] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {localizeAttendanceStatus(locale, r.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{r.deviceId}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </StaggerReveal>
    </div>
  );
}
