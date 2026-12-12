import Link from "next/link";
import { getTeacherProfiles } from "@/features/staff/queries";
import { getBrandingSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  formatLocaleNumber,
  localizeCollegeName,
  localizeNavTitle,
  localizeStudyGroup,
  pick,
} from "@/lib/i18n/translations";

export const metadata = {
  title: "Academic Departments | About Us",
  description:
    "Explore the academic departments across Science, Business Studies, and Humanities streams.",
};

interface DepartmentItem {
  key: string;
  en: string;
  bn: string;
  descEn: string;
  descBn: string;
  matchKeys: string[];
}

interface StreamDivision {
  id: "science" | "business_studies" | "humanities";
  facultyHref: string;
  accentBg: string;
  accentBorder: string;
  badgeClass: string;
  summaryEn: string;
  summaryBn: string;
  departments: DepartmentItem[];
}

const STREAM_DIVISIONS: StreamDivision[] = [
  {
    id: "science",
    facultyHref: "/about/teachers/science",
    accentBg: "from-emerald-800 to-teal-900",
    accentBorder: "border-emerald-200/80",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    summaryEn:
      "Modern laboratory-backed learning in core sciences, mathematics, and digital technology preparing students for engineering, medical, and university tracks.",
    summaryBn:
      "আধুনিক গবেষণাগারভিত্তিক বিজ্ঞান, গণিত ও তথ্যপ্রযুক্তি শিক্ষা যা শিক্ষার্থীদের প্রকৌশল, চিকিৎসা ও উচ্চশিক্ষার জন্য যোগ্য করে গড়ে তোলে।",
    departments: [
      {
        key: "physics",
        en: "Physics",
        bn: "পদার্থবিজ্ঞান",
        descEn: "Mechanics, electricity, optics, and modern physics with dedicated practical labs.",
        descBn: "বলবিদ্যা, তড়িৎ, আলোকবিজ্ঞান ও আধুনিক পদার্থবিজ্ঞানের তত্ত্বীয় ও ব্যবহারিক শিক্ষা।",
        matchKeys: ["physics"],
      },
      {
        key: "chemistry",
        en: "Chemistry",
        bn: "রসায়ন",
        descEn: "Organic, inorganic, and analytical chemistry with hands-on laboratory experiments.",
        descBn: "জৈব, অজৈব ও বিশ্লেষণাত্মক রসায়ন এবং হাতে-কলমে গবেষণাগার অনুশীলন।",
        matchKeys: ["chemistry"],
      },
      {
        key: "mathematics",
        en: "Mathematics",
        bn: "উচ্চতর গণিত",
        descEn: "Algebra, calculus, geometry, and problem-solving for STEM excellence.",
        descBn: "বীজগণিত, ক্যালকুলাস, জ্যামিতি এবং উচ্চতর গাণিতিক বিশ্লেষণ দক্ষতা।",
        matchKeys: ["mathematics", "higher mathematics", "math"],
      },
      {
        key: "biology",
        en: "Biology",
        bn: "জীববিজ্ঞান",
        descEn: "Botany, zoology, genetics, and microscopy practicals for life sciences.",
        descBn: "উদ্ভিদবিজ্ঞান, প্রাণিবিজ্ঞান, জিনতত্ত্ব এবং আধুনিক ল্যাবরেটরি পর্যবেক্ষণ।",
        matchKeys: ["biology", "botany", "zoology"],
      },
      {
        key: "ict",
        en: "Information & Communication Technology",
        bn: "তথ্য ও যোগাযোগ প্রযুক্তি (আইসিটি)",
        descEn: "Programming fundamentals, web design, databases, and networking across all streams.",
        descBn: "প্রোগ্রামিং, ওয়েব ডিজাইন, ডেটাবেস এবং নেটওয়ার্কিং-এর আধুনিক ব্যবহারিক প্রশিক্ষণ।",
        matchKeys: ["information & communication technology", "ict", "computer"],
      },
    ],
  },
  {
    id: "business_studies",
    facultyHref: "/about/teachers/business-studies",
    accentBg: "from-[#101f32] to-[#1d3a5c]",
    accentBorder: "border-blue-200/80",
    badgeClass: "bg-blue-50 text-blue-800 border-blue-200",
    summaryEn:
      "Practical commerce, accounting, finance, and management education building future entrepreneurs, analysts, and corporate leaders.",
    summaryBn:
      "বাস্তবমুখী হিসাববিজ্ঞান, ফিন্যান্স, ব্যাংকিং ও ব্যবস্থাপনা শিক্ষা যা ভবিষ্যতের উদ্যোক্তা ও দক্ষ ব্যবসায়িক নেতৃত্ব তৈরি করে।",
    departments: [
      {
        key: "accounting",
        en: "Accounting",
        bn: "হিসাববিজ্ঞান",
        descEn: "Financial accounting, ledger systems, cost management, and financial reporting.",
        descBn: "আর্থিক হিসাবরক্ষণ, উৎপাদন ব্যয় হিসাব এবং আর্থিক বিবরণী বিশ্লেষণ।",
        matchKeys: ["accounting"],
      },
      {
        key: "management",
        en: "Business Organization & Management",
        bn: "ব্যবসায় সংগঠন ও ব্যবস্থাপনা",
        descEn: "Principles of management, entrepreneurship, organizational leadership, and business law.",
        descBn: "ব্যবস্থাপনা নীতি, উদ্যোক্তা উন্নয়ন, সাংগঠনিক নেতৃত্ব এবং ব্যবসায় আইন।",
        matchKeys: ["business organization & management", "management"],
      },
      {
        key: "finance",
        en: "Finance & Banking",
        bn: "ফিন্যান্স, ব্যাংকিং ও বিমা",
        descEn: "Corporate finance, banking operations, capital markets, and risk management.",
        descBn: "অর্থায়ন, ব্যাংকিং কার্যক্রম, পুঁজিবাজার এবং ঝুঁকি ও বিমা ব্যবস্থাপনা।",
        matchKeys: ["finance & banking", "finance", "banking"],
      },
    ],
  },
  {
    id: "humanities",
    facultyHref: "/about/teachers/humanities",
    accentBg: "from-amber-800 to-stone-900",
    accentBorder: "border-amber-200/80",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
    summaryEn:
      "Rich liberal arts, languages, economics, and social sciences cultivating articulate thinkers, researchers, and socially responsible citizens.",
    summaryBn:
      "ভাষা, সাহিত্য, অর্থনীতি ও সমাজবিজ্ঞানভিত্তিক সমৃদ্ধ শিক্ষা যা মননশীল চিন্তাবিদ ও দায়িত্বশীল নাগরিক গঠনে ভূমিকা রাখে।",
    departments: [
      {
        key: "bangla",
        en: "Bangla",
        bn: "বাংলা",
        descEn: "Bengali literature, grammar, creative writing, and linguistic heritage.",
        descBn: "বাংলা সাহিত্য, ব্যাকরণ, সৃজনশীল রচনা ও ভাষাগত ঐতিহ্য চর্চা।",
        matchKeys: ["bangla", "bengali"],
      },
      {
        key: "english",
        en: "English",
        bn: "ইংরেজি",
        descEn: "Communicative English, academic writing, grammar, and global literature.",
        descBn: "কমিউনিকেটিভ ইংরেজি, একাডেমিক রাইটিং এবং বিশ্বসাহিত্য অধ্যয়ন।",
        matchKeys: ["english"],
      },
      {
        key: "economics",
        en: "Economics",
        bn: "অর্থনীতি",
        descEn: "Microeconomics, macroeconomics, development studies, and Bangladesh economy.",
        descBn: "ব্যষ্টিক ও সামষ্টিক অর্থনীতি, উন্নয়ন অধ্যয়ন এবং বাংলাদেশের অর্থনীতি।",
        matchKeys: ["economics"],
      },
      {
        key: "civics",
        en: "Civics & Good Governance",
        bn: "পৌরনীতি ও সুশাসন",
        descEn: "Constitutional governance, citizenship rights, public policy, and political history.",
        descBn: "সংবিধান, নাগরিক অধিকার, সুশাসন ও রাজনৈতিক ইতিহাসের বিশ্লেষণ।",
        matchKeys: ["civics & good governance", "civics", "political science"],
      },
      {
        key: "sociology",
        en: "Sociology",
        bn: "সমাজবিজ্ঞান",
        descEn: "Social institutions, cultural dynamics, and contemporary social research.",
        descBn: "সামাজিক প্রতিষ্ঠান, সংস্কৃতি এবং সমসাময়িক সমাজ গবেষণা।",
        matchKeys: ["sociology", "social work"],
      },
      {
        key: "history",
        en: "History & Islamic History",
        bn: "ইতিহাস ও ইসলামের ইতিহাস",
        descEn: "National heritage, world civilizations, and Islamic history & culture.",
        descBn: "জাতীয় ইতিহাস, বিশ্বসভ্যতা এবং ইসলামের ইতিহাস ও সংস্কৃতি।",
        matchKeys: ["history & islamic history", "history", "islamic history"],
      },
    ],
  },
];

export default async function DepartmentsPage() {
  const [teachers, branding, locale] = await Promise.all([
    getTeacherProfiles(),
    getBrandingSettings(),
    getServerLocale(),
  ]);

  const visibleTeachers = teachers.filter((t) => t.show_on_website !== false);
  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const totalDepartments = STREAM_DIVISIONS.reduce((sum, s) => sum + s.departments.length, 0);

  const countTeachersForDept = (matchKeys: string[]) =>
    visibleTeachers.filter((t) => {
      const d = (t.department || "").trim().toLowerCase();
      return matchKeys.some((k) => d === k || d.includes(k));
    }).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb */}
      <nav
        aria-label={pick(locale, "Breadcrumb", "ব্রেডক্রাম্ব")}
        className="flex flex-wrap items-center gap-2 text-xs text-slate-500"
      >
        <Link href="/" className="hover:text-[#101f32] font-medium transition-colors">
          {pick(locale, "Home", "হোম")}
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/about" className="hover:text-[#101f32] font-medium transition-colors">
          {localizeNavTitle("/about", "About Us", locale)}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-[#101f32]">
          {localizeNavTitle("/about/departments", "Departments", locale)}
        </span>
      </nav>

      {/* Hero Header */}
      <div className="rounded-3xl bg-gradient-to-r from-[#101f32] via-[#1a3354] to-[#1e3a5f] p-6 sm:p-9 text-white shadow-lg border border-[#c5a46d]/25">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-3xl">
            <span
              className={`inline-block rounded-full bg-[#c5a46d]/20 border border-[#c5a46d]/40 px-3 py-1 text-xs font-semibold text-[#dfc89f] mb-3 ${
                locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
              }`}
            >
              {pick(locale, "Academic Structure", "একাডেমিক কাঠামো")}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {pick(locale, "Academic Departments", "একাডেমিক বিভাগসমূহ")}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-200 leading-relaxed">
              {pick(
                locale,
                `Explore the specialized academic departments at ${collegeName} across Science, Business Studies, and Humanities streams.`,
                `${collegeName}-এর বিজ্ঞান, ব্যবসায় শিক্ষা এবং মানবিক শাখার অন্তর্ভুক্ত একাডেমিক বিভাগসমূহ ও শিক্ষকমণ্ডলীর তথ্য জানুন।`
              )}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <strong className="block font-serif text-2xl font-bold text-[#dfc89f]">
                {formatLocaleNumber(locale, STREAM_DIVISIONS.length)}
              </strong>
              <span className="text-[11px] text-slate-200">
                {pick(locale, "Streams", "শাখা")}
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <strong className="block font-serif text-2xl font-bold text-[#dfc89f]">
                {formatLocaleNumber(locale, totalDepartments)}
              </strong>
              <span className="text-[11px] text-slate-200">
                {pick(locale, "Departments", "বিভাগ")}
              </span>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 text-center">
              <strong className="block font-serif text-2xl font-bold text-[#dfc89f]">
                {formatLocaleNumber(locale, visibleTeachers.length)}
              </strong>
              <span className="text-[11px] text-slate-200">
                {pick(locale, "Faculty", "শিক্ষক")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Stream Sections */}
      <div className="space-y-8">
        {STREAM_DIVISIONS.map((stream) => {
          const streamName = localizeStudyGroup(locale, stream.id);
          return (
            <section
              key={stream.id}
              className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden shadow-sm"
            >
              <div
                className={`bg-gradient-to-r ${stream.accentBg} px-6 py-5 text-white flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4`}
              >
                <div className="max-w-2xl">
                  <h2 className="font-serif text-xl sm:text-2xl font-bold text-white">
                    {pick(locale, `${streamName} Division`, `${streamName} শাখা`)}
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-white/85 leading-relaxed">
                    {pick(locale, stream.summaryEn, stream.summaryBn)}
                  </p>
                </div>
                <Link
                  href={stream.facultyHref}
                  className="self-start sm:self-auto shrink-0 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 px-4 py-2 text-xs font-bold text-white transition-colors whitespace-nowrap"
                >
                  {pick(locale, "View Faculty →", "শিক্ষকমণ্ডলী দেখুন →")}
                </Link>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stream.departments.map((dept) => {
                  const count = countTeachersForDept(dept.matchKeys);
                  return (
                    <div
                      key={dept.key}
                      className={`rounded-xl border ${stream.accentBorder} bg-slate-50/60 p-4 flex flex-col justify-between gap-3 hover:bg-white hover:shadow-md transition-all`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm sm:text-base font-bold text-[#101f32] leading-snug">
                            {pick(locale, dept.en, dept.bn)}
                          </h3>
                          {count > 0 && (
                            <span
                              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold whitespace-nowrap ${stream.badgeClass}`}
                            >
                              {locale === "bn"
                                ? `${formatLocaleNumber(locale, count)} জন শিক্ষক`
                                : `${count} Faculty`}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                          {pick(locale, dept.descEn, dept.descBn)}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
                        <span className="text-[11px] font-medium text-slate-400">
                          {streamName}
                        </span>
                        <Link
                          href={stream.facultyHref}
                          className="font-semibold text-[#101f32] hover:text-[#a6834b] transition-colors"
                        >
                          {pick(locale, "Meet Teachers →", "শিক্ষকদের দেখুন →")}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Bottom Quick Links */}
      <div className="rounded-2xl border border-[#c5a46d]/30 bg-white p-6 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="font-serif text-lg font-bold text-[#101f32]">
            {pick(
              locale,
              "Looking for Class Routines or Admissions?",
              "ক্লাস রুটিন বা ভর্তি সংক্রান্ত তথ্য খুঁজছেন?"
            )}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            {pick(
              locale,
              "Browse all faculty profiles, view published class schedules, or apply online for the upcoming session.",
              "সকল শিক্ষকের প্রোফাইল দেখুন, প্রকাশিত ক্লাস রুটিন জানুন অথবা আসন্ন শিক্ষাবর্ষের জন্য অনলাইনে ভর্তি আবেদন করুন।"
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            href="/about/teachers"
            className="rounded-xl bg-[#101f32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1b324e] transition-colors whitespace-nowrap"
          >
            {pick(locale, "All Faculty", "সকল শিক্ষকমণ্ডলী")}
          </Link>
          <Link
            href="/academic/class-routine"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            {pick(locale, "Class Routine", "ক্লাস রুটিন")}
          </Link>
          <Link
            href="/admission/apply"
            className="rounded-xl bg-[#c5a46d] px-4 py-2.5 text-xs font-bold text-[#101f32] hover:bg-[#dfc89f] transition-colors whitespace-nowrap"
          >
            {pick(locale, "Online Admission", "অনলাইন ভর্তি")}
          </Link>
        </div>
      </div>
    </div>
  );
}
