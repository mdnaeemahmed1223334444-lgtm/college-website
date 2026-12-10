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
  attendance: DashboardAttendance | null;
  todayClasses: DashboardClassItem[];
  recentNotices: DashboardNoticeItem[];
  upcomingExams: DashboardExamItem[];
  latestResult: DashboardResultSummary | null;
}

const studyGroupLabel: Record<string, string> = {
  science: "Science",
  business_studies: "Business Studies",
  humanities: "Humanities",
};

const QUICK_LINKS = [
  {
    href: "/student/attendance",
    label: "Attendance",
    icon: "🪪",
    accent: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
    description: "Gate check-in & departure logs",
  },
  {
    href: "/student/class-routine",
    label: "Class Routine",
    icon: "📅",
    accent: "bg-blue-50 text-blue-700 ring-blue-200/70",
    description: "Weekly schedule & PDF download",
  },
  {
    href: "/student/exam-schedule",
    label: "Exam Schedule",
    icon: "📝",
    accent: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
    description: "Upcoming exam dates & rooms",
  },
  {
    href: "/student/results",
    label: "Exam Results",
    icon: "🏆",
    accent: "bg-amber-50 text-amber-700 ring-amber-200/70",
    description: "Subject marks, grades & GPA",
  },
  {
    href: "/student/notices",
    label: "Notices",
    icon: "📢",
    accent: "bg-rose-50 text-rose-700 ring-rose-200/70",
    description: "Official college announcements",
  },
  {
    href: "/student/id-card",
    label: "Digital ID Card",
    icon: "🎓",
    accent: "bg-purple-50 text-purple-700 ring-purple-200/70",
    description: "Campus smart identity pass",
  },
];

function getDaysUntil(dateStr: string): string {
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return "Upcoming";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const diffDays = Math.round((startOfTarget - startOfToday) / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Tomorrow";
  if (diffDays > 1) return `In ${diffDays}d`;
  return "Completed";
}

export default function StudentDashboardClient({
  student,
  todayLabel,
  todayDay,
  attendance,
  todayClasses,
  recentNotices,
  upcomingExams,
  latestResult,
}: StudentDashboardClientProps) {
  const [selectedNotice, setSelectedNotice] = useState<DashboardNoticeItem | null>(null);

  const firstName = student.fullName.split(" ")[0];
  const attendancePct = attendance ? Math.min(100, Math.max(0, attendance.percentage)) : 0;
  const isEligible = attendancePct >= 75;

  return (
    <div className="space-y-5 sm:space-y-7 w-full max-w-full">
      {/* ── ANIMATED WELCOME HEADER (BLURTEXT + STARBORDER CTA) ── */}
      <StaggerReveal delayMs={0} className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-indigo-700">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>
              {todayDay} • {todayLabel}
            </span>
          </p>
          <BlurText
            as="h2"
            text={`Welcome back, ${firstName}!`}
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
              🪪 Digital ID Card
            </Link>
          </Magnet>
          <StarBorder glowColor="#c5a46d" radiusClass="rounded-xl">
            <Link
              href="/student/profile"
              prefetch={false}
              className="inline-flex items-center gap-1.5 rounded-[10.5px] bg-[#0f172a] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1e293b] active:scale-95 transition-all"
            >
              <span>👤</span>
              <ShinyText text="My Profile" tone="gold" className="font-extrabold" />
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
                  text="HRMDC VERIFIED STUDENT"
                  tone="gold"
                  className="text-[10px] font-black tracking-[0.2em] uppercase"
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
                    🔬 {studyGroupLabel[student.studyGroup] || student.studyGroup}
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
                  🪪 View ID Card
                </Link>
                <Link
                  href="/student/profile"
                  prefetch={false}
                  className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#c5a46d] text-[#0f172a] text-xs font-extrabold active:scale-95 transition-all"
                >
                  👤 My Profile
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
              Attendance &amp; Eligibility Overview
            </h3>
            <Link
              href="/student/attendance"
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 transition-colors"
            >
              <span>Full History</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </StaggerReveal>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            {[
              {
                label: "Present",
                value: attendance.presentDays,
                unit: "Days",
                icon: "✅",
                spotlight: "rgba(16, 185, 129, 0.2)",
                color: "border-emerald-200/80 bg-white/95 text-emerald-950",
              },
              {
                label: "Late",
                value: attendance.lateDays,
                unit: "Days",
                icon: "⏰",
                spotlight: "rgba(245, 158, 11, 0.2)",
                color: "border-amber-200/80 bg-white/95 text-amber-950",
              },
              {
                label: "Absent",
                value: attendance.absentDays,
                unit: "Days",
                icon: "❌",
                spotlight: "rgba(244, 63, 94, 0.18)",
                color: "border-rose-200/80 bg-white/95 text-rose-950",
              },
              {
                label: "Attendance Rate",
                value: attendance.percentage,
                unit: "%",
                icon: isEligible ? "📊" : "⚠️",
                spotlight: isEligible ? "rgba(59, 130, 246, 0.2)" : "rgba(239, 68, 68, 0.2)",
                color: isEligible
                  ? "border-blue-200/80 bg-white/95 text-blue-950"
                  : "border-red-200 bg-white/95 text-red-950",
              },
            ].map((stat, idx) => (
              <StaggerReveal key={stat.label} delayMs={140 + idx * 60}>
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
                  sublabel="Rate"
                />
                <div className="sm:hidden">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                      isEligible
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isEligible ? "✓ Exam Eligible" : "⚠ Below 75%"}
                  </span>
                  <p className="text-xs text-slate-500 mt-1">
                    {attendance.totalDays} total working days logged
                  </p>
                </div>
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="hidden sm:flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">
                      Exam Eligibility Progress
                    </p>
                    <p className="text-xs text-slate-500">
                      Minimum 75% attendance required • {attendance.totalDays} total college days
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-3 py-1 text-xs font-extrabold ${
                      isEligible
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : "bg-rose-50 text-rose-700 border border-rose-200"
                    }`}
                  >
                    {isEligible ? "✓ Eligible" : "⚠ Action Needed"}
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
                  <span>0%</span>
                  <span className="text-slate-700 font-bold">75% Threshold</span>
                  <span>100%</span>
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
                    Academic Snapshot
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
                            className="text-2xl font-black text-emerald-700"
                          />
                        </div>
                      )}
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">
                          Overall Score
                        </span>
                        <AnimatedCounter
                          value={latestResult.percentage}
                          suffix="%"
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
                    <p className="text-sm font-bold text-slate-800">Marksheet Ready</p>
                    <p className="text-xs text-slate-500 mt-1">
                      Published exam grades and GPA trends appear here automatically.
                    </p>
                  </div>
                )}

                <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                  <span>View Results</span>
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
            <span>📅</span> Today&apos;s Classes —{" "}
            <span className="text-blue-700">{todayDay}</span>
          </h3>
          <Link
            href="/student/class-routine"
            prefetch={false}
            className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 shrink-0 transition-colors"
          >
            <span>Full Routine</span>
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
                🎉 Today is a weekend off-day. Enjoy your break and stay prepared!
              </p>
            ) : (
              <p>No classes scheduled for today.</p>
            )}
          </StaggerReveal>
        ) : (
          <>
            <p className="text-[11px] text-slate-400 sm:hidden -mt-1.5">
              Swipe left/right to browse all {todayClasses.length} periods →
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
              <span>📢</span> Recent Notices
            </h3>
            <Link
              href="/student/notices"
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              <span>View All</span>
              <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
            </Link>
          </div>

          <div className="p-3.5 sm:p-4 space-y-2.5 flex-1">
            {recentNotices.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No recent notices published yet.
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
                          🚨 Urgent
                        </span>
                      )}
                      {n.category && (
                        <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 px-2 py-0.5 text-[10px] font-bold">
                          {n.category}
                        </span>
                      )}
                    </div>
                    {n.publishedAt && (
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {new Date(n.publishedAt).toLocaleDateString("en-GB", {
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
                {upcomingExams.length > 0 ? "Upcoming Examinations" : "Recent Gate Activity"}
              </span>
            </h3>
            <Link
              href={upcomingExams.length > 0 ? "/student/exam-schedule" : "/student/attendance"}
              prefetch={false}
              className="group inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              <span>{upcomingExams.length > 0 ? "Full Schedule" : "All Logs"}</span>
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
                      {ex.room ? ` • Room ${ex.room}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-[11px] font-extrabold text-indigo-800 font-mono">
                    {getDaysUntil(ex.examDate)}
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
                      <span className="font-sans font-medium text-slate-500">({log.day})</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                      In: <strong className="text-slate-800">{log.inTime}</strong> • Out:{" "}
                      <strong className="text-slate-800">{log.outTime}</strong>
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
                    {log.status}
                  </span>
                </div>
              ))
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                No upcoming exams or recent gate activity recorded yet.
              </div>
            )}
          </div>
        </StaggerReveal>
      </div>

      {/* ── QUICK ACCESS APP GRID ── */}
      <section className="space-y-3">
        <StaggerReveal delayMs={500}>
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
            Quick Access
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
                      {q.label}
                    </p>
                    <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                      {q.description}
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
              <span className="font-extrabold">Smart RFID Card Active:</span> Card ID{" "}
              <code className="font-mono font-bold bg-white/80 px-1.5 py-0.5 rounded border border-indigo-200 break-all">
                {student.rfidCardId}
              </code>{" "}
              is linked to your account. Tap at Gate 01 to record attendance automatically.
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
                      Urgent
                    </span>
                  )}
                  {selectedNotice.category && (
                    <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                      {selectedNotice.category}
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
                  Published:{" "}
                  {new Date(selectedNotice.publishedAt).toLocaleDateString("en-GB", {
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
                  Open the Notices page for full official details.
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
                    📎 Download Attachment
                  </a>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="h-10 px-4 rounded-xl bg-[#101f32] text-white text-xs font-bold hover:bg-[#1a3354] active:scale-95 transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
