import Link from "next/link";
import { getCareerCirculars } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeMonthShort,
  pick,
  toBanglaDigits,
  type Locale,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

function formatCareerDate(raw: string, locale: Locale): string {
  let dt: Date;
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) {
    const [y, m, d] = raw.trim().split("-").map(Number);
    dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  } else {
    dt = new Date(raw);
  }
  if (Number.isNaN(dt.getTime())) return raw;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: DHAKA_TIMEZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatToParts(dt);

  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;

  if (locale === "bn") {
    return `${toBanglaDigits(map.day || "")} ${localizeMonthShort("bn", map.month || "")} ${toBanglaDigits(map.year || "")}`;
  }
  return `${map.month} ${map.day}, ${map.year}`;
}

function localizeEmploymentType(locale: Locale, type?: string | null): string {
  if (!type || locale !== "bn") return type || "";
  const map: Record<string, string> = {
    "full-time": "পূর্ণকালীন",
    "full time": "পূর্ণকালীন",
    "part-time": "খণ্ডকালীন",
    "part time": "খণ্ডকালীন",
    contract: "চুক্তিভিত্তিক",
    contractual: "চুক্তিভিত্তিক",
    temporary: "অস্থায়ী",
    permanent: "স্থায়ী",
    guest: "অতিথি শিক্ষক",
  };
  return map[type.toLowerCase().trim()] || type;
}

export default async function PublicCareerPage() {
  const [circulars, locale] = await Promise.all([
    getCareerCirculars(),
    getServerLocale(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-blue-600">
          {pick(locale, "Home", "হোম")}
        </Link>
        <span>/</span>
        <span className="font-semibold text-gray-800">
          {pick(locale, "Careers & Vacancies", "ক্যারিয়ার ও নিয়োগ")}
        </span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
            {pick(locale, "Career Opportunities", "ক্যারিয়ার ও নিয়োগ বিজ্ঞপ্তি")}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {pick(
              locale,
              "Join our dedicated academic faculty and administrative team in shaping tomorrow's leaders.",
              "ভবিষ্যৎ নেতৃত্ব গঠনে আমাদের নিবেদিতপ্রাণ শিক্ষকমণ্ডলী ও প্রশাসনিক দলে যোগ দিন।"
            )}
          </p>
        </div>
        <div className="rounded bg-emerald-50 border border-emerald-200 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 self-start sm:self-center shrink-0">
          {pick(
            locale,
            `${circulars.length} ${circulars.length === 1 ? "Open Job Posting" : "Open Job Postings"}`,
            `${toBanglaDigits(circulars.length)}টি চলমান নিয়োগ বিজ্ঞপ্তি`
          )}
        </div>
      </div>

      <div className="space-y-4">
        {circulars.length === 0 ? (
          <div className="rounded-lg border bg-white p-12 text-center text-gray-400">
            {pick(
              locale,
              "No vacancies currently open. Please check back later.",
              "বর্তমানে কোনো শূন্যপদ নেই। অনুগ্রহ করে পরে আবার দেখুন।"
            )}
          </div>
        ) : (
          circulars.map((c) => (
            <div key={c.id} className="rounded-xl border border-gray-200 bg-white p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-3">
                <div>
                  <span
                    className={`rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-800 ${
                      locale === "bn" ? "" : "uppercase"
                    }`}
                  >
                    {localizeEmploymentType(locale, c.employment_type)}
                  </span>
                  <h2 className="text-xl font-bold text-gray-900 mt-1">{c.title}</h2>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {pick(locale, "Position:", "পদ:")} <strong>{c.post_name}</strong> •{" "}
                    {pick(locale, "Vacancy:", "শূন্যপদ:")}{" "}
                    <strong>{locale === "bn" ? toBanglaDigits(c.vacancy) : c.vacancy}</strong>
                  </div>
                </div>

                <div className="text-left sm:text-right shrink-0">
                  <div className="text-xs font-semibold text-red-600">
                    {pick(locale, "Deadline:", "আবেদনের শেষ তারিখ:")}{" "}
                    {formatCareerDate(c.deadline, locale)}
                  </div>
                  {c.circular_file_url && (
                    <a
                      href={c.circular_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      <span>📥</span>{" "}
                      {pick(locale, "Official Circular PDF", "অফিসিয়াল নিয়োগ বিজ্ঞপ্তি (PDF)")}
                    </a>
                  )}
                </div>
              </div>

              {c.requirements && (
                <div>
                  <h3
                    className={`text-xs font-bold text-gray-700 ${
                      locale === "bn" ? "" : "uppercase tracking-wider"
                    }`}
                  >
                    {pick(locale, "Requirements", "যোগ্যতা ও অভিজ্ঞতা")}
                  </h3>
                  <p className="mt-1 text-xs text-gray-600 leading-relaxed whitespace-pre-line">
                    {c.requirements}
                  </p>
                </div>
              )}

              {c.application_instructions && (
                <div className="rounded-lg bg-gray-50 p-4 border text-xs text-gray-700">
                  <span className="font-bold text-gray-900">
                    {pick(locale, "How to Apply: ", "আবেদনের নিয়মাবলী: ")}
                  </span>
                  {c.application_instructions}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
