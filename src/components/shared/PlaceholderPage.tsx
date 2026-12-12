import Link from "next/link";
import { findNode, findParent } from "@/config/navigation";
import { getServerLocale } from "@/lib/i18n/server";
import { formatLocaleNumber, localizeNavTitle, pick, type Locale } from "@/lib/i18n/translations";

type Props = {
  href: string;
  /** Overrides (used by dynamic routes like /teacher/students/[studentId]) */
  title?: string;
  sections?: string[];
  backHref?: string;
  backLabel?: string;
};

const SECTION_BN_MAP: Record<string, string> = {
  "Personal Overview": "ব্যক্তিগত সারসংক্ষেপ",
  "Upcoming Events": "আসন্ন অনুষ্ঠান ও কার্যক্রম",
  "Important Notifications": "গুরুত্বপূর্ণ বিজ্ঞপ্তি",
  "Today's Classes": "আজকের ক্লাসসমূহ",
  "Pending Attendance": "অপেক্ষমাণ উপস্থিতি",
  "Pending Marks Submission": "অপেক্ষমাণ নম্বর জমাদান",
  "Recent Activities": "সাম্প্রতিক কার্যক্রম",
  Notifications: "বিজ্ঞপ্তি ও নোটিফিকেশন",
  "ALL students (every batch, group and status), read-only":
    "সকল শিক্ষার্থী (প্রতিটি ব্যাচ, বিভাগ ও অবস্থা), শুধুমাত্র পাঠযোগ্য",
  "Search & filter: Batch, Year, Group, Status":
    "অনুসন্ধান ও ফিল্টার: ব্যাচ, বর্ষ, বিভাগ, অবস্থা",
  "Open any student to see FULL details":
    "যেকোনো শিক্ষার্থীর বিস্তারিত তথ্য দেখুন",
  "Select Batch (running)": "চলমান ব্যাচ নির্বাচন",
  "Select Year (1st / 2nd)": "বর্ষ নির্বাচন (১ম / ২য়)",
  "Select Group (Science / Business Studies / Humanities)":
    "বিভাগ নির্বাচন (বিজ্ঞান / ব্যবসায় শিক্ষা / মানবিক)",
  "Select Date": "তারিখ নির্বাচন",
  "View Student List": "শিক্ষার্থীদের তালিকা দেখুন",
  "Mark Attendance (Present / Absent / Late / Excused)":
    "উপস্থিতি চিহ্নিত করুন (উপস্থিত / অনুপস্থিত / বিলম্ব / ছুটি)",
  "Save as Draft": "খসড়া হিসেবে সংরক্ষণ",
  "Submit Attendance": "উপস্থিতি জমা দিন",
  "Select Examination": "পরীক্ষা নির্বাচন",
  "Select Batch & Group": "ব্যাচ ও বিভাগ নির্বাচন",
  "Select Subject": "বিষয় নির্বাচন",
  "Student Marks Entry (Obtained / Maximum / Practical-Written)":
    "শিক্ষার্থীর নম্বর এন্ট্রি (প্রাপ্ত / সর্বোচ্চ / ব্যবহারিক-লিখিত)",
  "Submit Marks": "নম্বর জমা দিন",
};

function localizeSectionLabel(label: string, locale: Locale): string {
  if (locale !== "bn") return label;
  return SECTION_BN_MAP[label] || label;
}

/**
 * Clean, responsive Module Hub page used for category index pages and planned feature routes.
 * Admin routes (/admin/*) always stay strictly in English.
 */
export default async function PlaceholderPage({ href, title, sections, backHref, backLabel }: Props) {
  const isAdminRoute = href.startsWith("/admin");
  const isPortalRoute =
    isAdminRoute || href.startsWith("/student") || href.startsWith("/teacher");
  const locale: Locale = isAdminRoute ? "en" : await getServerLocale();

  const node = findNode(href);
  const parent = findParent(href);
  const back = backHref
    ? { href: backHref, title: backLabel ?? pick(locale, "Back", "ফিরে যান") }
    : parent
    ? { href: parent.href, title: localizeNavTitle(parent.href, parent.title, locale) }
    : null;
  const shownSections = sections ?? node?.sections;
  const rawTitle = title ?? node?.title ?? href;
  const pageTitle = title ? rawTitle : localizeNavTitle(href, rawTitle, locale);
  const hasChildren = Boolean(node?.children && node.children.length > 0);
  const siblingLinks = !isPortalRoute && !hasChildren && parent?.children ? parent.children : [];

  return (
    <div
      className={`w-full max-w-6xl mx-auto space-y-5 sm:space-y-6 ${
        !isPortalRoute ? "px-4 py-8 sm:px-6 lg:px-8" : ""
      }`}
    >
      {/* Breadcrumb on Public Website Routes */}
      {!isPortalRoute && (
        <nav
          aria-label={pick(locale, "Breadcrumb", "ব্রেডক্রাম্ব")}
          className="flex flex-wrap items-center gap-2 text-xs text-slate-500"
        >
          <Link href="/" className="hover:text-[#101f32] font-medium transition-colors">
            {pick(locale, "Home", "হোম")}
          </Link>
          {parent && (
            <>
              <span aria-hidden="true">/</span>
              <Link
                href={parent.href}
                className="hover:text-[#101f32] font-medium transition-colors"
              >
                {localizeNavTitle(parent.href, parent.title, locale)}
              </Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#101f32]">{pageTitle}</span>
        </nav>
      )}

      {/* Header Banner */}
      <div className="sp-enter profile-hero-sheen rounded-3xl border border-slate-200/90 bg-gradient-to-r from-[#101f32] via-[#1a3354] to-[#1e3a5f] p-5 sm:p-7 text-white shadow-md">
        {back && (
          <Link
            href={back.href}
            prefetch={false}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#dfc89f] hover:text-white mb-2.5 transition-colors"
          >
            <span aria-hidden="true">←</span>
            <span>{pick(locale, `Back to ${back.title}`, `${back.title}-এ ফিরে যান`)}</span>
          </Link>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="font-serif text-xl sm:text-3xl font-bold tracking-tight text-white">
              {pageTitle}
            </h1>
            {isPortalRoute ? (
              <p className="text-xs text-blue-100/85 mt-1 font-mono">{href}</p>
            ) : (
              <p className="text-xs sm:text-sm text-blue-100/90 mt-1.5 max-w-2xl leading-relaxed">
                {hasChildren
                  ? pick(
                      locale,
                      "Explore the sections below for complete academic and institutional information.",
                      "বিস্তারিত একাডেমিক ও প্রাতিষ্ঠানিক তথ্যের জন্য নিচের বিভাগগুলো দেখুন।"
                    )
                  : pick(
                      locale,
                      "Official college information and updates for this section.",
                      "এই বিভাগ সংক্রান্ত কলেজের অফিসিয়াল তথ্য ও হালনাগাদ।"
                    )}
              </p>
            )}
          </div>
          {hasChildren ? (
            <span className="self-start sm:self-auto shrink-0 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-bold text-blue-100 whitespace-nowrap">
              {locale === "bn"
                ? `${formatLocaleNumber(locale, node!.children!.length)}টি ${
                    isPortalRoute ? "উপ-বিভাগ" : "বিভাগ"
                  }`
                : `${node!.children!.length} ${isPortalRoute ? "Sub-modules" : "Sections"}`}
            </span>
          ) : (
            <span className="self-start sm:self-auto shrink-0 rounded-full bg-[#c5a46d]/25 border border-[#c5a46d]/40 px-3 py-1 text-xs font-bold text-[#f0d9ad] whitespace-nowrap">
              {isPortalRoute
                ? pick(locale, "Module Ready for Configuration", "মডিউল প্রস্তুত রয়েছে")
                : pick(locale, "Official Information", "অফিসিয়াল তথ্য")}
            </span>
          )}
        </div>
      </div>

      {/* Sub-module / Section Interactive Grid */}
      {hasChildren && (
        <div className="grid gap-3 sm:gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {node!.children!.map((c, idx) => (
            <div
              key={c.href}
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
              className="sp-enter sp-card-interactive rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs flex flex-col justify-between gap-3"
            >
              <Link
                href={c.href}
                prefetch={false}
                className="group flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
                    {localizeNavTitle(c.href, c.title, locale)}
                  </p>
                  {isPortalRoute && (
                    <p className="text-[11px] text-slate-400 font-mono truncate mt-1">{c.href}</p>
                  )}
                </div>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 group-hover:bg-[#101f32] group-hover:text-white text-slate-500 text-xs font-bold transition-all">
                  →
                </span>
              </Link>

              {c.children && c.children.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {c.children.map((sub) => (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      prefetch={false}
                      className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#c5a46d] hover:text-[#101f32] transition-colors"
                    >
                      {localizeNavTitle(sub.href, sub.title, locale)}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Helpful Public Information Card for leaf public routes */}
      {!isPortalRoute && !hasChildren && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm space-y-4">
            <h2 className="font-serif text-lg sm:text-xl font-bold text-[#101f32]">
              {pick(locale, "Information Update in Progress", "তথ্য হালনাগাদ কার্যক্রম চলমান")}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {pick(
                locale,
                `Detailed information for ${pageTitle} is being updated by the college administration. For immediate queries, schedules, or official notices, please check the Notice Board or contact our office.`,
                `“${pageTitle}” সংক্রান্ত বিস্তারিত তথ্য কলেজ প্রশাসন কর্তৃক হালনাগাদ করা হচ্ছে। তাৎক্ষণিক তথ্য, সময়সূচী বা অফিসিয়াল বিজ্ঞপ্তির জন্য অনুগ্রহ করে নোটিশ বোর্ড দেখুন অথবা আমাদের প্রশাসনিক অফিসে যোগাযোগ করুন।`
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/notices"
                className="rounded-xl bg-[#101f32] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#1b324e] transition-colors"
              >
                {pick(locale, "View Notice Board", "নোটিশ বোর্ড দেখুন")}
              </Link>
              <Link
                href="/contact"
                className="rounded-xl border border-[#c5a46d] bg-[#c5a46d]/10 px-4 py-2.5 text-xs font-bold text-[#101f32] hover:bg-[#c5a46d]/20 transition-colors"
              >
                {pick(locale, "Contact College Office", "কলেজ অফিসে যোগাযোগ")}
              </Link>
            </div>
          </div>

          {siblingLinks.length > 0 && (
            <aside className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
              <h3
                className={`text-xs font-bold text-slate-500 mb-3 pb-2 border-b border-slate-100 ${
                  locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
                }`}
              >
                {pick(locale, "Related Pages", "সম্পর্কিত পৃষ্ঠাসমূহ")}
              </h3>
              <ul className="space-y-1 text-xs">
                {siblingLinks.map((link) => {
                  const isActive = link.href === href;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        prefetch={false}
                        className={`block rounded-lg px-3 py-2 font-medium transition-colors ${
                          isActive
                            ? "bg-[#101f32] text-[#dfc89f] font-semibold"
                            : "text-slate-700 hover:bg-slate-100 hover:text-[#101f32]"
                        }`}
                      >
                        {localizeNavTitle(link.href, link.title, locale)}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </aside>
          )}
        </div>
      )}

      {/* Planned Capabilities / Overview Checklist */}
      {shownSections && shownSections.length > 0 && (
        <div className="sp-enter rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <h2
            className={`text-xs font-extrabold text-slate-500 mb-3 ${
              locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
            }`}
          >
            {pick(locale, "Included Module Capabilities", "অন্তর্ভুক্ত সুবিধাসমূহ")}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {shownSections.map((s) => (
              <li
                key={s}
                className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 border border-slate-100 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700"
              >
                <span className="text-emerald-600 font-bold mt-0.5">✓</span>
                <span>{localizeSectionLabel(s, locale)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
