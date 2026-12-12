"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AnimatedCounter,
  AnimatedProgressBar,
  CircularProgressRing,
  StaggerReveal,
} from "@/components/student/motion/MotionPrimitives";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { localizeStudyGroup, toBanglaDigits } from "@/lib/i18n/translations";

export interface ResultSubjectRow {
  id: string;
  subject: string;
  obtainedMarks: number | null;
  totalMarks: number;
  grade?: string | null;
  gpa?: number | null;
}

export interface ExamResultGroup {
  examName: string;
  totalObtained: number;
  totalPossible: number;
  percentage: number;
  avgGpa: number | null;
  items: ResultSubjectRow[];
}

function gradeColor(grade?: string | null) {
  switch (grade) {
    case "A+":
      return "bg-emerald-100 text-emerald-800 border-emerald-300";
    case "A":
      return "bg-green-100 text-green-800 border-green-300";
    case "A-":
      return "bg-teal-100 text-teal-800 border-teal-300";
    case "B":
      return "bg-blue-100 text-blue-800 border-blue-300";
    case "C":
      return "bg-amber-100 text-amber-800 border-amber-300";
    case "D":
      return "bg-orange-100 text-orange-800 border-orange-300";
    case "F":
      return "bg-rose-100 text-rose-800 border-rose-300";
    default:
      return "bg-slate-100 text-slate-800 border-slate-300";
  }
}

export default function StudentResultsClient({
  studentName,
  studentCode,
  batchName,
  studyGroup,
  groups,
}: {
  studentName: string;
  studentCode: string;
  batchName?: string | null;
  studyGroup?: string | null;
  groups: ExamResultGroup[];
}) {
  const [selectedExam, setSelectedExam] = useState<string>("all");
  const { locale, pick } = useLanguage();

  const visibleGroups =
    selectedExam === "all" ? groups : groups.filter((g) => g.examName === selectedExam);

  return (
    <div className="space-y-5 sm:space-y-6 max-w-4xl w-full">
      {/* Header */}
      <StaggerReveal className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {pick("Examination Results", "পরীক্ষার ফলাফল")}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pick("Official academic performance for", "অফিসিয়াল একাডেমিক ফলাফল:")}{" "}
            <strong>{studentName}</strong> (ID:{" "}
            <span className="font-mono text-blue-700 font-bold">{studentCode}</span>)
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

      {groups.length === 0 ? (
        <StaggerReveal
          delayMs={80}
          className="rounded-2xl border border-slate-200 bg-white p-10 sm:p-12 text-center shadow-2xs"
        >
          <p className="text-5xl mb-4">🏆</p>
          <h2 className="text-lg font-extrabold text-slate-900">
            {pick("No Published Results Found", "কোনো প্রকাশিত ফলাফল পাওয়া যায়নি")}
          </h2>
          <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto">
            {pick(
              "Your examination marks have not been published yet. Once the examination cell verifies and publishes the grades, they will appear here automatically.",
              "আপনার পরীক্ষার ফলাফল এখনো প্রকাশিত হয়নি। পরীক্ষা নিয়ন্ত্রক শাখা নম্বর প্রকাশ করলে তা স্বয়ংক্রিয়ভাবে এখানে প্রদর্শিত হবে।"
            )}
          </p>
          <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-50 border border-blue-200 px-4 py-2 text-xs font-semibold text-blue-800">
            ℹ️{" "}
            {pick(
              "Inquiries regarding examination marks can be directed to the Academic Office.",
              "পরীক্ষার নম্বর সংক্রান্ত যেকোনো তথ্যের জন্য একাডেমিক অফিসে যোগাযোগ করুন।"
            )}
          </div>
        </StaggerReveal>
      ) : (
        <>
          {/* Exam Filter Tabs when > 1 exam */}
          {groups.length > 1 && (
            <StaggerReveal
              delayMs={60}
              className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-white border border-slate-200/90 p-1.5 shadow-2xs"
            >
              <button
                type="button"
                onClick={() => setSelectedExam("all")}
                className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                  selectedExam === "all"
                    ? "bg-[#101f32] text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {pick(
                  `All Exams (${groups.length})`,
                  `সকল পরীক্ষা (${toBanglaDigits(groups.length)})`
                )}
              </button>
              {groups.map((g) => (
                <button
                  key={g.examName}
                  type="button"
                  onClick={() => setSelectedExam(g.examName)}
                  className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                    selectedExam === g.examName
                      ? "bg-[#101f32] text-white shadow-xs"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {g.examName}
                </button>
              ))}
            </StaggerReveal>
          )}

          {/* Exam Cards */}
          <div key={selectedExam} className="profile-panel-switch space-y-6">
            {visibleGroups.map((group, gIdx) => (
              <StaggerReveal
                key={group.examName}
                delayMs={80 + gIdx * 80}
                className="rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xs"
              >
                {/* Banner with Circular Score Ring & Counting Stats */}
                <div className="profile-hero-sheen bg-gradient-to-r from-[#101f32] via-[#1b365d] to-indigo-800 p-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-black text-white leading-snug">
                      {group.examName}
                    </h2>
                    <p className="text-xs text-blue-200 mt-0.5">
                      {batchName} • {localizeStudyGroup(locale, studyGroup) || studyGroup?.replace("_", " ").toUpperCase()} •{" "}
                      {pick(
                        `${group.items.length} Subjects`,
                        `${toBanglaDigits(group.items.length)}টি বিষয়`
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="bg-white/15 backdrop-blur-xs rounded-xl px-3.5 py-2 text-center ring-1 ring-white/15">
                      <div className="text-[10px] font-bold uppercase opacity-75">
                        {pick("Total Score", "মোট নম্বর")}
                      </div>
                      <div className="text-sm sm:text-base font-black font-mono">
                        <AnimatedCounter value={group.totalObtained} localizeDigits={false} /> /{" "}
                        {group.totalPossible}
                      </div>
                    </div>

                    {group.avgGpa != null && (
                      <div className="bg-emerald-400/20 backdrop-blur-xs rounded-xl px-3.5 py-2 text-center ring-1 ring-emerald-300/35">
                        <div className="text-[10px] font-bold uppercase text-emerald-100">
                          {pick("GPA", "জিপিএ")}
                        </div>
                        <div className="text-sm sm:text-base font-black font-mono text-white">
                          <AnimatedCounter
                            value={group.avgGpa}
                            decimals={2}
                            localizeDigits={false}
                          />
                        </div>
                      </div>
                    )}

                    <div className="bg-white rounded-2xl p-1.5 shadow-sm">
                      <CircularProgressRing
                        percentage={group.percentage}
                        size={56}
                        strokeWidth={6}
                        colorClass={group.percentage >= 60 ? "text-emerald-500" : "text-amber-500"}
                        localizeDigits={false}
                      />
                    </div>
                  </div>
                </div>

                {/* Mobile Subject Cards (< sm) */}
                <div className="block sm:hidden divide-y divide-slate-100">
                  {group.items.map((row) => {
                    const subPct =
                      row.obtainedMarks != null && row.totalMarks > 0
                        ? Math.round((row.obtainedMarks / row.totalMarks) * 100)
                        : 0;
                    return (
                      <div key={row.id} className="p-4 space-y-2 hover:bg-slate-50/50">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-extrabold text-xs text-slate-900 leading-tight">
                            {row.subject}
                          </span>
                          {row.grade && (
                            <span
                              className={`shrink-0 inline-flex items-center rounded-lg border px-2 py-0.5 font-black text-xs ${gradeColor(
                                row.grade
                              )}`}
                            >
                              {row.grade}
                            </span>
                          )}
                        </div>
                        <AnimatedProgressBar
                          percentage={subPct}
                          heightClassName="h-1.5"
                          barClassName="bg-gradient-to-r from-[#101f32] via-blue-600 to-indigo-500"
                        />
                        <div className="flex items-center justify-between text-xs text-slate-600 font-mono">
                          <span>
                            {pick("Marks:", "নম্বর:")}{" "}
                            <strong className="text-blue-700">{row.obtainedMarks ?? "—"}</strong> /{" "}
                            {row.totalMarks}
                          </span>
                          <span>
                            {pick("GPA:", "জিপিএ:")} <strong className="text-slate-900">{row.gpa ?? "—"}</strong>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Subject Table (>= sm) */}
                <div className="hidden sm:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                      <tr>
                        <th className="px-5 py-3">{pick("Subject", "বিষয়")}</th>
                        <th className="px-5 py-3">{pick("Performance", "অগ্রগতি")}</th>
                        <th className="px-5 py-3">{pick("Obtained / Total", "প্রাপ্ত / মোট")}</th>
                        <th className="px-5 py-3">{pick("Grade", "গ্রেড")}</th>
                        <th className="px-5 py-3">{pick("GPA", "জিপিএ")}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {group.items.map((row) => {
                        const subPct =
                          row.obtainedMarks != null && row.totalMarks > 0
                            ? Math.round((row.obtainedMarks / row.totalMarks) * 100)
                            : 0;
                        return (
                          <tr key={row.id} className="hover:bg-blue-50/35 transition-colors">
                            <td className="px-5 py-3.5 font-bold text-slate-900">{row.subject}</td>
                            <td className="px-5 py-3.5 w-44">
                              <AnimatedProgressBar
                                percentage={subPct}
                                heightClassName="h-2"
                                barClassName="bg-gradient-to-r from-[#101f32] via-blue-600 to-indigo-500"
                              />
                            </td>
                            <td className="px-5 py-3.5 font-mono">
                              <strong className="text-blue-700">{row.obtainedMarks ?? "—"}</strong>{" "}
                              <span className="text-slate-400">/ {row.totalMarks}</span>
                            </td>
                            <td className="px-5 py-3.5">
                              {row.grade ? (
                                <span
                                  className={`inline-flex items-center rounded-md border px-2 py-0.5 font-bold text-xs ${gradeColor(
                                    row.grade
                                  )}`}
                                >
                                  {row.grade}
                                </span>
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-5 py-3.5 font-mono font-bold text-slate-900">
                              {row.gpa ?? "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </StaggerReveal>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
