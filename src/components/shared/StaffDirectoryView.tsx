"use client";

import { useState } from "react";
import Link from "next/link";
import type { StaffProfileRecord } from "@/features/staff/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatLocaleNumber, localizeNavTitle } from "@/lib/i18n/translations";

export default function StaffDirectoryView({
  staffMembers,
}: {
  staffMembers: StaffProfileRecord[];
}) {
  const { locale, pick } = useLanguage();
  const [search, setSearch] = useState("");

  const visibleStaff = staffMembers.filter((s) => s.show_on_website !== false);

  const filtered = visibleStaff.filter((s) => {
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        s.full_name.toLowerCase().includes(q) ||
        (s.bangla_name && s.bangla_name.toLowerCase().includes(q)) ||
        s.designation.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
      );
    }
    return true;
  });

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
        <span className="font-semibold text-[#101f32]">
          {localizeNavTitle("/about/staff", "Other Staff", locale)}
        </span>
      </nav>

      {/* Hero Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-800 via-blue-900 to-indigo-900 p-6 sm:p-8 text-white shadow-lg">
        <div className="max-w-3xl">
          <span
            className={`inline-block rounded-full bg-blue-600/50 px-3 py-1 text-xs font-semibold text-blue-100 mb-2.5 ${
              locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
            }`}
          >
            {pick("Campus Administration & Services", "ক্যাম্পাস প্রশাসন ও সেবা")}
          </span>
          <h1 className="font-serif text-3xl font-bold tracking-tight sm:text-4xl">
            {pick("Administrative & Support Staff", "প্রশাসনিক কর্মকর্তা ও কর্মচারীবৃন্দ")}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-blue-100 leading-relaxed">
            {pick(
              "The dedicated team ensuring smooth campus operations across college administration, student affairs, accounts, library services, and information technology.",
              "কলেজ প্রশাসন, শিক্ষার্থী সেবা, হিসাবরক্ষণ, গ্রন্থাগার এবং তথ্যপ্রযুক্তি কার্যক্রম সুষ্ঠুভাবে পরিচালনায় নিবেদিত আমাদের কর্মকর্তা ও কর্মচারীবৃন্দ।"
            )}
          </p>
        </div>
      </div>

      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder={pick(
              "Search staff by name, title, or department...",
              "নাম, পদবি বা বিভাগ দিয়ে খুঁজুন..."
            )}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-8 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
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
              মোট <strong className="text-gray-900">{formatLocaleNumber(locale, filtered.length)}</strong> জন কর্মকর্তা ও কর্মচারী দেখানো হচ্ছে
            </>
          ) : (
            <>
              Showing <strong className="text-gray-900">{filtered.length}</strong>{" "}
              {filtered.length === 1 ? "staff member" : "staff members"}
            </>
          )}
        </div>
      </div>

      {/* Staff Grid or Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center shadow-xs space-y-3">
          <p className="text-base font-bold text-gray-900">
            {pick("No staff members found", "কোনো কর্মকর্তা বা কর্মচারী পাওয়া যায়নি")}
          </p>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
            {pick(
              "No staff profiles matched your search query. Try a different keyword or clear the search box.",
              "আপনার সার্চের সাথে কোনো কর্মকর্তা বা কর্মচারীর তথ্য মেলেনি। অনুগ্রহ করে ভিন্ন শব্দ দিয়ে খুঁজুন।"
            )}
          </p>
          {search && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-bold text-white hover:bg-blue-950 transition"
              >
                {pick("Clear Search", "সার্চ মুছুন")}
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((staff) => (
            <div
              key={staff.id}
              className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-400 hover:shadow-lg"
            >
              <div className="flex items-start gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center font-bold text-blue-800 text-lg shadow-xs">
                  {staff.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={staff.photo_url}
                      alt={staff.full_name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    staff.full_name.charAt(0)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-gray-900 text-base group-hover:text-blue-700 transition leading-snug">
                    {staff.full_name}
                  </h3>
                  {staff.bangla_name && (
                    <p className="text-xs text-gray-500 mt-0.5">{staff.bangla_name}</p>
                  )}
                  <p className="text-xs font-semibold text-blue-800 mt-1">{staff.designation}</p>
                  <span className="inline-block rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-medium text-blue-800 mt-1.5">
                    {staff.department}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-gray-100 pt-3 space-y-1.5 text-xs text-gray-600 flex-1">
                {staff.highest_degree && (
                  <div>
                    <strong className="text-gray-900">
                      {pick("Qualification:", "শিক্ষাগত যোগ্যতা:")}
                    </strong>{" "}
                    {staff.highest_degree}
                  </div>
                )}
                {staff.specialization && (
                  <div className="text-[11px] text-gray-500">
                    <strong className="text-gray-700">
                      {pick("Area:", "দায়িত্বের ক্ষেত্র:")}
                    </strong>{" "}
                    {staff.specialization}
                  </div>
                )}
                {staff.room_number && (
                  <div className="text-[11px] text-gray-500">
                    <strong className="text-gray-700">
                      {pick("Desk / Room:", "কক্ষ / ডেস্ক:")}
                    </strong>{" "}
                    {staff.room_number}
                  </div>
                )}
                {staff.bio && (
                  <p className="text-[11px] text-gray-500 line-clamp-2 mt-1 italic">
                    &ldquo;{staff.bio}&rdquo;
                  </p>
                )}
              </div>

              {(staff.phone || staff.email) && (
                <div className="mt-4 border-t border-gray-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                  {staff.phone && (
                    <a
                      href={`tel:${staff.phone}`}
                      className="hover:text-blue-700 transition-colors whitespace-nowrap"
                    >
                      {staff.phone}
                    </a>
                  )}
                  {staff.email && (
                    <a
                      href={`mailto:${staff.email}`}
                      className="font-medium text-blue-700 hover:underline break-all"
                    >
                      {staff.email}
                    </a>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
