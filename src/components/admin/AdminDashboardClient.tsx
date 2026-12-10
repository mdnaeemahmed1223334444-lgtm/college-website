"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { NavNode } from "@/types/navigation";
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

export interface AdminDashboardProps {
  collegeName: string;
  shortName: string;
  eiin: string;
  collegeCode: string;
  todayLabel: string;
  todayDay: string;
  studentStats: {
    totalStudents: number;
    activeStudents: number;
    scienceCount: number;
    businessCount: number;
    humanitiesCount: number;
    maleCount: number;
    femaleCount: number;
  };
  batches: Array<{
    id: string;
    name: string;
    status: string;
    currentYear?: string | null;
    examYear: number;
  }>;
  staffStats: {
    totalStaff: number;
    totalTeachers: number;
    totalSupportStaff: number;
    activeCount: number;
    onLeaveCount: number;
    departmentCount: number;
  };
  attendanceStats: {
    dateLabel: string;
    totalStudents: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    leaveCount: number;
    attendanceRate: number;
  };
  recentScans: Array<{
    id: string;
    studentName: string;
    studentCode: string;
    batchName: string;
    inTime: string;
    status: string;
  }>;
  gateDevices: Array<{
    id: string;
    name: string;
    location: string;
    status: string;
  }>;
  contentStats: {
    totalNotices: number;
    urgentNotices: number;
    totalNews: number;
    totalEvents: number;
    totalDocuments: number;
    totalHolidays: number;
  };
  recentNotices: Array<{
    id: string;
    title: string;
    category: string;
    publishedAt?: string | null;
    isUrgent: boolean;
  }>;
  modules: NavNode[];
}

const MODULE_META: Record<string, { emoji: string; accent: string }> = {
  website: { emoji: "🌐", accent: "bg-sky-50 text-sky-700 border-sky-200/80" },
  students: { emoji: "🎓", accent: "bg-blue-50 text-blue-700 border-blue-200/80" },
  staff: { emoji: "👩‍🏫", accent: "bg-indigo-50 text-indigo-700 border-indigo-200/80" },
  academic: { emoji: "📚", accent: "bg-violet-50 text-violet-700 border-violet-200/80" },
  examinations: { emoji: "🏆", accent: "bg-amber-50 text-amber-700 border-amber-200/80" },
  attendance: { emoji: "🪪", accent: "bg-emerald-50 text-emerald-700 border-emerald-200/80" },
  admissions: { emoji: "📝", accent: "bg-cyan-50 text-cyan-700 border-cyan-200/80" },
  finance: { emoji: "💳", accent: "bg-teal-50 text-teal-700 border-teal-200/80" },
  content: { emoji: "📢", accent: "bg-rose-50 text-rose-700 border-rose-200/80" },
  communication: { emoji: "💬", accent: "bg-green-50 text-green-700 border-green-200/80" },
  library: { emoji: "📖", accent: "bg-orange-50 text-orange-700 border-orange-200/80" },
  approvals: { emoji: "✅", accent: "bg-lime-50 text-lime-700 border-lime-200/80" },
  reports: { emoji: "📊", accent: "bg-purple-50 text-purple-700 border-purple-200/80" },
  users: { emoji: "🔐", accent: "bg-slate-100 text-slate-700 border-slate-200" },
  settings: { emoji: "⚙️", accent: "bg-zinc-100 text-zinc-700 border-zinc-200" },
};

const QUICK_ACTIONS = [
  {
    href: "/admin/students/add",
    label: "Add Student",
    icon: "➕",
    sub: "Enroll & issue ID",
    style: "from-blue-600 to-indigo-700 text-white",
  },
  {
    href: "/admin/communication/whatsapp",
    label: "WhatsApp Hub",
    icon: "💬",
    sub: "Guide teachers & alerts",
    style: "from-emerald-600 to-teal-700 text-white",
  },
  {
    href: "/admin/attendance",
    label: "Gate Attendance",
    icon: "🪪",
    sub: "Live RFID logs",
    style: "from-[#101f32] to-[#1e3a5f] text-white",
  },
  {
    href: "/admin/content/notices",
    label: "Publish Notice",
    icon: "📢",
    sub: "Circulars & PDFs",
    style: "from-amber-500 to-orange-600 text-white",
  },
  {
    href: "/admin/examinations/marks",
    label: "Exam Marks",
    icon: "🏆",
    sub: "Grades & GPA",
    style: "from-purple-600 to-indigo-700 text-white",
  },
  {
    href: "/admin/academic/routines",
    label: "Class Routine",
    icon: "📅",
    sub: "7-period schedule",
    style: "from-sky-600 to-blue-700 text-white",
  },
];

export default function AdminDashboardClient({
  collegeName,
  shortName,
  eiin,
  collegeCode,
  todayLabel,
  todayDay,
  studentStats,
  batches,
  staffStats,
  attendanceStats,
  recentScans,
  gateDevices,
  contentStats,
  recentNotices,
  modules,
}: AdminDashboardProps) {
  const [moduleFilter, setModuleFilter] = useState("");

  const runningBatches = useMemo(
    () => batches.filter((b) => b.status === "running"),
    [batches]
  );

  const totalForStream = Math.max(1, studentStats.totalStudents);
  const sciencePct = Math.round((studentStats.scienceCount / totalForStream) * 100);
  const businessPct = Math.round((studentStats.businessCount / totalForStream) * 100);
  const humanitiesPct = Math.round((studentStats.humanitiesCount / totalForStream) * 100);

  const onlineDevices = gateDevices.filter((d) => d.status === "online").length;

  const filteredModules = useMemo(() => {
    const q = moduleFilter.trim().toLowerCase();
    const list = modules.filter((m) => m.href !== "/admin");
    if (!q) return list;
    return list.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.children?.some((c) => c.title.toLowerCase().includes(q))
    );
  }, [modules, moduleFilter]);

  return (
    <div className="space-y-5 sm:space-y-7 w-full max-w-full">
      {/* ── OBSIDIAN AURORA EXECUTIVE COMMAND HERO ── */}
      <StaggerReveal delayMs={0}>
        <AuroraBackground
          variant="obsidian"
          className="rounded-3xl border border-[#c5a46d]/30 p-5 sm:p-7 text-white shadow-2xl shadow-slate-950/20"
        >
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 border border-emerald-300/35 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <ShinyText text="LIVE TELEMETRY" tone="emerald" />
                </span>
                <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-slate-200">
                  {todayDay} • {todayLabel}
                </span>
              </div>

              <BlurText
                as="h1"
                text={`${shortName} Administration Command Center`}
                className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight"
              />
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {collegeName} • EIIN:{" "}
                <strong className="font-mono text-[#f0d9ad]">
                  <DecryptedText text={eiin} />
                </strong>{" "}
                • Code:{" "}
                <strong className="font-mono text-[#f0d9ad]">
                  <DecryptedText text={collegeCode} />
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <StarBorder glowColor="#c5a46d" radiusClass="rounded-xl">
                <Link
                  href="/admin/students/add"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10.5px] bg-[#c5a46d] hover:bg-[#d8ba84] text-[#090d16] text-xs font-extrabold active:scale-95 transition-all"
                >
                  <span>➕</span>
                  <span>Enroll Student</span>
                </Link>
              </StarBorder>
              <Magnet>
                <Link
                  href="/admin/communication/whatsapp"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold active:scale-95 transition-all"
                >
                  <span>💬</span>
                  <span>WhatsApp Center</span>
                </Link>
              </Magnet>
              <Magnet>
                <Link
                  href="/admin/communication/email"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-white text-xs font-bold active:scale-95 transition-all"
                >
                  <span>✉️</span>
                  <span>Email Broadcast</span>
                </Link>
              </Magnet>
            </div>
          </div>
        </AuroraBackground>
      </StaggerReveal>

      {/* ── 4 SPOTLIGHT BENTO KPI CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: "Total Students",
            value: studentStats.totalStudents,
            sub: `${studentStats.activeStudents} active • ${runningBatches.length} running batches`,
            href: "/admin/students/list",
            icon: "🎓",
            spotlight: "rgba(59, 130, 246, 0.2)",
            color: "border-slate-200/90 bg-white/95 text-slate-950",
            iconBg: "bg-blue-50 text-blue-700 ring-1 ring-blue-200/70",
          },
          {
            label: "Teachers & Staff",
            value: staffStats.totalStaff,
            sub: `${staffStats.totalTeachers} faculty • ${staffStats.departmentCount} departments`,
            href: "/admin/staff/list",
            icon: "👩‍🏫",
            spotlight: "rgba(99, 102, 241, 0.2)",
            color: "border-slate-200/90 bg-white/95 text-slate-950",
            iconBg: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/70",
          },
          {
            label: "Today's Attendance",
            value: attendanceStats.attendanceRate,
            suffix: "%",
            sub: `${attendanceStats.presentCount} present • ${attendanceStats.lateCount} late`,
            href: "/admin/attendance",
            icon: "🪪",
            spotlight: "rgba(16, 185, 129, 0.2)",
            color: "border-slate-200/90 bg-white/95 text-slate-950",
            iconBg: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
          },
          {
            label: "Published Notices",
            value: contentStats.totalNotices,
            sub: `${contentStats.urgentNotices} urgent • ${contentStats.totalDocuments} docs`,
            href: "/admin/content/notices",
            icon: "📢",
            spotlight: "rgba(197, 164, 109, 0.28)",
            color: "border-slate-200/90 bg-white/95 text-slate-950",
            iconBg: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
          },
        ].map((kpi, idx) => (
          <StaggerReveal key={kpi.label} delayMs={60 + idx * 55}>
            <SpotlightCard
              spotlightColor={kpi.spotlight}
              className={`sp-card-interactive h-full rounded-2xl border shadow-2xs ${kpi.color}`}
            >
              <Link
                href={kpi.href}
                prefetch={false}
                className="group flex flex-col justify-between h-full p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 truncate">
                    {kpi.label}
                  </span>
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg shrink-0 transition-transform duration-200 group-hover:scale-110 ${kpi.iconBg}`}
                  >
                    {kpi.icon}
                  </span>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
                    <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ""} />
                  </div>
                  <p className="text-[11px] font-semibold text-slate-500 mt-1 line-clamp-1">
                    {kpi.sub}
                  </p>
                </div>
              </Link>
            </SpotlightCard>
          </StaggerReveal>
        ))}
      </div>

      {/* ── QUICK ACTION SHORTCUT STRIP ── */}
      <StaggerReveal delayMs={220}>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          {QUICK_ACTIONS.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              prefetch={false}
              className={`sp-card-interactive group relative overflow-hidden rounded-2xl bg-gradient-to-br ${a.style} p-3.5 shadow-sm`}
            >
              <div className="pointer-events-none absolute -right-3 -top-3 h-14 w-14 rounded-full bg-white/10 transition-transform duration-300 group-hover:scale-125" />
              <span className="text-xl block mb-1.5 leading-none">{a.icon}</span>
              <p className="text-xs sm:text-[13px] font-extrabold leading-tight">{a.label}</p>
              <p className="text-[10px] opacity-80 mt-0.5 truncate">{a.sub}</p>
            </Link>
          ))}
        </div>
      </StaggerReveal>

      {/* ── ANALYTICS ROW: LIVE ATTENDANCE RING + STREAM DISTRIBUTION ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Today's Campus Gate Attendance */}
        <StaggerReveal
          delayMs={280}
          className="lg:col-span-7 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span>🪪</span> Today&apos;s Campus Attendance Overview
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Date: {attendanceStats.dateLabel} • Gate Devices:{" "}
                <strong className="text-slate-700">
                  {onlineDevices}/{gateDevices.length} online
                </strong>
              </p>
            </div>
            <Link
              href="/admin/attendance/all"
              prefetch={false}
              className="text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              Open Live Logs →
            </Link>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex items-center gap-4">
              <CircularProgressRing
                percentage={attendanceStats.attendanceRate}
                size={104}
                strokeWidth={9}
                colorClass={
                  attendanceStats.attendanceRate >= 75 ? "text-emerald-500" : "text-amber-500"
                }
                sublabel="Present"
              />
              <div className="grid grid-cols-2 gap-2 sm:hidden flex-1">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-2.5 text-center">
                  <p className="text-[10px] font-bold text-emerald-700 uppercase">Present</p>
                  <p className="text-lg font-black text-emerald-900">
                    <AnimatedCounter value={attendanceStats.presentCount} />
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200/70 p-2.5 text-center">
                  <p className="text-[10px] font-bold text-amber-700 uppercase">Late</p>
                  <p className="text-lg font-black text-amber-900">
                    <AnimatedCounter value={attendanceStats.lateCount} />
                  </p>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div className="hidden sm:grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-3">
                  <p className="text-[10px] font-bold uppercase text-emerald-700">Present</p>
                  <p className="text-xl font-black text-emerald-900 mt-0.5">
                    <AnimatedCounter value={attendanceStats.presentCount} />
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 border border-amber-200/70 p-3">
                  <p className="text-[10px] font-bold uppercase text-amber-700">Late</p>
                  <p className="text-xl font-black text-amber-900 mt-0.5">
                    <AnimatedCounter value={attendanceStats.lateCount} />
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50 border border-rose-200/70 p-3">
                  <p className="text-[10px] font-bold uppercase text-rose-700">Absent</p>
                  <p className="text-xl font-black text-rose-900 mt-0.5">
                    <AnimatedCounter value={attendanceStats.absentCount} />
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                  <span>Daily Campus Turnout</span>
                  <span className="font-mono text-slate-900">{attendanceStats.attendanceRate}%</span>
                </div>
                <AnimatedProgressBar
                  percentage={attendanceStats.attendanceRate}
                  threshold={75}
                  barClassName={
                    attendanceStats.attendanceRate >= 75
                      ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                      : "bg-gradient-to-r from-amber-500 to-orange-500"
                  }
                />
              </div>
            </div>
          </div>

          {gateDevices.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              {gateDevices.slice(0, 4).map((dev) => (
                <span
                  key={dev.id}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold border ${
                    dev.status === "online"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      dev.status === "online" ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
                    }`}
                  />
                  <span>{dev.name}</span>
                </span>
              ))}
            </div>
          )}
        </StaggerReveal>

        {/* Academic Stream Distribution & Active Batches */}
        <StaggerReveal
          delayMs={340}
          className="lg:col-span-5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span>📊</span> Student Stream Distribution
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {studentStats.maleCount} Male • {studentStats.femaleCount} Female
              </p>
            </div>
            <Link
              href="/admin/students/batches"
              prefetch={false}
              className="text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              Batches →
            </Link>
          </div>

          <div className="space-y-3.5">
            {[
              {
                label: "Science",
                count: studentStats.scienceCount,
                pct: sciencePct,
                bar: "bg-gradient-to-r from-blue-600 to-indigo-500",
                dot: "bg-blue-600",
              },
              {
                label: "Business Studies",
                count: studentStats.businessCount,
                pct: businessPct,
                bar: "bg-gradient-to-r from-emerald-500 to-teal-500",
                dot: "bg-emerald-500",
              },
              {
                label: "Humanities",
                count: studentStats.humanitiesCount,
                pct: humanitiesPct,
                bar: "bg-gradient-to-r from-amber-500 to-orange-500",
                dot: "bg-amber-500",
              },
            ].map((stream, i) => (
              <div key={stream.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span className={`h-2 w-2 rounded-full ${stream.dot}`} />
                    {stream.label}
                  </span>
                  <span className="font-mono text-slate-900">
                    {stream.count} <span className="text-slate-400">({stream.pct}%)</span>
                  </span>
                </div>
                <AnimatedProgressBar
                  percentage={stream.pct}
                  barClassName={stream.bar}
                  heightClassName="h-2"
                  delayMs={180 + i * 90}
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-1.5">
            {runningBatches.slice(0, 4).map((b) => (
              <Link
                key={b.id}
                href={`/admin/students/batches/${b.id}`}
                prefetch={false}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-800 border border-slate-200/80 px-2.5 py-1 text-[11px] font-bold text-slate-700 transition-colors"
              >
                <span>🎓</span>
                <span>{b.name}</span>
              </Link>
            ))}
          </div>
        </StaggerReveal>
      </div>

      {/* ── LIVE OPERATIONS ROW: RECENT GATE SCANS + RECENT NOTICES ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Gate Scans */}
        <StaggerReveal
          delayMs={380}
          className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col"
        >
          <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>⚡</span> Today&apos;s Recent Gate Scans
            </h3>
            <Link
              href="/admin/attendance/students"
              prefetch={false}
              className="text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              View All →
            </Link>
          </div>
          <div className="p-3.5 sm:p-4 space-y-2 flex-1">
            {recentScans.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No RFID gate scans recorded yet today.
              </div>
            ) : (
              recentScans.map((scan) => (
                <div
                  key={scan.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white p-3 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      {scan.studentName}
                    </p>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      {scan.studentCode} • {scan.batchName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-bold text-slate-800">{scan.inTime}</p>
                    <span
                      className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                        scan.status === "present"
                          ? "bg-emerald-100 text-emerald-800"
                          : scan.status === "late"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {scan.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </StaggerReveal>

        {/* Latest Published Notices */}
        <StaggerReveal
          delayMs={430}
          className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col"
        >
          <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>📢</span> Latest College Notices
            </h3>
            <Link
              href="/admin/content/notices"
              prefetch={false}
              className="text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              Manage Notices →
            </Link>
          </div>
          <div className="p-3.5 sm:p-4 space-y-2 flex-1">
            {recentNotices.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No notices published yet.
              </div>
            ) : (
              recentNotices.map((n) => (
                <Link
                  key={n.id}
                  href="/admin/content/notices"
                  prefetch={false}
                  className="sp-card-interactive block rounded-xl border border-slate-200/80 bg-slate-50/60 hover:bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <div className="flex items-center gap-1.5">
                      {n.isUrgent && (
                        <span className="rounded-full bg-rose-100 text-rose-700 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                          Urgent
                        </span>
                      )}
                      <span className="rounded-full bg-blue-50 text-blue-700 border border-blue-200/70 px-2 py-0.5 text-[10px] font-bold">
                        {n.category}
                      </span>
                    </div>
                    {n.publishedAt && (
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(n.publishedAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900 line-clamp-1">
                    {n.title}
                  </p>
                </Link>
              ))
            )}
          </div>
        </StaggerReveal>
      </div>

      {/* ── COMPLETE ADMINISTRATION MODULES DIRECTORY ── */}
      <section className="space-y-3.5">
        <StaggerReveal
          delayMs={460}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900">
              All Administration Modules
            </h2>
            <p className="text-xs text-slate-500">
              Quickly jump to any HRMDC management workspace
            </p>
          </div>
          <input
            type="search"
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            placeholder="Filter modules or tools..."
            className="w-full sm:w-64 h-10 rounded-xl border border-slate-200/90 bg-white px-3.5 text-base sm:text-xs font-medium text-slate-900 placeholder-slate-400 shadow-2xs"
          />
        </StaggerReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredModules.map((mod, idx) => {
            const meta = MODULE_META[mod.icon || ""] || {
              emoji: "📁",
              accent: "bg-slate-100 text-slate-700 border-slate-200",
            };
            const firstChildren = (mod.children || []).slice(0, 3);
            return (
              <StaggerReveal key={mod.href} delayMs={Math.min(idx, 9) * 35}>
                <SpotlightCard
                  spotlightColor="rgba(197, 164, 109, 0.2)"
                  className="sp-card-interactive h-full rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-2xs"
                >
                  <div className="h-full flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={mod.href}
                        prefetch={false}
                        className="flex items-center gap-3 min-w-0 group"
                      >
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-xl border text-lg shrink-0 transition-transform duration-200 group-hover:scale-110 ${meta.accent}`}
                        >
                          {meta.emoji}
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors truncate">
                            {mod.title}
                          </h3>
                          <p className="text-[11px] text-slate-400 font-semibold">
                            {mod.children?.length || 0} tools available
                          </p>
                        </div>
                      </Link>
                      <Link
                        href={mod.href}
                        prefetch={false}
                        className="text-xs font-bold text-slate-400 hover:text-blue-700 shrink-0"
                      >
                        →
                      </Link>
                    </div>

                    {firstChildren.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                        {firstChildren.map((child) => (
                          <Link
                            key={child.href}
                            href={child.href}
                            prefetch={false}
                            className="rounded-lg bg-slate-50 hover:bg-blue-50 hover:text-blue-800 border border-slate-200/70 px-2 py-1 text-[11px] font-semibold text-slate-600 transition-colors truncate max-w-full"
                          >
                            {child.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </SpotlightCard>
              </StaggerReveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}
