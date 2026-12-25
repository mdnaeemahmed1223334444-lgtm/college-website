import Link from "next/link";
import TextAnimate from "@/components/ui/text-animate";
import { getNotices } from "@/features/content/queries";
import { getHomepageSettings } from "@/features/website/queries";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeMonthShort,
  localizeNoticeCategory,
  pick,
  toBanglaDigits,
} from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

export default async function HomeNotices() {
  const [notices, homepage, locale] = await Promise.all([
    getNotices({ limit: 4 }),
    getHomepageSettings(),
    getServerLocale(),
  ]);

  const cfg = homepage.noticesSection;
  const eyebrowText =
    locale === "bn" ? cfg?.eyebrowBn || "সর্বশেষ আপডেট" : cfg?.eyebrowEn || "Stay Informed";
  const titleText =
    locale === "bn"
      ? cfg?.titleBn || "সাম্প্রতিক নোটিশ ও ঘোষণা"
      : cfg?.titleEn || "Latest News & Announcements";
  const descriptionText =
    locale === "bn"
      ? cfg?.descriptionBn || "সরকারি বিজ্ঞপ্তি, পরীক্ষার রুটিন এবং একাডেমিক নোটিশ সম্পর্কে সর্বদা অবগত থাকুন।"
      : cfg?.descriptionEn || "Keep up with official circulars, examination routines, and academic notices.";
  const ctaText =
    locale === "bn"
      ? cfg?.ctaTextBn || "সকল নোটিশ দেখুন ↗"
      : cfg?.ctaTextEn || "VIEW ALL NOTICES ↗";

  function formatNoticeDate(dateStr?: string) {
    let rawDay = "24";
    let rawMonth = "NOV";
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
      }
    }
    return {
      day: locale === "bn" ? toBanglaDigits(rawDay) : rawDay,
      month: localizeMonthShort(locale, rawMonth),
    };
  }

  return (
    <section className="section" id="notices">
      <div className="max-w-7xl mx-auto px-4">
        {/* Section Heading */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
          <div className="section-heading mb-0">
            <span className="eyebrow">
              <TextAnimate text={eyebrowText} type="popIn" delay={0.05} />
            </span>
            <h2 className="section-title">
              <TextAnimate text={titleText} type="fadeInUp" delay={0.12} />
            </h2>
            <p className="section-description reveal">{descriptionText}</p>
            <div className="gold-line" />
          </div>

          <div className="mt-6 md:mt-0 reveal">
            <Link href="/notices" className="btn btn-outline !border-[#101f32]/30 !text-[#101f32] hover:!bg-[#101f32] hover:!text-white">
              {ctaText}
            </Link>
          </div>
        </div>

        {/* Notices Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 notice-grid">
          {notices.length === 0 ? (
            <div className="col-span-full bg-white p-12 text-center text-gray-500 border border-dashed border-[#e9e5dc]">
              {pick(locale, "No active notices published at this moment.", "এই মুহূর্তে কোনো নোটিশ প্রকাশিত হয়নি।")}
            </div>
          ) : (
            notices.map((n, i) => {
              const { day, month } = formatNoticeDate(n.published_at || n.created_at);
              const isPdf = n.attachment_url?.endsWith(".pdf");

              return (
                <Link
                  key={n.id}
                  href={`/notices?category=${encodeURIComponent(n.category)}`}
                  className={`notice-card reveal ${i % 2 === 1 ? "reveal-delay-1" : ""}`}
                >
                  {/* Rotating date block */}
                  <div className="notice-date">
                    <strong
                      style={
                        locale === "bn"
                          ? { fontFamily: "'Hind Siliguri', 'DM Sans', sans-serif" }
                          : undefined
                      }
                    >
                      {day}
                    </strong>
                    <small
                      style={
                        locale === "bn"
                          ? { letterSpacing: 0, textTransform: "none", fontSize: "11px" }
                          : undefined
                      }
                    >
                      {month}
                    </small>
                  </div>

                  {/* Content */}
                  <div className="notice-content flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <small>{localizeNoticeCategory(locale, n.category)}</small>
                      {n.is_urgent && (
                        <span className="rounded bg-red-100 px-1.5 py-0.5 text-[9px] font-bold text-red-700 animate-pulse">
                          {pick(locale, "Urgent", "জরুরি")}
                        </span>
                      )}
                      {isPdf && (
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-700">
                          PDF
                        </span>
                      )}
                    </div>

                    <h3>{n.title}</h3>

                    {n.content && (
                      <p className="line-clamp-2">
                        {n.content.replace(/<[^>]*>/g, "")}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
