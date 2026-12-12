import Link from "next/link";
import { getNotices } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeMonthShort,
  localizeNoticeCategory,
  pick,
  toBanglaDigits,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

export const metadata = {
  title: "Notices & Circulars",
  description: "Official notices, circulars, exam schedules, and academic announcements.",
};

export default async function PublicNoticesPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, locale] = await Promise.all([searchParams, getServerLocale()]);
  const notices = await getNotices({ category: category || "all" });

  const categories = ["all", "Academic", "Admission", "Examination", "General", "Administrative"];

  function formatNoticeDate(dateStr?: string) {
    let rawDay = "24";
    let rawMonth = "NOV";
    let rawYear = "2026";
    if (dateStr) {
      const d = new Date(dateStr);
      if (!Number.isNaN(d.getTime())) {
        rawDay = new Intl.DateTimeFormat("en-US", {
          timeZone: DHAKA_TIMEZONE,
          day: "2-digit",
        }).format(d);
        rawMonth = new Intl.DateTimeFormat("en-US", {
          timeZone: DHAKA_TIMEZONE,
          month: "short",
        })
          .format(d)
          .toUpperCase();
        rawYear = new Intl.DateTimeFormat("en-US", {
          timeZone: DHAKA_TIMEZONE,
          year: "numeric",
        }).format(d);
      }
    }
    return {
      day: locale === "bn" ? toBanglaDigits(rawDay) : rawDay,
      month: localizeMonthShort(locale, rawMonth),
      year: locale === "bn" ? toBanglaDigits(rawYear) : rawYear,
    };
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 space-y-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-[#7b8490]">
        <Link href="/" className="hover:text-[#101f32]">{pick(locale, "Home", "হোম")}</Link>
        <span>/</span>
        <span className="font-semibold text-[#101f32]">{pick(locale, "Notices", "নোটিশ বোর্ড")}</span>
      </nav>

      {/* Header */}
      <div className="bg-[#101f32] p-8 sm:p-10 text-white relative overflow-hidden border border-[#c5a46d]/30 shadow-xl reveal">
        <div className="relative z-10">
          <span className="eyebrow text-[#dfc89f]">
            {pick(locale, "Official Communications", "প্রাতিষ্ঠানিক বিজ্ঞপ্তি")}
          </span>
          <h1 className="font-serif text-3xl sm:text-4xl font-normal leading-tight text-white mb-2">
            {pick(locale, "Notices & Circulars", "নোটিশ ও বিজ্ঞপ্তি")}
          </h1>
          <p className="text-[#aeb8c4] text-sm max-w-xl leading-relaxed">
            {pick(
              locale,
              "All formal notices, examination routines, holiday schedules, and institutional announcements.",
              "সকল সরকারি নোটিশ, পরীক্ষার রুটিন, ছুটির তালিকা এবং কলেজের গুরুত্বপূর্ণ ঘোষণাসমূহ।"
            )}
          </p>
          <div className="gold-line" />
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2 reveal">
        {categories.map((c) => {
          const isActive = (!category && c === "all") || category?.toLowerCase() === c.toLowerCase();
          return (
            <Link
              key={c}
              href={c === "all" ? "/notices" : `/notices?category=${encodeURIComponent(c)}`}
              className={`whitespace-nowrap px-4 py-2 text-xs font-bold transition cursor-pointer ${
                locale === "bn" ? "tracking-normal normal-case" : "uppercase tracking-wider"
              } ${
                isActive
                  ? "bg-[#c5a46d] text-[#101f32] shadow-md"
                  : "bg-white border border-[#e9e5dc] text-[#283444] hover:border-[#c5a46d] hover:text-[#c5a46d]"
              }`}
            >
              {localizeNoticeCategory(locale, c)}
            </Link>
          );
        })}
      </div>

      {/* Notices Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 notice-grid">
        {notices.length === 0 ? (
          <div className="col-span-full bg-white border border-[#e9e5dc] p-12 text-center text-[#7b8490]">
            <p className="text-base font-semibold text-[#101f32]">
              {pick(locale, "No notices in this category", "এই বিভাগে কোনো নোটিশ নেই")}
            </p>
            <p className="text-xs text-[#7b8490] mt-1">
              {pick(
                locale,
                "Please check back soon or browse all categories.",
                "অনুগ্রহ করে পরে আবার দেখুন অথবা সকল নোটিশ দেখুন।"
              )}
            </p>
          </div>
        ) : (
          notices.map((notice, i) => {
            const { day, month } = formatNoticeDate(notice.published_at || notice.created_at);
            const isPdf = notice.attachment_type === "pdf" || notice.attachment_url?.endsWith(".pdf");

            return (
              <div
                key={notice.id}
                className={`notice-card reveal flex items-start gap-4 ${i % 2 === 1 ? "reveal-delay-1" : ""}`}
              >
                {/* Rotating date block */}
                <div className="notice-date">
                  <strong>{day}</strong>
                  <small style={locale === "bn" ? { fontSize: "11px" } : undefined}>{month}</small>
                </div>

                <div className="notice-content flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <small>{localizeNoticeCategory(locale, notice.category)}</small>
                    {notice.is_urgent && (
                      <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700 animate-pulse">
                        🚨 {pick(locale, "Urgent", "জরুরি")}
                      </span>
                    )}
                    {notice.is_pinned && (
                      <span className="rounded bg-purple-100 px-1.5 py-0.5 text-[9px] font-semibold text-purple-700">
                        📌 {pick(locale, "Pinned", "পিন করা")}
                      </span>
                    )}
                  </div>

                  <h3>{notice.title}</h3>

                  {notice.content && (
                    <p className="line-clamp-3">
                      {notice.content.replace(/<[^>]*>/g, "")}
                    </p>
                  )}

                  {notice.attachment_url && (
                    <div className="mt-4 pt-3 border-t border-[#e9e5dc] flex items-center gap-3">
                      <a
                        href={`${notice.attachment_url}${notice.attachment_url.includes("?") ? "&" : "?"}download=1`}
                        download
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c5a46d] hover:text-[#101f32] transition"
                      >
                        {isPdf
                          ? pick(locale, "📄 Download Official PDF", "📄 অফিসিয়াল পিডিএফ ডাউনলোড")
                          : pick(locale, "📥 Download File", "📥 ফাইল ডাউনলোড")}
                      </a>
                      <a
                        href={notice.attachment_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-gray-400 hover:text-gray-600 underline"
                      >
                        {pick(locale, "View in browser ↗", "ব্রাউজারে দেখুন ↗")}
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
