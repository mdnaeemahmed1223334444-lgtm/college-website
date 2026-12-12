"use client";

import Link from "next/link";
import {
  AnimatedCounter,
  CircularProgressRing,
  StaggerReveal,
} from "@/components/student/motion/MotionPrimitives";
import {
  AuroraBackground,
  BlurText,
  Magnet,
  ShinyText,
  SpotlightCard,
  StarBorder,
} from "@/components/ui/reactbits";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  localizeCollegeName,
  localizeDayName,
  localizeNoticeCategory,
} from "@/lib/i18n/translations";

interface TeacherDashboardClientProps {
  teacherName: string;
  collegeName: string;
  todayDay: string;
  todayLabel: string;
  totalStudents: number;
  activeStudents: number;
  attendanceRate: number;
  presentToday: number;
  lateToday: number;
  noticeCount: number;
  recentNotices: Array<{
    id: string;
    title: string;
    category: string;
    publishedAt?: string | null;
    isUrgent: boolean;
  }>;
}

const FACULTY_TOOLS = [
  {
    href: "/teacher/whatsapp",
    title: "Guide WhatsApp & QR",
    titleBn: "গাইড হোয়াটসঅ্যাপ ও QR",
    desc: "Connect your WhatsApp & message guided students",
    descBn: "আপনার হোয়াটসঅ্যাপ যুক্ত করুন ও গাইড শিক্ষার্থীদের বার্তা পাঠান",
    icon: "💬",
    accent: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
  },
  {
    href: "/teacher/attendance",
    title: "Take Attendance",
    titleBn: "উপস্থিতি গ্রহণ",
    desc: "Mark daily class attendance & review logs",
    descBn: "দৈনিক শ্রেণির উপস্থিতি নিন এবং রেকর্ড পর্যালোচনা করুন",
    icon: "✅",
    accent: "bg-teal-50 text-teal-700 ring-teal-200/80",
  },
  {
    href: "/teacher/marks",
    title: "Marks Entry",
    titleBn: "নম্বর এন্ট্রি",
    desc: "Submit subject marks & exam grades",
    descBn: "বিষয়ভিত্তিক নম্বর এবং পরীক্ষার গ্রেড জমা দিন",
    icon: "🏆",
    accent: "bg-amber-50 text-amber-700 ring-amber-200/80",
  },
  {
    href: "/teacher/routines",
    title: "Class Routines",
    titleBn: "ক্লাস রুটিন",
    desc: "View 7-period timetable & export PDF",
    descBn: "সাপ্তাহিক ক্লাস সময়সূচী দেখুন ও পিডিএফ ডাউনলোড করুন",
    icon: "📅",
    accent: "bg-sky-50 text-sky-700 ring-sky-200/80",
  },
  {
    href: "/teacher/students",
    title: "Student Directory",
    titleBn: "শিক্ষার্থী তালিকা",
    desc: "Browse enrolled students & performance",
    descBn: "ভর্তিকৃত শিক্ষার্থী ও তাদের অগ্রগতি দেখুন",
    icon: "🎓",
    accent: "bg-indigo-50 text-indigo-700 ring-indigo-200/80",
  },
  {
    href: "/teacher/notices",
    title: "Official Notices",
    titleBn: "অফিসিয়াল নোটিশ",
    desc: "Read latest administrative circulars",
    descBn: "কলেজ প্রশাসনের সর্বশেষ বিজ্ঞপ্তি পড়ুন",
    icon: "📢",
    accent: "bg-rose-50 text-rose-700 ring-rose-200/80",
  },
];

export default function TeacherDashboardClient({
  teacherName,
  collegeName,
  todayDay,
  todayLabel,
  totalStudents,
  activeStudents,
  attendanceRate,
  presentToday,
  lateToday,
  noticeCount,
  recentNotices,
}: TeacherDashboardClientProps) {
  const { locale, isBn, pick } = useLanguage();
  const localizedCollegeName = localizeCollegeName(locale, collegeName);
  const localizedDay = localizeDayName(locale, todayDay);

  return (
    <div className="space-y-5 sm:space-y-7 w-full max-w-full">
      {/* ── EMERALD AURORA FACULTY HERO ── */}
      <StaggerReveal delayMs={0}>
        <AuroraBackground
          variant="emerald"
          className="rounded-3xl border border-emerald-400/25 p-5 sm:p-7 text-white shadow-xl shadow-emerald-950/15"
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/20 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  <ShinyText text={pick("FACULTY WORKSPACE", "শিক্ষক ওয়ার্কস্পেস")} tone="emerald" />
                </span>
                <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] sm:text-[11px] font-bold text-emerald-100">
                  {localizedDay} • {todayLabel}
                </span>
              </div>

              <BlurText
                as="h1"
                text={pick(`Welcome, ${teacherName}`, `স্বাগতম, ${teacherName}`)}
                className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-white leading-tight"
              />
              <p className="text-xs sm:text-sm text-emerald-100/85 leading-relaxed">
                {localizedCollegeName} —{" "}
                {pick(
                  "Manage attendance, exam marks, routines, and guided student WhatsApp communication from one unified workspace.",
                  "একটি সমন্বিত ওয়ার্কস্পেস থেকে উপস্থিতি, পরীক্ষার নম্বর, ক্লাস রুটিন এবং গাইড শিক্ষার্থীদের হোয়াটসঅ্যাপ যোগাযোগ পরিচালনা করুন।"
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <StarBorder glowColor="#34d399" radiusClass="rounded-xl">
                <Link
                  href="/teacher/whatsapp"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-[10.5px] bg-[#c5a46d] hover:bg-[#d8ba84] text-[#052e2b] text-xs font-extrabold active:scale-95 transition-all"
                >
                  <span>💬</span>
                  <span>{pick("Guide WhatsApp QR", "গাইড হোয়াটসঅ্যাপ")}</span>
                </Link>
              </StarBorder>
              <Magnet>
                <Link
                  href="/teacher/attendance"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold active:scale-95 transition-all"
                >
                  <span>✓</span>
                  <span>{pick("Take Attendance", "উপস্থিতি নিন")}</span>
                </Link>
              </Magnet>
              <Magnet>
                <Link
                  href="/teacher/marks"
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white/12 hover:bg-white/20 border border-white/20 text-white text-xs font-bold active:scale-95 transition-all"
                >
                  <span>🏆</span>
                  <span>{pick("Enter Marks", "নম্বর দিন")}</span>
                </Link>
              </Magnet>
            </div>
          </div>
        </AuroraBackground>
      </StaggerReveal>

      {/* ── SPOTLIGHT KPI BENTO CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: pick("Total Students", "মোট শিক্ষার্থী"),
            value: totalStudents,
            sub: pick(`${activeStudents} active enrolled`, `${activeStudents} জন সক্রিয় শিক্ষার্থী`),
            icon: "🎓",
            spotlight: "rgba(16, 185, 129, 0.2)",
          },
          {
            label: pick("Present Today", "আজ উপস্থিত"),
            value: presentToday,
            sub: pick(`${lateToday} late check-ins`, `${lateToday} জন বিলম্বে উপস্থিত`),
            icon: "✅",
            spotlight: "rgba(20, 184, 166, 0.2)",
          },
          {
            label: pick("Campus Turnout", "উপস্থিতির হার"),
            value: attendanceRate,
            suffix: "%",
            sub: pick("Today's attendance rate", "আজকের মোট উপস্থিতির হার"),
            icon: "📊",
            spotlight: "rgba(197, 164, 109, 0.26)",
          },
          {
            label: pick("Active Notices", "সক্রিয় নোটিশ"),
            value: noticeCount,
            sub: pick("Official announcements", "অফিসিয়াল ঘোষণাসমূহ"),
            icon: "📢",
            spotlight: "rgba(59, 130, 246, 0.18)",
          },
        ].map((kpi, idx) => (
          <StaggerReveal key={kpi.label} delayMs={60 + idx * 55}>
            <SpotlightCard
              spotlightColor={kpi.spotlight}
              className="sp-card-interactive h-full rounded-2xl border border-emerald-900/10 bg-white/95 p-4 sm:p-5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-wider text-slate-500 truncate">
                  {kpi.label}
                </span>
                <span className="text-xl leading-none">{kpi.icon}</span>
              </div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900">
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ""} />
              </div>
              <p className="text-[11px] font-semibold text-slate-500 mt-1 truncate">{kpi.sub}</p>
            </SpotlightCard>
          </StaggerReveal>
        ))}
      </div>

      {/* ── FACULTY TOOLS BENTO + LIVE TURNOUT & NOTICES ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 space-y-3">
          <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-emerald-900/70">
            {pick("Faculty Quick Tools", "শিক্ষকদের দ্রুত টুলস")}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {FACULTY_TOOLS.map((tool, i) => (
              <StaggerReveal key={tool.href} delayMs={160 + i * 45}>
                <SpotlightCard
                  spotlightColor="rgba(16, 185, 129, 0.16)"
                  className="sp-card-interactive h-full rounded-2xl border border-emerald-900/10 bg-white/95 shadow-2xs"
                >
                  <Link
                    href={tool.href}
                    prefetch={false}
                    className="group flex items-start gap-3.5 p-4 h-full"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl ring-1 transition-transform duration-200 group-hover:scale-110 ${tool.accent}`}
                    >
                      {tool.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors">
                        {isBn ? tool.titleBn : tool.title}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                        {isBn ? tool.descBn : tool.desc}
                      </p>
                    </div>
                  </Link>
                </SpotlightCard>
              </StaggerReveal>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-4">
          {/* Today's Turnout Ring */}
          <StaggerReveal
            delayMs={260}
            className="rounded-2xl border border-emerald-900/10 bg-white/95 p-5 shadow-2xs flex items-center gap-4"
          >
            <CircularProgressRing
              percentage={attendanceRate}
              size={84}
              strokeWidth={8}
              colorClass="text-emerald-600"
              sublabel={pick("Today", "আজ")}
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-slate-900">
                {pick("Campus Attendance Pulse", "আজকের ক্যাম্পাস উপস্থিতি")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {pick(
                  `${presentToday} present and ${lateToday} late out of ${activeStudents} active students.`,
                  `মোট ${activeStudents} জন সক্রিয় শিক্ষার্থীর মধ্যে ${presentToday} জন উপস্থিত এবং ${lateToday} জন বিলম্বে।`
                )}
              </p>
              <Link
                href="/teacher/students/attendance"
                prefetch={false}
                className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-900 mt-2"
              >
                {pick("Inspect Records →", "বিস্তারিত রেকর্ড দেখুন →")}
              </Link>
            </div>
          </StaggerReveal>

          {/* Latest Notices */}
          <StaggerReveal
            delayMs={320}
            className="rounded-2xl border border-emerald-900/10 bg-white/95 overflow-hidden shadow-2xs"
          >
            <div className="bg-emerald-50/60 border-b border-emerald-900/10 px-4 py-3 flex items-center justify-between">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-emerald-950">
                📢 {pick("Recent Notices", "সাম্প্রতিক নোটিশ")}
              </h3>
              <Link
                href="/teacher/notices"
                prefetch={false}
                className="text-xs font-bold text-emerald-700 hover:underline"
              >
                {pick("View All →", "সব দেখুন →")}
              </Link>
            </div>
            <div className="p-3.5 space-y-2">
              {recentNotices.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  {pick("No notices published yet.", "এখনো কোনো নোটিশ প্রকাশিত হয়নি।")}
                </p>
              ) : (
                recentNotices.map((n) => (
                  <Link
                    key={n.id}
                    href="/teacher/notices"
                    prefetch={false}
                    className="block rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-emerald-50/40 p-3 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="rounded-full bg-emerald-100 text-emerald-800 px-2 py-0.5 text-[10px] font-bold">
                        {n.isUrgent
                          ? pick("🚨 Urgent", "🚨 জরুরি")
                          : localizeNoticeCategory(locale, n.category)}
                      </span>
                      {n.publishedAt && (
                        <span className="text-[10px] font-mono text-slate-400">
                          {new Date(n.publishedAt).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                          })}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{n.title}</p>
                  </Link>
                ))
              )}
            </div>
          </StaggerReveal>
        </div>
      </div>
    </div>
  );
}
