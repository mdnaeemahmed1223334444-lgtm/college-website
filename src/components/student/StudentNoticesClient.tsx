"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { StaggerReveal } from "@/components/student/motion/MotionPrimitives";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { localizeNoticeCategory, toBanglaDigits } from "@/lib/i18n/translations";
import { DHAKA_TIMEZONE } from "@/lib/utils/datetime";

export interface StudentNoticeRecord {
  id: string;
  title: string;
  category?: string | null;
  published_at?: string | null;
  content?: string | null;
  attachment_url?: string | null;
  is_urgent?: boolean;
  is_pinned?: boolean;
}

function categoryBadge(category?: string | null) {
  const colors: Record<string, string> = {
    Admission: "bg-purple-100 text-purple-800",
    Examination: "bg-red-100 text-red-800",
    Academic: "bg-blue-100 text-blue-800",
    General: "bg-slate-100 text-slate-700",
    Event: "bg-amber-100 text-amber-800",
    Urgent: "bg-rose-100 text-rose-800",
  };
  return colors[category || ""] || "bg-slate-100 text-slate-700";
}

export default function StudentNoticesClient({ notices }: { notices: StudentNoticeRecord[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [search, setSearch] = useState("");
  const [activeNotice, setActiveNotice] = useState<StudentNoticeRecord | null>(null);
  const { locale, pick } = useLanguage();

  const categories = useMemo(() => {
    const set = new Set<string>(["All"]);
    for (const n of notices) {
      if (n.is_urgent) set.add("Urgent");
      if (n.category) set.add(n.category);
    }
    return Array.from(set);
  }, [notices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      const catOk =
        selectedCategory === "All" ||
        (selectedCategory === "Urgent" ? Boolean(n.is_urgent) : n.category === selectedCategory);
      const qOk =
        !q ||
        n.title.toLowerCase().includes(q) ||
        (n.category || "").toLowerCase().includes(q) ||
        (n.content || "").toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [notices, selectedCategory, search]);

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-4xl">
      {/* Header */}
      <StaggerReveal className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {pick("Notices & Announcements", "নোটিশ ও ঘোষণা")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pick(
              `Official notices from college administration (${notices.length} published)`,
              `কলেজ প্রশাসনের অফিসিয়াল নোটিশ (${toBanglaDigits(notices.length)}টি প্রকাশিত)`
            )}
          </p>
        </div>
        <Link
          href="/student/dashboard"
          prefetch={false}
          className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
        >
          {pick("← Dashboard", "← ড্যাশবোর্ড")}
        </Link>
      </StaggerReveal>

      {/* Search & Category Filter Strip */}
      {notices.length > 0 && (
        <StaggerReveal delayMs={60} className="space-y-3">
          <div className="relative">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={pick("Search notices by title or keyword...", "শিরোনাম বা কীওয়ার্ড দিয়ে নোটিশ খুঁজুন...")}
              className="w-full h-11 rounded-2xl border border-slate-200/90 bg-white pl-10 pr-4 text-base sm:text-sm text-slate-900 placeholder-slate-400 shadow-2xs transition"
            />
            <svg
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {categories.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                    active
                      ? "bg-[#101f32] text-white shadow-xs"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {cat === "Urgent" ? pick("Urgent", "জরুরি") : localizeNoticeCategory(locale, cat)}
                </button>
              );
            })}
          </div>
        </StaggerReveal>
      )}

      {/* Notices List */}
      {filtered.length === 0 ? (
        <StaggerReveal
          delayMs={100}
          className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-2xs"
        >
          <p className="text-4xl mb-3">📢</p>
          <p className="font-bold text-slate-900">
            {notices.length === 0
              ? pick("No notices published yet", "এখনো কোনো নোটিশ প্রকাশিত হয়নি")
              : pick("No matching notices found", "কোনো মিলে যাওয়া নোটিশ পাওয়া যায়নি")}
          </p>
          <p className="text-sm text-slate-500 mt-1">
            {notices.length === 0
              ? pick(
                  "Check back later for college announcements and updates.",
                  "কলেজের ঘোষণা ও আপডেটের জন্য পরে আবার দেখুন।"
                )
              : pick(
                  "Try clearing your search or selecting another category.",
                  "অনুসন্ধান মুছে ফেলুন অথবা অন্য বিভাগ নির্বাচন করুন।"
                )}
          </p>
        </StaggerReveal>
      ) : (
        <div key={selectedCategory} className="profile-panel-switch space-y-3.5">
          {filtered.map((notice, idx) => (
            <div
              key={notice.id}
              style={{ animationDelay: `${Math.min(idx, 8) * 45}ms` }}
              className={`sp-enter sp-card-interactive rounded-2xl border bg-white overflow-hidden shadow-2xs ${
                notice.is_urgent
                  ? "border-rose-200 ring-1 ring-rose-100"
                  : notice.is_pinned
                  ? "border-amber-200 ring-1 ring-amber-100"
                  : "border-slate-200/90"
              }`}
            >
              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {notice.is_urgent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 text-rose-700 px-2.5 py-0.5 text-[11px] font-extrabold uppercase">
                        🚨 {pick("Urgent", "জরুরি")}
                      </span>
                    )}
                    {notice.is_pinned && !notice.is_urgent && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 px-2.5 py-0.5 text-[11px] font-bold">
                        📌 {pick("Pinned", "পিন করা")}
                      </span>
                    )}
                    {notice.category && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${categoryBadge(
                          notice.category
                        )}`}
                      >
                        {localizeNoticeCategory(locale, notice.category)}
                      </span>
                    )}
                  </div>

                  {notice.published_at && (
                    <span className="text-[11px] font-medium text-slate-400">
                      {new Date(notice.published_at).toLocaleDateString("en-GB", {
                        timeZone: DHAKA_TIMEZONE,
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                  {notice.title}
                </h3>

                {notice.content && (
                  <div
                    className="mt-2.5 text-xs sm:text-sm text-slate-600 prose prose-sm max-w-none line-clamp-3"
                    dangerouslySetInnerHTML={{ __html: notice.content }}
                  />
                )}

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveNotice(notice)}
                    className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 px-3.5 text-xs font-bold text-slate-800 active:scale-95 transition cursor-pointer"
                  >
                    {pick("Read Full Notice →", "সম্পূর্ণ নোটিশ পড়ুন →")}
                  </button>

                  {notice.attachment_url && (
                    <a
                      href={notice.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-blue-50 border border-blue-200 px-3.5 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-95 transition"
                    >
                      📎 {pick("Download Attachment", "সংযুক্তি ডাউনলোড")}
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Smooth Notice Detail Modal */}
      {activeNotice && (
        <div
          className="sp-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-[2px] p-4"
          onClick={() => setActiveNotice(null)}
          role="dialog"
          aria-modal="true"
          aria-label={activeNotice.title}
        >
          <div
            className="sp-modal-in w-full max-w-xl max-h-[84dvh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-[#101f32] to-[#1d3b66] px-5 py-4 text-white flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  {activeNotice.is_urgent && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                      {pick("Urgent", "জরুরি")}
                    </span>
                  )}
                  {activeNotice.category && (
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                      {localizeNoticeCategory(locale, activeNotice.category)}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-extrabold leading-snug">{activeNotice.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveNotice(null)}
                aria-label="Close notice modal"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 hover:bg-white/25 text-white active:scale-90 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              {activeNotice.published_at && (
                <p className="text-xs font-semibold text-slate-400">
                  {pick("Published:", "প্রকাশিত:")}{" "}
                  {new Date(activeNotice.published_at).toLocaleDateString("en-GB", {
                    timeZone: DHAKA_TIMEZONE,
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              )}

              {activeNotice.content ? (
                <div
                  className="text-sm text-slate-700 prose prose-sm max-w-none leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: activeNotice.content }}
                />
              ) : (
                <p className="text-sm text-slate-500">
                  {pick("No additional notice text provided.", "অতিরিক্ত কোনো বিবরণ যুক্ত করা হয়নি।")}
                </p>
              )}

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                {activeNotice.attachment_url ? (
                  <a
                    href={activeNotice.attachment_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 hover:bg-blue-100 active:scale-95 transition"
                  >
                    📎 {pick("Download Attachment", "সংযুক্তি ডাউনলোড")}
                  </a>
                ) : (
                  <span />
                )}
                <button
                  type="button"
                  onClick={() => setActiveNotice(null)}
                  className="h-10 px-5 rounded-xl bg-[#101f32] text-white text-xs font-bold hover:bg-[#1a3354] active:scale-95 transition cursor-pointer"
                >
                  {pick("Close", "বন্ধ করুন")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
