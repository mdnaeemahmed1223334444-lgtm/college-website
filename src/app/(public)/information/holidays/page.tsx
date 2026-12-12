import Link from "next/link";
import { getHolidays } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeMonthShort,
  pick,
  toBanglaDigits,
  type Locale,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE, getDhakaDate } from "@/lib/utils/datetime";

function formatHolidayDate(raw: string, locale: Locale): string {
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

function localizeHolidayType(locale: Locale, type?: string | null): string {
  if (!type || locale !== "bn") return type || "";
  const map: Record<string, string> = {
    national: "জাতীয়",
    religious: "ধর্মীয়",
    academic: "একাডেমিক",
    cultural: "সাংস্কৃতিক",
    general: "সাধারণ",
  };
  return map[type.toLowerCase().trim()] || type;
}

export default async function PublicHolidaysPage() {
  const currentYear = Number(getDhakaDate().slice(0, 4)) || new Date().getFullYear();
  const [holidays, locale] = await Promise.all([
    getHolidays(currentYear),
    getServerLocale(),
  ]);
  const totalOffDays = holidays.reduce((acc, h) => acc + h.total_days, 0);
  const displayYear = locale === "bn" ? toBanglaDigits(currentYear) : String(currentYear);

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-blue-600">
          {pick(locale, "Home", "হোম")}
        </Link>
        <span>/</span>
        <Link href="/information" className="hover:text-blue-600">
          {pick(locale, "Information", "তথ্য কেন্দ্র")}
        </Link>
        <span>/</span>
        <span className="font-semibold text-gray-800">
          {pick(locale, "Academic Holidays", "ছুটির তালিকা")}
        </span>
      </nav>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
            {pick(
              locale,
              `Academic & National Holidays ${displayYear}`,
              `একাডেমিক ও জাতীয় ছুটির তালিকা ${displayYear}`
            )}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {pick(
              locale,
              "Official annual holiday schedule approved by the College Academic Council and Education Board.",
              "কলেজ একাডেমিক কাউন্সিল ও শিক্ষা বোর্ড কর্তৃক অনুমোদিত বার্ষিক ছুটির তালিকা।"
            )}
          </p>
        </div>
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3 text-center sm:text-right shrink-0">
          <div className="text-xs font-semibold text-blue-900">
            {pick(locale, "Total Approved Holidays", "মোট অনুমোদিত ছুটি")}
          </div>
          <div className="text-2xl font-bold text-blue-700">
            {pick(
              locale,
              `${totalOffDays} ${totalOffDays === 1 ? "Day" : "Days"}`,
              `${toBanglaDigits(totalOffDays)} দিন`
            )}
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs text-gray-600">
            <thead
              className={`border-b bg-gray-50 text-[11px] font-semibold text-gray-500 ${
                locale === "bn" ? "" : "uppercase"
              }`}
            >
              <tr>
                <th className="px-5 py-3.5">{pick(locale, "Occasion / Holiday", "উপলক্ষ / ছুটি")}</th>
                <th className="px-5 py-3.5">{pick(locale, "From", "শুরু")}</th>
                <th className="px-5 py-3.5">{pick(locale, "To", "শেষ")}</th>
                <th className="px-5 py-3.5">{pick(locale, "Total Days", "মোট দিন")}</th>
                <th className="px-5 py-3.5">{pick(locale, "Type", "ধরন")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-10 text-center text-gray-400">
                    {pick(
                      locale,
                      `No holidays scheduled for ${displayYear} yet. Please check back later.`,
                      `${displayYear} সালের জন্য এখনো কোনো ছুটির তালিকা প্রকাশিত হয়নি। অনুগ্রহ করে পরে আবার দেখুন।`
                    )}
                  </td>
                </tr>
              ) : (
                holidays.map((h) => (
                  <tr key={h.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-4">
                      <div className="font-bold text-gray-900 text-sm">{h.title}</div>
                      {h.description && (
                        <div className="text-[11px] text-gray-400 mt-0.5">{h.description}</div>
                      )}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-mono text-gray-700">
                      {formatHolidayDate(h.start_date, locale)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-mono text-gray-700">
                      {formatHolidayDate(h.end_date, locale)}
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-bold text-gray-800">
                      {pick(
                        locale,
                        `${h.total_days} ${h.total_days > 1 ? "days" : "day"}`,
                        `${toBanglaDigits(h.total_days)} দিন`
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`whitespace-nowrap rounded px-2.5 py-1 text-[10px] font-bold ${
                          locale === "bn" ? "" : "uppercase tracking-wider"
                        } ${
                          h.type === "National"
                            ? "bg-red-50 text-red-700"
                            : h.type === "Religious"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-blue-50 text-blue-700"
                        }`}
                      >
                        {localizeHolidayType(locale, h.type)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
