import Link from "next/link";
import { getNewsEvents } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeDayName,
  localizeMonthShort,
  pick,
  toBanglaDigits,
  type Locale,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

function formatNewsDate(raw: string, locale: Locale, includeWeekday = false): string {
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
    weekday: includeWeekday ? "long" : undefined,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).formatToParts(dt);

  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;

  if (locale === "bn") {
    const weekday = includeWeekday && map.weekday ? `${localizeDayName("bn", map.weekday)}, ` : "";
    return `${weekday}${toBanglaDigits(map.day || "")} ${localizeMonthShort("bn", map.month || "")} ${toBanglaDigits(map.year || "")}`;
  }

  const weekday = includeWeekday && map.weekday ? `${map.weekday.slice(0, 3)}, ` : "";
  return `${weekday}${map.month} ${map.day}, ${map.year}`;
}

function localizeNewsCategory(locale: Locale, category?: string | null): string {
  if (!category || locale !== "bn") return category || "";
  const map: Record<string, string> = {
    achievement: "অর্জন",
    cultural: "সাংস্কৃতিক",
    academic: "একাডেমিক",
    sports: "ক্রীড়া",
    seminar: "সেমিনার",
    general: "সাধারণ",
    notice: "নোটিশ",
    admission: "ভর্তি",
  };
  return map[category.toLowerCase().trim()] || category;
}

export default async function PublicNewsEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const [{ type }, locale] = await Promise.all([searchParams, getServerLocale()]);
  const items = await getNewsEvents({
    type: type === "news" || type === "event" ? type : undefined,
  });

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
          {pick(locale, "News & Events", "সংবাদ ও অনুষ্ঠান")}
        </span>
      </nav>

      <div className="border-b pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          {pick(locale, "Campus News & Events", "ক্যাম্পাস সংবাদ ও অনুষ্ঠান")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            locale,
            "Discover student accomplishments, cultural highlights, departmental seminars, and upcoming functions.",
            "শিক্ষার্থীদের অর্জন, সাংস্কৃতিক কার্যক্রম, বিভাগীয় সেমিনার এবং আসন্ন অনুষ্ঠানসমূহের সর্বশেষ তথ্য।"
          )}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <Link
          href="/information/news-events"
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            !type ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          {pick(locale, "All Stories", "সকল সংবাদ ও অনুষ্ঠান")}
        </Link>
        <Link
          href="/information/news-events?type=news"
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            type === "news" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          {pick(locale, "News & Press", "সংবাদ")}
        </Link>
        <Link
          href="/information/news-events?type=event"
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
            type === "event" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          {pick(locale, "Upcoming & Past Events", "অনুষ্ঠানসমূহ")}
        </Link>
      </div>

      {/* Stories Grid */}
      {items.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center shadow-xs">
          <p className="text-sm font-semibold text-gray-700">
            {pick(
              locale,
              "No news or events found in this category.",
              "এই বিভাগে কোনো সংবাদ বা অনুষ্ঠান পাওয়া যায়নি।"
            )}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            {pick(
              locale,
              "Please check back soon or view all stories.",
              "অনুগ্রহ করে পরে আবার দেখুন অথবা সকল সংবাদ ও অনুষ্ঠান দেখুন।"
            )}
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs transition hover:shadow-md"
            >
              <div>
                {item.cover_image_url ? (
                  <div
                    className="h-48 w-full bg-cover bg-center"
                    style={{ backgroundImage: `url(${item.cover_image_url})` }}
                  />
                ) : (
                  <div className="flex h-40 items-center justify-center bg-gray-100 text-gray-400 text-xs">
                    {pick(locale, "No Image Available", "কোনো ছবি উপলব্ধ নেই")}
                  </div>
                )}

                <div className="p-5 space-y-2">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span
                      className={`rounded px-2.5 py-0.5 text-[10px] font-bold ${
                        locale === "bn" ? "" : "uppercase tracking-wider"
                      } ${
                        item.type === "event"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-blue-100 text-blue-800"
                      }`}
                    >
                      {item.type === "event"
                        ? pick(locale, "Event", "অনুষ্ঠান")
                        : pick(locale, "News", "সংবাদ")}
                    </span>
                    <span className="text-gray-400">
                      {localizeNewsCategory(locale, item.category)}
                    </span>
                  </div>

                  <h2 className="text-base font-bold text-gray-900 leading-snug line-clamp-2">
                    {item.title}
                  </h2>

                  {item.summary && (
                    <p className="text-xs text-gray-600 line-clamp-3 leading-relaxed">
                      {item.summary}
                    </p>
                  )}

                  {item.event_date && (
                    <div className="pt-2 text-xs text-gray-500 font-medium">
                      📅 {formatNewsDate(item.event_date, locale, true)}
                      {item.venue ? ` • 📍 ${item.venue}` : ""}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t px-5 py-3.5 bg-gray-50 text-xs text-gray-500 flex items-center justify-between gap-2">
                <span>
                  {pick(locale, "Published:", "প্রকাশিত:")}{" "}
                  {item.published_at
                    ? formatNewsDate(item.published_at, locale)
                    : pick(locale, "Recent", "সাম্প্রতিক")}
                </span>
                <span className="font-medium text-gray-600">
                  {item.type === "event"
                    ? pick(locale, "Campus Event", "ক্যাম্পাস অনুষ্ঠান")
                    : pick(locale, "Campus News", "ক্যাম্পাস সংবাদ")}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
