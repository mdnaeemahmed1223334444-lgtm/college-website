"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { StaffProfileRecord } from "@/features/staff/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatLocaleNumber, localizeNavTitle } from "@/lib/i18n/translations";

type FacultyStream = "all" | "science" | "business-studies" | "humanities";

const SCIENCE_DEPTS = [
  "physics",
  "chemistry",
  "mathematics",
  "higher mathematics",
  "biology",
  "statistics",
  "home economics",
  "information & communication technology",
  "ict",
];

const BUSINESS_DEPTS = [
  "accounting",
  "business organization & management",
  "management",
  "finance & banking",
  "finance",
  "production management & marketing",
  "marketing",
];

const HUMANITIES_DEPTS = [
  "bangla",
  "bengali",
  "english",
  "economics",
  "political science",
  "civics & good governance",
  "civics",
  "sociology",
  "social work",
  "logic",
  "geography",
  "islamic studies",
  "history & islamic history",
  "history",
];

function matchesStream(department: string, target: FacultyStream): boolean {
  if (target === "all") return true;
  const deptLower = (department || "").trim().toLowerCase();
  if (target === "science") return SCIENCE_DEPTS.includes(deptLower);
  if (target === "business-studies") return BUSINESS_DEPTS.includes(deptLower);
  if (target === "humanities") return HUMANITIES_DEPTS.includes(deptLower);
  return true;
}

export default function FacultyDirectoryView({
  teachers,
  initialStream = "all",
}: {
  teachers: StaffProfileRecord[];
  initialStream?: FacultyStream;
}) {
  const { locale, pick } = useLanguage();
  const [stream, setStream] = useState<FacultyStream>(initialStream);
  const [search, setSearch] = useState<string>("");
  const [selectedTeacher, setSelectedTeacher] = useState<StaffProfileRecord | null>(null);

  useEffect(() => {
    setStream(initialStream);
  }, [initialStream]);

  useEffect(() => {
    if (!selectedTeacher) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedTeacher(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedTeacher]);

  const visibleTeachers = teachers.filter((t) => t.show_on_website !== false);

  const streamCounts: Record<FacultyStream, number> = {
    all: visibleTeachers.length,
    science: visibleTeachers.filter((t) => matchesStream(t.department, "science")).length,
    "business-studies": visibleTeachers.filter((t) =>
      matchesStream(t.department, "business-studies")
    ).length,
    humanities: visibleTeachers.filter((t) => matchesStream(t.department, "humanities")).length,
  };

  const filtered = visibleTeachers.filter((t) => {
    if (!matchesStream(t.department, stream)) return false;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        t.full_name.toLowerCase().includes(q) ||
        (t.bangla_name && t.bangla_name.toLowerCase().includes(q)) ||
        t.designation.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q) ||
        (t.highest_degree && t.highest_degree.toLowerCase().includes(q)) ||
        t.assigned_subjects?.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const streamHeading: Record<FacultyStream, string> = {
    all: pick("Our Distinguished Faculty", "আমাদের অভিজ্ঞ শিক্ষকমণ্ডলী"),
    science: pick("Science Faculty", "বিজ্ঞান বিভাগের শিক্ষকমণ্ডলী"),
    "business-studies": pick("Business Studies Faculty", "ব্যবসায় শিক্ষা বিভাগের শিক্ষকমণ্ডলী"),
    humanities: pick("Humanities Faculty", "মানবিক বিভাগের শিক্ষকমণ্ডলী"),
  };

  const streamCrumbHref: Record<Exclude<FacultyStream, "all">, string> = {
    science: "/about/teachers/science",
    "business-studies": "/about/teachers/business-studies",
    humanities: "/about/teachers/humanities",
  };

  const streamTabs: { key: FacultyStream; label: string }[] = [
    { key: "all", label: pick("All Faculty", "সকল শিক্ষক") },
    { key: "science", label: pick("Science Faculty", "বিজ্ঞান বিভাগ") },
    { key: "business-studies", label: pick("Business Studies Faculty", "ব্যবসায় শিক্ষা বিভাগ") },
    { key: "humanities", label: pick("Humanities Faculty", "মানবিক বিভাগ") },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-7">
      {/* Breadcrumb */}
      <nav
        aria-label={pick("Breadcrumb", "ব্রেডক্রাম্ব")}
        className="flex flex-wrap items-center gap-2 text-xs text-slate-500"
      >
        <Link href="/" className="hover:text-[#101f32] font-medium transition-colors">
          {pick("Home", "হোম")}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/about" className="hover:text-[#101f32] font-medium transition-colors">
          {localizeNavTitle("/about", "About Us", locale)}
        </Link>
        <span aria-hidden="true">/</span>
        {stream === "all" ? (
          <span className="font-semibold text-[#101f32]">
            {localizeNavTitle("/about/teachers", "Teachers", locale)}
          </span>
        ) : (
          <>
            <Link
              href="/about/teachers"
              className="hover:text-[#101f32] font-medium transition-colors"
            >
              {localizeNavTitle("/about/teachers", "Teachers", locale)}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#101f32]">
              {localizeNavTitle(streamCrumbHref[stream], streamHeading[stream], locale)}
            </span>
          </>
        )}
      </nav>

      {/* Hero Header */}
      <div className="rounded-2xl bg-gradient-to-r from-teal-800 via-teal-700 to-emerald-900 p-6 sm:p-8 text-white shadow-lg">
        <div className="max-w-3xl">
          <span
            className={`inline-block rounded-full bg-teal-600/60 px-3 py-1 text-xs font-semibold text-teal-100 mb-2.5 ${
              locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
            }`}
          >
            {pick("Academic Excellence", "একাডেমিক উৎকর্ষতা")}
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {streamHeading[stream]}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-teal-100 leading-relaxed">
            {pick(
              "Meet the experienced educators, researchers, and mentors shaping young minds across Science, Business Studies, and Humanities streams.",
              "বিজ্ঞান, ব্যবসায় শিক্ষা এবং মানবিক বিভাগে শিক্ষার্থীদের মেধা, সৃজনশীলতা ও নৈতিকতা বিকাশে নিবেদিত আমাদের অভিজ্ঞ ও নিষ্ঠাবান শিক্ষকমণ্ডলী।"
            )}
          </p>
        </div>

        {/* Stream Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-teal-600/60">
          {streamTabs.map((tab) => {
            const active = stream === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStream(tab.key)}
                className={`rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap transition ${
                  active
                    ? "bg-white text-teal-900 shadow"
                    : "bg-teal-900/55 text-teal-100 hover:bg-teal-900/85"
                }`}
              >
                {tab.label} ({formatLocaleNumber(locale, streamCounts[tab.key])})
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Counter */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="relative w-full sm:w-96">
          <input
            type="text"
            placeholder={pick(
              "Search teacher by name, designation, or subject...",
              "নাম, পদবি, বিভাগ বা বিষয় দিয়ে শিক্ষক খুঁজুন..."
            )}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-8 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label={pick("Clear search", "সার্চ মুছুন")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-700"
            >
              ✕
            </button>
          )}
        </div>
        <div className="text-xs text-gray-500 whitespace-nowrap">
          {locale === "bn" ? (
            <>
              মোট <strong className="text-gray-900">{formatLocaleNumber(locale, filtered.length)}</strong> জন শিক্ষক দেখানো হচ্ছে
            </>
          ) : (
            <>
              Showing <strong className="text-gray-900">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "faculty member" : "faculty members"}
            </>
          )}
        </div>
      </div>

      {/* Faculty Cards Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-xs space-y-3">
          <p className="text-base font-bold text-gray-900">
            {pick("No faculty members found", "কোনো শিক্ষক পাওয়া যায়নি")}
          </p>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
            {pick(
              "No teachers matched your current filter or search query. Try adjusting your keywords or viewing all departments.",
              "আপনার বর্তমান সার্চ বা ফিল্টারের সাথে কোনো শিক্ষকের তথ্য মেলেনি। অনুগ্রহ করে ভিন্ন শব্দ দিয়ে খুঁজুন অথবা সকল বিভাগ দেখুন।"
            )}
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStream("all");
              }}
              className="rounded-lg bg-teal-800 px-4 py-2 text-xs font-bold text-white hover:bg-teal-900 transition"
            >
              {pick("Reset Filters", "ফিল্টার রিসেট করুন")}
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => (
            <div
              key={t.id}
              className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-teal-400 hover:shadow-lg"
            >
              <div className="flex items-start gap-4">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-teal-50 border border-teal-100 flex items-center justify-center font-bold text-teal-800 text-xl shadow-xs">
                  {t.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={t.photo_url}
                      alt={t.full_name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    t.full_name.charAt(0)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-base leading-snug group-hover:text-teal-700 transition">
                    {t.full_name}
                  </h3>
                  {t.bangla_name && (
                    <p className="text-xs text-gray-500 mt-0.5">{t.bangla_name}</p>
                  )}
                  <p className="text-xs font-semibold text-teal-800 mt-1">{t.designation}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <span className="inline-block rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                      {t.department}
                    </span>
                    {t.is_head_of_department && (
                      <span className="inline-block rounded-md bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 whitespace-nowrap">
                        👑 {pick("HOD", "বিভাগীয় প্রধান")}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-gray-100 pt-3 space-y-1.5 text-xs text-gray-600 flex-1">
                {t.highest_degree && (
                  <div>
                    <strong className="text-gray-900">
                      {pick("Highest Degree:", "সর্বোচ্চ ডিগ্রি:")}
                    </strong>{" "}
                    {t.highest_degree}
                  </div>
                )}
                {t.institution && (
                  <div className="text-[11px] text-gray-500">{t.institution}</div>
                )}
                {t.specialization && (
                  <div className="text-[11px] text-gray-500 line-clamp-1">
                    <strong className="text-gray-700">
                      {pick("Specialization:", "বিশেষজ্ঞতা:")}
                    </strong>{" "}
                    {t.specialization}
                  </div>
                )}
                {t.assigned_subjects && t.assigned_subjects.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[11px] text-gray-400 block mb-1">
                      {pick("Subjects:", "পাঠদানের বিষয়:")}
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {t.assigned_subjects.slice(0, 2).map((s, idx) => (
                        <span
                          key={idx}
                          className="bg-gray-100 text-gray-700 rounded px-1.5 py-0.5 text-[10px]"
                        >
                          {s}
                        </span>
                      ))}
                      {t.assigned_subjects.length > 2 && (
                        <span className="text-[10px] text-gray-400">
                          {locale === "bn"
                            ? `+আরও ${formatLocaleNumber(locale, t.assigned_subjects.length - 2)}টি`
                            : `+${t.assigned_subjects.length - 2} more`}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 border-t border-gray-100 pt-3 flex items-center justify-between gap-2">
                <span className="text-xs text-gray-500">
                  {t.experience_years
                    ? locale === "bn"
                      ? `${formatLocaleNumber(locale, t.experience_years)} বছরের অভিজ্ঞতা`
                      : `${t.experience_years} yrs experience`
                    : pick("Senior Faculty", "অভিজ্ঞ শিক্ষক")}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedTeacher(t)}
                  className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition whitespace-nowrap"
                >
                  {pick("View Full Profile →", "বিস্তারিত প্রোফাইল →")}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detailed Modal */}
      {selectedTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedTeacher.full_name}
          onClick={() => setSelectedTeacher(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl rounded-2xl bg-white shadow-2xl my-8 overflow-hidden"
          >
            <div className="bg-gradient-to-r from-teal-800 to-emerald-900 p-6 text-white relative">
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                aria-label={pick("Close profile", "প্রোফাইল বন্ধ করুন")}
                className="absolute top-4 right-4 rounded-lg bg-white/10 p-1.5 text-white hover:bg-white/20"
              >
                ✕
              </button>
              <div className="flex items-center gap-4 pr-8">
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-white/60 bg-teal-700 flex items-center justify-center text-2xl font-bold">
                  {selectedTeacher.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selectedTeacher.photo_url}
                      alt={selectedTeacher.full_name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    selectedTeacher.full_name.charAt(0)
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-xl font-bold leading-snug">{selectedTeacher.full_name}</h2>
                  {selectedTeacher.bangla_name && (
                    <p className="text-sm text-teal-100">{selectedTeacher.bangla_name}</p>
                  )}
                  <p className="text-xs text-teal-200 mt-1">
                    {selectedTeacher.designation} • {selectedTeacher.department}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-sm text-gray-700">
              {selectedTeacher.bio && (
                <div>
                  <h4
                    className={`text-xs font-bold text-gray-500 mb-1 ${
                      locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
                    }`}
                  >
                    {pick("Academic Biography", "একাডেমিক পরিচিতি")}
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-lg border border-gray-100">
                    {selectedTeacher.bio}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-3 rounded-lg">
                <div>
                  <span className="text-gray-500">
                    {pick("Highest Qualification:", "সর্বোচ্চ শিক্ষাগত যোগ্যতা:")}
                  </span>
                  <p className="font-semibold text-gray-900">
                    {selectedTeacher.highest_degree || pick("N/A", "প্রযোজ্য নয়")}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">
                    {pick("Graduating Institution:", "শিক্ষা প্রতিষ্ঠান:")}
                  </span>
                  <p className="font-semibold text-gray-900">
                    {selectedTeacher.institution || pick("N/A", "প্রযোজ্য নয়")}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">
                    {pick("Specialization:", "বিশেষজ্ঞতা:")}
                  </span>
                  <p className="font-semibold text-gray-900">
                    {selectedTeacher.specialization || pick("N/A", "প্রযোজ্য নয়")}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">
                    {pick("Total Teaching Experience:", "মোট শিক্ষকতার অভিজ্ঞতা:")}
                  </span>
                  <p className="font-semibold text-gray-900">
                    {locale === "bn"
                      ? `${formatLocaleNumber(locale, selectedTeacher.experience_years || 0)} বছর`
                      : `${selectedTeacher.experience_years || 0} Years`}
                  </p>
                </div>
              </div>

              {selectedTeacher.assigned_subjects && selectedTeacher.assigned_subjects.length > 0 && (
                <div>
                  <h4
                    className={`text-xs font-bold text-gray-500 mb-1.5 ${
                      locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
                    }`}
                  >
                    {pick("Courses & Subjects Taught", "পাঠদানের কোর্স ও বিষয়সমূহ")}
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTeacher.assigned_subjects.map((sub, idx) => (
                      <span
                        key={idx}
                        className="rounded-md bg-teal-50 border border-teal-200 px-2.5 py-1 text-xs font-medium text-teal-900"
                      >
                        {sub}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-3 rounded-lg">
                <div>
                  <span className="text-gray-500">{pick("Email:", "ইমেইল:")}</span>
                  <p className="font-semibold text-gray-900 break-all">
                    {selectedTeacher.email || pick("N/A", "প্রযোজ্য নয়")}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">
                    {pick("Campus Office:", "ক্যাম্পাস অফিস:")}
                  </span>
                  <p className="font-semibold text-gray-900">
                    {selectedTeacher.room_number ||
                      pick("Main Academic Building", "প্রধান একাডেমিক ভবন")}
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 bg-gray-50 p-4 text-right">
              <button
                type="button"
                onClick={() => setSelectedTeacher(null)}
                className="rounded-lg bg-teal-800 px-5 py-2 text-xs font-bold text-white hover:bg-teal-900"
              >
                {pick("Close Profile", "বন্ধ করুন")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
