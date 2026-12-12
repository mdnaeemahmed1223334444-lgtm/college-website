"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AnimatedCounter,
  AnimatedProgressBar,
  CircularProgressRing,
  StaggerReveal,
} from "@/components/student/motion/MotionPrimitives";
import {
  AuroraBackground,
  BlurText,
  DecryptedText,
  Magnet,
  ShinyText,
  SpotlightCard,
  StarBorder,
} from "@/components/ui/reactbits";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  localizeAttendanceStatus,
  localizeDayName,
  localizeNoticeCategory,
  localizeStudyGroup,
  toBanglaDigits,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE, getDhakaDate } from "@/lib/utils/datetime";

export interface DashboardStudentInfo {
  fullName: string;
  banglaName?: string | null;
  studentCode: string;
  batchName?: string | null;
  studyGroup?: string | null;
  roll?: number | null;
  section?: string | null;
  photoUrl?: string | null;
  rfidCardId?: string | null;
}

export interface DashboardAttendance {
  presentDays: number;
  lateDays: number;
  absentDays: number;
  totalDays: number;
  percentage: number;
  recentLogs: Array<{
    id: string;
    date: string;
    day: string;
    inTime: string;
    outTime: string;
    status: string;
  }>;
}

export interface DashboardClassItem {
  id: string;
  subject: string;
  startTime: string;
  endTime: string;
  teacherName: string;
  isPT?: boolean;
  color?: string;
}

export interface DashboardNoticeItem {
  id: string;
  title: string;
  category?: string | null;
  publishedAt?: string | null;
  isUrgent?: boolean;
  isPinned?: boolean;
  content?: string | null;
  attachmentUrl?: string | null;
}

export interface DashboardExamItem {
  id: string;
  examName: string;
  subject: string;
  examDate: string;
  startTime: string;
  room?: string | null;
}

export interface DashboardResultSummary {
  latestExamName: string;
  percentage: number;
  avgGpa: number | null;
  subjectCount: number;
}

interface StudentDashboardClientProps {
  student: DashboardStudentInfo;
  todayLabel: string;
  todayDay: string;
  todayIso?: string;
  attendance: DashboardAttendance | null;
  todayClasses: DashboardClassItem[];
  recentNotices: DashboardNoticeItem[];
  upcomingExams: DashboardExamItem[];
  latestResult: DashboardResultSummary | null;
}

const QUICK_LINKS = [
  {
    href: "/student/attendance",
    label: "Attendance",
    labelBn: "উপস্থিতি",
    icon: "🪪",
    accent: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
    description: "Gate check-in & departure logs",
    descriptionBn: "গেট চেক-ইন ও প্রস্থানের রেকর্ড",
  },
  {
    href: "/student/class-routine",
    label: "Class Routine",
    labelBn: "ক্লাস রুটিন",
    icon: "📅",
    accent: "bg-blue-50 text-blue-700 ring-blue-200/70",
    description: "Weekly schedule & PDF download",
    descriptionBn: "সাপ্তাহিক সময়সূচী ও পিডিএফ ডাউনলোড",
  },
  {
    href: "/student/exam-schedule",
    label: "Exam Schedule",
    labelBn: "পরীক্ষার সময়সূচী",
    icon: "📝",
    accent: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
    description: "Upcoming exam dates & rooms",
    descriptionBn: "আসন্ন পরীক্ষার তারিখ ও কক্ষ নম্বর",
  },
  {
    href: "/student/results",
    label: "Exam Results",
    labelBn: "পরীক্ষার ফলাফল",
    icon: "🏆",
    accent: "bg-amber-50 text-amber-700 ring-amber-200/70",
    description: "Subject marks, grades & GPA",
    descriptionBn: "বিষয়ভিত্তিক নম্বর, গ্রেড ও জিপিএ",
  },
  {
    href: "/student/notices",
    label: "Notices",
    labelBn: "নোটিশ বোর্ড",
    icon: "📢",
    accent: "bg-rose-50 text-rose-700 ring-rose-200/70",
    description: "Official college announcements",
    descriptionBn: "কলেজের অফিসিয়াল ঘোষণা ও বিজ্ঞপ্তি",
  },
  {
    href: "/student/id-card",
    label: "Digital ID Card",
    labelBn: "ডিজিটাল আইডি কার্ড",
    icon: "🎓",
    accent: "bg-purple-50 text-purple-700 ring-purple-200/70",
    description: "Campus smart identity pass",
    descriptionBn: "ক্যাম্পাস স্মার্ট পরিচয়পত্র",
  },
];

function toDayIndex(isoYmd: string): number {
  const [y, m, d] = isoYmd.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / (1000 * 60 * 60 * 24));
}

function getDaysUntil(dateStr: string, todayIso: string, isBn: boolean): string {
  const trimmed = dateStr.trim();
  let targetIso: string;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    targetIso = trimmed;
  } else {
    const target = new Date(trimmed);
    if (Number.isNaN(target.getTime())) return isBn ? "আসন্ন" : "Upcoming";
    targetIso = getDhakaDate(target);
  }
  const diffDays = toDayIndex(targetIso) - toDayIndex(todayIso);
  if (diffDays === 0) return isBn ? "আজ" : "Today";
  if (diffDays === 1) return isBn ? "আগামীকাল" : "Tomorrow";
  if (diffDays > 1) return isBn ? `${toBanglaDigits(diffDays)} দিন বাকি` : `In ${diffDays}d`;
  return isBn ? "সম্পন্ন" : "Completed";
}

export default function StudentDashboardClient({
  student,
  todayLabel,
  todayDay,
  todayIso,
  attendance,
  todayClasses,
  recentNotices,
  upcomingExams,
  latestResult,
}: StudentDashboardClientProps) {
  const { locale, isBn, pick } = useLanguage();
  const [selectedNotice, setSelectedNotice] = useState<DashboardNoticeItem | null>(null);
  const resolvedTodayIso = todayIso || getDhakaDate();

  const firstName = student.fullName.split(" ")[0];
  const attendancePct = attendance ? Math.min(100, Math.max(0, attendance.percentage)) : 0;
  const isEligible = attendancePct >= 75;
  const localizedDay = localizeDayName(locale, todayDay);

  return (
    <div className="space-y-5 sm:space-y-7 w-full max-w-full">
      {/* ── ANIMATED WELCOME HEADER (BLURTEXT + STARBORDER CTA) ── */}
      <StaggerReveal delayMs={0} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {localizedDay} • {todayLabel}
            </span>
          </p>
          <BlurText
            as="h2"
            text={pick(`Welcome back, ${firstName}!`, `স্বাগতম, ${firstName}!`)}
            className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 mt-0.5"
          />
        </div>

        <div className="hidden sm:flex items-center gap-2.5">
          <Magnet>
            <Link
              href="/student/id-card"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 backdrop-blur-xs px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-white hover:border-indigo-300 shadow-2xs active:scale-95 transition-all"
            >
              🪪 {pick("Digital ID Card", "ডিজিটাল আইডি কার্ড")}
            </Link>
          </Magnet>
          <StarBorder glowColor="#c5a46d" radiusClass="rounded-xl">
            <Link
              href="/student/profile"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-[10.5px] bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1e293b] active:scale-95 transition-all"
            >
              <span>👤</span>
              <ShinyText text={pick("My Profile", "আমার প্রোফাইল")} tone="gold" className="font-extrabold" />
            </Link>
          </StarBorder>
        </div>
      </StaggerReveal>

      {/* ── AURORA MESH HERO IDENTITY BANNER ── */}
      <StaggerReveal delayMs={60}>
        <AuroraBackground
          variant="aurora"
          className="rounded-3xl p-4 sm:p-6 text-white shadow-xl shadow-indigo-950/15 border border-white/15"
        >
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            {/* Avatar + Name row on mobile */}
            <div className="flex items-center gap-3.5 sm:block shrink-0">
              <Link
                href="/student/profile"
                prefetch={false}
                className="group block shrink-0"
                aria-label="Open student profile"
              >
                {student.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={student.photoUrl}
                    alt={student.fullName}
                    loading="lazy"
                    className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-2 ring-[#c5a46d]/85 group-hover:ring-[#fff2cc] shadow-lg bg-white/10 transition-transform duration-300 group-hover:scale-105 shrink-0"
                  />
                ) : (
                  <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-white/15 ring-2 ring-[#c5a46d]/85 group-hover:ring-[#fff2cc] flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105 shrink-0">
                    <span className="text-2xl sm:text-3xl font-black text-[#dfc89f]">
                      {student.fullName.charAt(0).toUpperCase()}
                    </span>
                  </div>
                )}
              </Link>

              <div className="sm:hidden min-w-0 flex-1">
                <h3 className="text-base font-black text-white leading-tight truncate">
                  {student.fullName}
                </h3>
                {student.banglaName && (
                  <p className="text-sky-200 text-xs truncate mt-0.5">{student.banglaName}</p>
                )}
                <span className="inline-block mt-1.5 rounded-full bg-[#c5a46d]/25 border border-[#c5a46d]/40 px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#f3dfb6]">
                  <DecryptedText text={student.studentCode} />
                </span>
              </div>
            </div>

            {/* Info & Badges */}
            <div className="flex-1 min-w-0">
              <div className="hidden sm:flex items-center gap-2 mb-1">
                <ShinyText
                  text={pick("HRMDC VERIFIED STUDENT", "এইচআরএমডিসি যাচাইকৃত শিক্ষার্থী")}
                  tone="gold"
                  className={`text-[10px] font-black ${
                    isBn ? "tracking-normal" : "tracking-[0.2em] uppercase"
                  }`}
                />
              </div>
              <div className="hidden sm:block">
                <h3 className="text-xl font-black text-white truncate">{student.fullName}</h3>
                {student.banglaName && (
                  <p className="text-sky-200/90 text-sm">{student.banglaName}</p>
                )}
              </div>

              <div className="sm:mt-3 flex flex-wrap gap-2 text-[11px] sm:text-xs font-bold">
                <span className="hidden sm:inline-flex items-center gap-1.5 bg-white/12 backdrop-blur-xs rounded-full px-3 py-1 font-mono ring-1 ring-white/15">
                  <span>🪪</span>
                  <DecryptedText text={student.studentCode} />
                </span>
                {student.batchName && (
                  <span className="inline-flex items-center bg-white/12 backdrop-blur-xs rounded-full px-2.5 sm:px-3 py-1 ring-1 ring-white/10">
                    📚 {student.batchName}
                  </span>
                )}
                {student.studyGroup && (
                  <span className="inline-flex items-center bg-white/12 backdrop-blur-xs rounded-full px-2.5 sm:px-3 py-1 ring-1 ring-white/10">
                    🔬 {localizeStudyGroup(locale, student.studyGroup)}
                  </span>
                )}
                {student.roll != null && (
                  <span className="inline-flex items-center bg-white/12 backdrop-blur-xs rounded-full px-2.5 sm:px-3 py-1 ring-1 ring-white/10">
                    Roll #{student.roll}
                  </span>
                )}
                {student.section && (
                  <span className="inline-flex items-center bg-white/12 backdrop-blur-xs rounded-full px-2.5 sm:px-3 py-1 ring-1 ring-white/10">
                    Sec {student.section}
                  </span>
                )}
              </div>

              {/* Mobile Action Row */}
              <div className="mt-3.5 grid grid-cols-2 gap-2 sm:hidden">
                <Link
                  href="/student/id-card"
                  prefetch={false}
                  className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white active:scale-95 transition-all"
                >
                  🪪 {pick("View ID Card", "আইডি কার্ড")}
                </Link>
                <Link
                  href="/student/profile"
                  prefetch={false}
                  className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#c5a46d] text-[#0f172a] text-xs font-extrabold active:scale-95 transition-all"
                >
                  👤 {pick("My Profile", "আমার প্রোফাইল")}
                </Link>
              </div>
            </div>
          </div>
        </AuroraBackground>
      </StaggerReveal>

      {/* ── ATTENDANCE & ACADEMIC STATS WITH ANIMATED COUNTERS + CIRCULAR RING ── */}
      {attendance && (
        <section className="space-y-3">
          <StaggerReveal delayMs={110} className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
              {pick("Attendance & Eligibility Overview", "উপস্থিতি ও পরীক্ষার যোগ্যতা")}
            </h3>
            <Link
              href="/student/attendance"
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors"
            >
              <span>{pick("Full History", "সম্পূর্ণ ইতিহাস")}</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </StaggerReveal>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {[
              {
                key: "present",
                label: pick("Present", "উপস্থিত"),
                value: attendance.presentDays,
                unit: pick("Days", "দিন"),
                icon: "✅",
                spotlight: "rgba(16, 185, 129, 0.2)",
                color: "border-emerald-200/80 bg-white/95 text-emerald-950",
              },
              {
                key: "late",
                label: pick("Late", "বিলম্বে উপস্থিত"),
                value: attendance.lateDays,
                unit: pick("Days", "দিন"),
                icon: "⏰",
                spotlight: "rgba(245, 158, 11, 0.2)",
                color: "border-amber-200/80 bg-white/95 text-amber-950",
              },
              {
                key: "absent",
                label: pick("Absent", "অনুপস্থিত"),
                value: attendance.absentDays,
                unit: pick("Days", "দিন"),
                icon: "❌",
                spotlight: "rgba(244, 63, 94, 0.18)",
                color: "border-rose-200/80 bg-white/95 text-rose-950",
              },
              {
                key: "rate",
                label: pick("Attendance Rate", "উপস্থিতির হার"),
                value: attendance.percentage,
                unit: "%",
                icon: isEligible ? "📊" : "⚠️",
                spotlight: isEligible ? "rgba(59, 130, 246, 0.2)" : "rgba(239, 68, 68, 0.2)",
                color: isEligible
                  ? "border-blue-200/80 bg-white/95 text-blue-950"
                  : "border-red-200 bg-white/95 text-red-950",
              },
            ].map((stat, idx) => (
              <StaggerReveal key={stat.key} delayMs={140 + idx * 60}>
                <SpotlightCard
                  spotlightColor={stat.spotlight}
                  className={`sp-card-interactive rounded-2xl border p-3.5 sm:p-5 shadow-2xs ${stat.color}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-2 sm:mb-3">
                    <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-75 truncate">
                      {stat.label}
                    </span>
                    <span className="text-lg sm:text-2xl shrink-0 leading-none">{stat.icon}</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <AnimatedCounter
                      value={stat.value}
                      className="text-2xl sm:text-3xl font-black tracking-tight"
                    />
                    <span className="text-xs sm:text-sm font-bold opacity-70">{stat.unit}</span>
                  </div>
                </SpotlightCard>
              </StaggerReveal>
            ))}
          </div>

          {/* Interactive Circular Progress + Linear Eligibility Bar + Academic Snapshot */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <StaggerReveal
              delayMs={260}
              className="lg:col-span-2 sp-card-interactive rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-4"
            >
              <div className="flex items-center gap-4">
                <CircularProgressRing
                  percentage={attendancePct}
                  size={84}
                  strokeWidth={8}
                  colorClass={isEligible ? "text-emerald-500" : "text-rose-500"}
                  sublabel={pick("Rate", "হার")}
                />
                <div className="sm:hidden">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      isEligible
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isEligible ? pick("✓ Exam Eligible", "✓ পরীক্ষার যোগ্য") : pick("⚠ Below 75%", "⚠ ৭৫%-এর নিচে")}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    {pick(
                      `${attendance.totalDays} total working days logged`,
                      `মোট ${toBanglaDigits(attendance.totalDays)} কার্যদিবস সংরক্ষিত`
                    )}
                  </p>
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="hidden sm:flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      {pick("Exam Eligibility Progress", "পরীক্ষার যোগ্যতার অগ্রগতি")}
                    </p>
                    <p className="text-xs text-slate-500">
                      {pick(
                        `Minimum 75% attendance required • ${attendance.totalDays} total college days`,
                        `ন্যূনতম ৭৫% উপস্থিতি আবশ্যক • মোট ${toBanglaDigits(attendance.totalDays)} কলেজ দিবস`
                      )}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
                      isEligible
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isEligible ? pick("✓ Eligible", "✓ যোগ্য") : pick("⚠ Action Needed", "⚠ মনোযোগ প্রয়োজন")}
                  </span>
                </div>

                <AnimatedProgressBar
                  percentage={attendancePct}
                  threshold={75}
                  barClassName={
                    isEligible
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                      : "bg-gradient-to-r from-rose-500 to-orange-500"
                  }
                />

                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                  <span>{pick("0%", "০%")}</span>
                  <span className="text-slate-700 font-bold">
                    {pick("75% Threshold", "৭৫% ন্যূনতম সীমা")}
                  </span>
                  <span>{pick("100%", "১০০%")}</span>
                </div>
              </div>
            </StaggerReveal>

            {/* Academic Performance Highlight Card */}
            <StaggerReveal delayMs={320}>
              <Link
                href="/student/results"
                prefetch={false}
                className="sp-card-interactive group flex flex-col justify-between h-full rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-white to-amber-50/40 p-4 sm:p-5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    {pick("Academic Snapshot", "একাডেমিক সারসংক্ষেপ")}
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100/80 text-base transition-transform duration-200 group-hover:scale-110">
                    🏆
                  </span>
                </div>

                {latestResult ? (
                  <div className="mt-3 space-y-2.5">
                    <p className="text-sm font-extrabold text-slate-900 truncate">
                      {latestResult.latestExamName}
                    </p>
                    <div className="flex items-baseline gap-3">
                      {latestResult.avgGpa != null && (
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-400 block">
                            GPA
                          </span>
                          <AnimatedCounter
                            value={latestResult.avgGpa}
                            decimals={2}
                            localizeDigits={false}
                            className="text-2xl font-black text-emerald-700"
                          />
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          {pick("Overall Score", "মোট নম্বর (%)")}
                        </span>
                        <AnimatedCounter
                          value={latestResult.percentage}
                          suffix="%"
                          localizeDigits={false}
                          className="text-2xl font-black text-blue-700"
                        />
                      </div>
                    </div>
                    <AnimatedProgressBar
                      percentage={latestResult.percentage}
                      heightClassName="h-1.5"
                      barClassName="bg-gradient-to-r from-[#101f32] via-blue-600 to-amber-500"
                    />
                  </div>
                ) : (
                  <div className="mt-3">
                    <p className="text-sm font-bold text-slate-800">
                      {pick("Marksheet Ready", "মার্কশিট প্রস্তুত")}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {pick(
                        "Published exam grades and GPA trends appear here automatically.",
                        "প্রকাশিত পরীক্ষার গ্রেড ও জিপিএ স্বয়ংক্রিয়ভাবে এখানে প্রদর্শিত হবে।"
                      )}
                    </p>
                  </div>
                )}

                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                  <span>{pick("View Results", "ফলাফল দেখুন")}</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-1">→</span>
                </span>
              </Link>
            </StaggerReveal>
          </div>
        </section>
      )}

      {/* ── TODAY'S CLASSES — SWIPEABLE ON PHONES, RESPONSIVE GRID ON TABLET/PC ── */}
      <section className="space-y-3">
        <StaggerReveal delayMs={340} className="flex items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span>📅</span> {pick("Today's Classes —", "আজকের ক্লাস —")}{" "}
            <span className="text-blue-700">{localizedDay}</span>
          </h3>
          <Link
            href="/student/class-routine"
            prefetch={false}
            className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 shrink-0 transition-colors"
          >
            <span>{pick("Full Routine", "সম্পূর্ণ রুটিন")}</span>
            <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
          </Link>
        </StaggerReveal>

        {todayClasses.length === 0 ? (
          <StaggerReveal
            delayMs={380}
            className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs sm:text-sm text-slate-500 shadow-2xs"
          >
            {["Friday", "Saturday"].includes(todayDay) ? (
              <p className="font-semibold text-slate-700">
                🎉{" "}
                {pick(
                  "Today is a weekend off-day. Enjoy your break and stay prepared!",
                  "আজ সাপ্তাহিক ছুটি। বিশ্রাম নিন এবং আগামী ক্লাসের জন্য প্রস্তুত থাকুন!"
                )}
              </p>
            ) : (
              <p>{pick("No classes scheduled for today.", "আজকের জন্য কোনো ক্লাস নির্ধারিত নেই।")}</p>
            )}
          </StaggerReveal>
        ) : (
          <>
            <p className="text-[11px] text-slate-400 sm:hidden -mt-1.5">
              {pick(
                `Swipe left/right to browse all ${todayClasses.length} periods →`,
                `সবগুলো ${toBanglaDigits(todayClasses.length)}টি ক্লাস দেখতে ডানে-বামে সোয়াইপ করুন →`
              )}
            </p>
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 -mx-3.5 px-3.5 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3">
              {todayClasses.map((c, i) => (
                <div
                  key={c.id}
                  style={{
                    animationDelay: `${360 + Math.min(i, 6) * 45}ms`,
                    ...(c.color ? { borderTopColor: c.color, borderTopWidth: 3 } : {}),
                  }}
                  className="sp-enter sp-card-interactive snap-start shrink-0 w-[78vw] max-w-[280px] sm:w-auto sm:max-w-none rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 font-mono font-bold">
                    <span>
                      {c.startTime} – {c.endTime}
                    </span>
                    <span className="rounded-md bg-blue-50 border border-blue-200/80 px-2 py-0.5 text-[10px] font-black text-blue-700">
                      P{i + 1}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 truncate">{c.subject}</h4>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-slate-500 truncate">{c.teacherName}</span>
                    {c.isPT && (
                      <span className="rounded-full bg-orange-100 text-orange-800 border border-orange-200 px-2 py-0.5 text-[10px] font-bold shrink-0">
                        🏃 PT
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* ── RECENT NOTICES & UPCOMING EXAMINATIONS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Notices Card */}
        <StaggerReveal
          delayMs={420}
          className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col"
        >
          <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>📢</span> {pick("Recent Notices", "সাম্প্রতিক নোটিশ")}
            </h3>
            <Link
              href="/student/notices"
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              <span>{pick("View All", "সব দেখুন")}</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2.5 flex-1">
            {recentNotices.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                {pick("No recent notices published yet.", "এখনও কোনো সাম্প্রতিক নোটিশ প্রকাশিত হয়নি।")}
              </div>
            ) : (
              recentNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => setSelectedNotice(n)}
                  className="sp-card-interactive w-full text-left rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white p-3.5 cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {n.isUrgent && (
                        <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                          🚨 {pick("Urgent", "জরুরি")}
                        </span>
                      )}
                      {n.category && (
                        <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 px-2 py-0.5 text-[10px] font-bold">
                          {localizeNoticeCategory(locale, n.category)}
                        </span>
                      )}
                    </div>
                    {n.publishedAt && (
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {new Date(n.publishedAt).toLocaleDateString("en-GB", {
                          timeZone: DHAKA_TIMEZONE,
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-2 leading-snug">
                    {n.title}
                  </p>
                </button>
              ))
            )}
          </div>
        </StaggerReveal>

        {/* Upcoming Exams & Recent Gate Activity Card */}
        <StaggerReveal
          delayMs={480}
          className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col"
        >
          <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>{upcomingExams.length > 0 ? "📝" : "🕒"}</span>
              <span>
                {upcomingExams.length > 0
                  ? pick("Upcoming Examinations", "আসন্ন পরীক্ষাসমূহ")
                  : pick("Recent Gate Activity", "সাম্প্রতিক গেট উপস্থিতি")}
              </span>
            </h3>
            <Link
              href={upcomingExams.length > 0 ? "/student/exam-schedule" : "/student/attendance"}
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              <span>
                {upcomingExams.length > 0
                  ? pick("Full Schedule", "সম্পূর্ণ সময়সূচী")
                  : pick("All Logs", "সব রেকর্ড")}
              </span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2.5 flex-1">
            {upcomingExams.length > 0 ? (
              upcomingExams.map((ex) => (
                <div
                  key={ex.id}
                  className="sp-card-interactive rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      {ex.subject}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {ex.examName} • {ex.startTime}
                      {ex.room ? ` • ${pick("Room", "কক্ষ")} ${ex.room}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-extrabold text-indigo-800 font-mono">
                    {getDaysUntil(ex.examDate, resolvedTodayIso, isBn)}
                  </span>
                </div>
              ))
            ) : attendance && attendance.recentLogs.length > 0 ? (
              attendance.recentLogs.slice(0, 3).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-bold text-slate-900">
                      {log.date}{" "}
                      <span className="font-sans font-medium text-slate-500">
                        ({localizeDayName(locale, log.day)})
                      </span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      {pick("In", "প্রবেশ")}: <strong className="text-slate-800">{log.inTime}</strong> •{" "}
                      {pick("Out", "প্রস্থান")}: <strong className="text-slate-800">{log.outTime}</strong>
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                      log.status === "present"
                        ? "bg-emerald-100 text-emerald-800"
                        : log.status === "late"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {localizeAttendanceStatus(locale, log.status)}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                {pick(
                  "No upcoming exams or recent gate activity recorded yet.",
                  "কোনো আসন্ন পরীক্ষা বা সাম্প্রতিক গেট রেকর্ড পাওয়া যায়নি।"
                )}
              </div>
            )}
          </div>
        </StaggerReveal>
      </div>

      {/* ── QUICK ACCESS APP GRID ── */}
      <section className="space-y-3">
        <StaggerReveal delayMs={500}>
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
            {pick("Quick Access", "দ্রুত সেবা")}
          </h3>
        </StaggerReveal>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-3">
          {QUICK_LINKS.map((q, idx) => (
            <StaggerReveal key={q.href} delayMs={520 + idx * 45}>
              <SpotlightCard
                spotlightColor="rgba(79, 70, 229, 0.14)"
                className="sp-card-interactive rounded-2xl border border-slate-200/90 bg-white/95 shadow-2xs h-full"
              >
                <Link
                  href={q.href}
                  prefetch={false}
                  className="group flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3.5 h-full p-3.5 sm:p-4"
                >
                  <span
                    className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl text-xl ring-1 transition-transform duration-250 group-hover:scale-110 group-hover:-rotate-3 ${q.accent}`}
                  >
                    {q.icon}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-indigo-700 transition-colors leading-snug">
                      {isBn ? q.labelBn : q.label}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {isBn ? q.descriptionBn : q.description}
                    </p>
                  </div>
                </Link>
              </SpotlightCard>
            </StaggerReveal>
          ))}
        </div>
      </section>

      {/* ── SMART CARD STATUS BANNER ── */}
      {student.rfidCardId && (
        <StaggerReveal delayMs={620}>
          <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/80 to-blue-50/60 p-4 text-xs text-indigo-950 flex items-start gap-3 shadow-2xs">
            <span className="text-xl shrink-0">🪪</span>
            <div className="min-w-0 leading-relaxed">
              <span className="font-extrabold">
                {pick("Smart RFID Card Active:", "স্মার্ট আরএফআইডি কার্ড সক্রিয়:")}
              </span>{" "}
              {pick("Card ID", "কার্ড আইডি")}{" "}
              <code className="font-mono font-bold bg-white/80 px-1.5 py-0.5 rounded border border-indigo-200 break-all">
                {student.rfidCardId}
              </code>{" "}
              {pick(
                "is linked to your account. Tap at Gate 01 to record attendance automatically.",
                "আপনার অ্যাকাউন্টের সাথে যুক্ত। স্বয়ংক্রিয় উপস্থিতির জন্য গেট ০১-এ কার্ড ট্যাপ করুন।"
              )}
            </div>
          </div>
        </StaggerReveal>
      )}

      {/* ── INTERACTIVE NOTICE PREVIEW MODAL ── */}
      {selectedNotice && (
        <div
          className="sp-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-4"
          onClick={() => setSelectedNotice(null)}
          role="dialog"
          aria-modal="true"
          aria-label={selectedNotice.title}
        >
          <div
            className="sp-modal-in w-full max-w-lg max-h-[82dvh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#101f32] to-[#1d3b66] px-5 py-4 text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  {selectedNotice.isUrgent && (
                    <span className="rounded-full bg-rose-500/90 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      {pick("Urgent", "জরুরি")}
                    </span>
                  )}
                  {selectedNotice.category && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                      {localizeNoticeCategory(locale, selectedNotice.category)}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold leading-snug">
                  {selectedNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                aria-label="Close notice"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white active:scale-90 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {selectedNotice.publishedAt && (
                <p className="text-xs font-semibold text-slate-400">
                  {pick("Published:", "প্রকাশিত:")}{" "}
                  {new Date(selectedNotice.publishedAt).toLocaleDateString("en-GB", {
                    timeZone: DHAKA_TIMEZONE,
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              )}

              {selectedNotice.content ? (
                <div
                  className="text-sm text-slate-700 prose prose-sm max-w-none leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: selectedNotice.content }}
                />
              ) : (
                <p className="text-sm text-slate-600">
                  {pick(
                    "Open the Notices page for full official details.",
                    "সম্পূর্ণ অফিসিয়াল বিবরণের জন্য নোটিশ পেজ দেখুন।"
                  )}
                </p>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                {selectedNotice.attachmentUrl ? (
                  <a
                    href={selectedNotice.attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-95 transition"
                  >
                    📎 {pick("Download Attachment", "সংযুক্তি ডাউনলোড")}
                  </a>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="h-10 px-4 rounded-xl bg-[#101f32] text-white text-xs font-bold hover:bg-[#1a3354] active:scale-95 transition cursor-pointer"
                >
                  {pick("Close", "বন্ধ করুন")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
