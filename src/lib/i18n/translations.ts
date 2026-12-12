export type Locale = "en" | "bn";

export const LANG_COOKIE_NAME = "hrmdc_lang";

export function normalizeLocale(raw?: string | null): Locale {
  return raw === "bn" ? "bn" : "en";
}

/**
 * Clean inline helper to pick between English (default) and Bangla text.
 */
export function pick(locale: Locale, en: string, bn: string): string {
  return locale === "bn" ? bn : en;
}

const BANGLA_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

/**
 * Converts ASCII digits (0-9) in a string or number to Bangla digits (০-৯).
 */
export function toBanglaDigits(input: string | number): string {
  return String(input).replace(/[0-9]/g, (digit) => BANGLA_DIGITS[digit.charCodeAt(0) - 48] ?? digit);
}

/**
 * Formats a number (using standard en-US grouping) or numeric string,
 * converting ASCII digits to Bangla digits (০-৯) when locale is "bn".
 */
export function formatLocaleNumber(
  locale: Locale,
  value: number | string,
  options?: Intl.NumberFormatOptions
): string {
  const formatted =
    typeof value === "number"
      ? value.toLocaleString("en-US", options)
      : String(value);
  return locale === "bn" ? toBanglaDigits(formatted) : formatted;
}

const MONTH_SHORT_BN_MAP: Record<string, string> = {
  JAN: "জানু",
  FEB: "ফেব",
  MAR: "মার্চ",
  APR: "এপ্রি",
  MAY: "মে",
  JUN: "জুন",
  JUL: "জুলা",
  AUG: "আগ",
  SEP: "সেপ্ট",
  SEPT: "সেপ্ট",
  OCT: "অক্টো",
  NOV: "নভে",
  DEC: "ডিসে",
};

/**
 * Localizes English short month names (JAN..DEC) to Bangla abbreviations when locale is "bn".
 */
export function localizeMonthShort(locale: Locale, monthShort: string): string {
  if (!monthShort || locale !== "bn") return monthShort;
  const key = monthShort.trim().toUpperCase();
  return MONTH_SHORT_BN_MAP[key] || MONTH_SHORT_BN_MAP[key.slice(0, 3)] || monthShort;
}

/**
 * Localizes the default HRMDC college name into Bangla when switched to Bangla.
 * Custom institutional names entered by an admin are preserved gracefully.
 */
export function localizeCollegeName(locale: Locale, collegeName?: string | null): string {
  const clean = (collegeName || "Hedayet Rashida Memorial Degree College").trim();
  if (locale !== "bn") return clean;
  const lower = clean.toLowerCase();
  if (
    lower.includes("hedayet rashida") ||
    lower.includes("hedayat rashida") ||
    lower === "hrmdc"
  ) {
    return "হেদায়েত রশিদা মেমোরিয়াল ডিগ্রি কলেজ";
  }
  return clean;
}

export function localizeMotto(locale: Locale, motto?: string | null): string {
  const clean = (motto || "Excellence in Education, Character, and Innovation").trim();
  if (locale !== "bn") return clean;
  const lower = clean.toLowerCase();
  if (
    lower.includes("excellence in education") ||
    lower.includes("character") ||
    lower.includes("innovation")
  ) {
    return "শিক্ষা, চরিত্র ও উদ্ভাবনে উৎকর্ষতা";
  }
  return clean;
}

export function localizeStudyGroup(locale: Locale, group?: string | null): string {
  const key = (group || "").toLowerCase();
  if (locale !== "bn") {
    if (key === "science") return "Science";
    if (key === "business_studies") return "Business Studies";
    if (key === "humanities") return "Humanities";
    return group || "";
  }
  if (key === "science") return "বিজ্ঞান";
  if (key === "business_studies") return "ব্যবসায় শিক্ষা";
  if (key === "humanities") return "মানবিক";
  return group || "";
}

export function localizeDayName(locale: Locale, day?: string | null): string {
  if (!day || locale !== "bn") return day || "";
  const map: Record<string, string> = {
    sunday: "রবিবার",
    monday: "সোমবার",
    tuesday: "মঙ্গলবার",
    wednesday: "বুধবার",
    thursday: "বৃহস্পতিবার",
    friday: "শুক্রবার",
    saturday: "শনিবার",
  };
  return map[day.toLowerCase().trim()] || day;
}

export function localizeNoticeCategory(locale: Locale, category?: string | null): string {
  if (!category) return locale === "bn" ? "সাধারণ ঘোষণা" : "General Announcement";
  if (locale !== "bn") return category;
  const map: Record<string, string> = {
    all: "সকল নোটিশ",
    academic: "একাডেমিক",
    admission: "ভর্তি",
    examination: "পরীক্ষা",
    exam: "পরীক্ষা",
    general: "সাধারণ",
    administrative: "প্রশাসনিক",
    holiday: "ছুটি",
    event: "অনুষ্ঠান",
    result: "ফলাফল",
    "general announcement": "সাধারণ ঘোষণা",
  };
  return map[category.toLowerCase().trim()] || category;
}

export function localizeAttendanceStatus(locale: Locale, status?: string | null): string {
  const key = (status || "").toLowerCase().trim();
  if (locale !== "bn") {
    if (key === "present") return "Present";
    if (key === "late") return "Late";
    if (key === "absent") return "Absent";
    if (key === "leave" || key === "excused") return "Leave";
    return status || "";
  }
  if (key === "present") return "উপস্থিত";
  if (key === "late") return "বিলম্বে উপস্থিত";
  if (key === "absent") return "অনুপস্থিত";
  if (key === "leave" || key === "excused") return "ছুটি";
  return status || "";
}

/**
 * Complete Bangla navigation title lookup for Public, Student, and Teacher navigation trees.
 * Admin routes (/admin/*) are intentionally excluded and always stay in English.
 */
export const NAV_BN_MAP: Record<string, string> = {
  // Public Website Navigation
  "/": "হোম",
  "/about": "আমাদের সম্পর্কে",
  "/about/overview": "কলেজ পরিচিতি",
  "/about/principals-message": "অধ্যক্ষের বাণী",
  "/about/teachers": "শিক্ষকমণ্ডলী",
  "/about/teachers/science": "বিজ্ঞান বিভাগের শিক্ষক",
  "/about/teachers/business-studies": "ব্যবসায় শিক্ষা বিভাগের শিক্ষক",
  "/about/teachers/humanities": "মানবিক বিভাগের শিক্ষক",
  "/about/staff": "কর্মকর্তা ও কর্মচারী",
  "/about/mission-vision": "লক্ষ্য ও উদ্দেশ্য",
  "/about/history": "কলেজের ইতিহাস",
  "/about/management-committee": "গভর্নিং বডি / পরিচালনা পর্ষদ",
  "/about/departments": "বিভাগসমূহ",

  "/academic": "একাডেমিক",
  "/academic/departments-subjects": "বিভাগ ও বিষয়সমূহ",
  "/academic/courses": "কোর্সসমূহ",
  "/academic/class-routine": "ক্লাস রুটিন",
  "/academic/academic-calendar": "একাডেমিক ক্যালেন্ডার",
  "/academic/exam-schedule": "পরীক্ষার সময়সূচী",
  "/academic/parent-guidelines": "অভিভাবকদের জন্য নির্দেশিকা",
  "/academic/dress-code": "শিক্ষার্থীদের পোশাক বিধি",
  "/academic/co-curricular": "সহশিক্ষা কার্যক্রম",
  "/academic/regulations": "একাডেমিক নিয়মাবলী",

  "/notices": "নোটিশ বোর্ড",

  "/information": "তথ্য কেন্দ্র",
  "/information/news-events": "সংবাদ ও অনুষ্ঠান",
  "/information/facilities": "কলেজের সুযোগ-সুবিধা",
  "/information/achievements": "অর্জনসমূহ",
  "/information/holidays": "ছুটির তালিকা",
  "/information/policies": "নীতিমালা ও নির্দেশিকা",
  "/information/library": "গ্রন্থাগার",
  "/information/health-awareness": "স্বাস্থ্য ও পরিবেশ সচেতনতা",
  "/information/payment-information": "বেতন ও ফি তথ্য",
  "/information/documents": "গুরুত্বপূর্ণ ডকুমেন্টস",
  "/information/notice-board": "নোটিশ বোর্ড",

  "/admission": "ভর্তি",
  "/admission/circular": "ভর্তি বিজ্ঞপ্তি",
  "/admission/apply": "অনলাইন ভর্তি আবেদন",
  "/admission/requirements": "ভর্তির যোগ্যতা",
  "/admission/fees-payment": "ভর্তি ফি ও পেমেন্ট",
  "/admission/scholarships": "বৃত্তি ও আর্থিক সহায়তা",
  "/admission/transfer": "ভর্তি ও ট্রান্সফার পদ্ধতি",
  "/admission/results": "ভর্তির ফলাফল",
  "/admission/faq": "ভর্তি সংক্রান্ত প্রশ্নোত্তর",

  "/gallery": "ফটো ও ভিডিও গ্যালারি",
  "/career": "ক্যারিয়ার / নিয়োগ",
  "/career/at-a-glance": "এক নজরে",
  "/career/circulars": "নিয়োগ বিজ্ঞপ্তি",
  "/career/apply": "অনলাইন চাকরির আবেদন",
  "/career/results": "নিয়োগ পরীক্ষার ফলাফল",
  "/contact": "যোগাযোগ",
  "/login": "লগইন",

  // Student Portal Navigation
  "/student": "শিক্ষার্থী ড্যাশবোর্ড",
  "/student/dashboard": "শিক্ষার্থী ড্যাশবোর্ড",
  "/student/profile": "আমার প্রোফাইল",
  "/student/id-card": "ডিজিটাল স্টুডেন্ট আইডি কার্ড",
  "/student/class-routine": "ক্লাস রুটিন",
  "/student/exam-schedule": "পরীক্ষার সময়সূচী",
  "/student/results": "পরীক্ষার ফলাফল",
  "/student/results/history": "ফলাফলের ইতিহাস",
  "/student/results/subject-marks": "বিষয়ভিত্তিক নম্বর",
  "/student/results/grades-gpa": "গ্রেড ও জিপিএ",
  "/student/results/marksheet": "মার্কশিট ডাউনলোড",
  "/student/attendance": "উপস্থিতির রেকর্ড",
  "/student/attendance/history": "উপস্থিতির ইতিহাস",
  "/student/attendance/percentage": "উপস্থিতির হার",
  "/student/fees": "ফি ও পেমেন্ট",
  "/student/fees/paid": "পরিশোধিত ফি",
  "/student/fees/due": "বকেয়া ফি",
  "/student/fees/history": "পেমেন্ট ইতিহাস",
  "/student/fees/receipts": "পেমেন্ট রশিদ",
  "/student/notices": "নোটিশ ও ঘোষণা",
  "/student/performance": "একাডেমিক অগ্রগতি",
  "/student/performance/overall": "সার্বিক অগ্রগতি",
  "/student/performance/subject-wise": "বিষয়ভিত্তিক অগ্রগতি",
  "/student/performance/ranking": "শ্রেণি অবস্থান",
  "/student/library": "গ্রন্থাগার",
  "/student/library/available": "উপলব্ধ বই",
  "/student/library/issued": "গৃহীত বই",
  "/student/documents": "ডকুমেন্ট ডাউনলোড",

  // Teacher Portal Navigation
  "/teacher": "শিক্ষক ড্যাশবোর্ড",
  "/teacher/profile": "আমার প্রোফাইল",
  "/teacher/classes": "নির্ধারিত ক্লাসসমূহ",
  "/teacher/routines": "ক্লাস রুটিন",
  "/teacher/students": "শিক্ষার্থী তথ্য",
  "/teacher/students/performance": "শিক্ষার্থীদের অগ্রগতি",
  "/teacher/students/attendance": "শিক্ষার্থীদের উপস্থিতি",
  "/teacher/attendance": "উপস্থিতি ব্যবস্থাপনা",
  "/teacher/attendance/history": "উপস্থিতির ইতিহাস",
  "/teacher/attendance/corrections": "সংশোধন আবেদন",
  "/teacher/marks": "পরীক্ষা ও নম্বর এন্ট্রি",
  "/teacher/marks/history": "নম্বর জমার ইতিহাস",
  "/teacher/marks/corrections": "সংশোধন আবেদন",
  "/teacher/exam-duties": "পরীক্ষার হল ডিউটি",
  "/teacher/whatsapp": "হোয়াটসঅ্যাপ ও গাইড শিক্ষার্থী",
  "/teacher/notices": "নোটিশ ও ঘোষণা",
  "/teacher/reports": "একাডেমিক রিপোর্ট",
  "/teacher/reports/attendance": "উপস্থিতি রিপোর্ট",
  "/teacher/reports/examination": "পরীক্ষার রিপোর্ট",
  "/teacher/reports/performance": "শিক্ষার্থী অগ্রগতি রিপোর্ট",
  "/teacher/submissions": "জমাদান ইতিহাস",

  // Portal links inside Login dropdown
  "/admin": "অ্যাডমিন পোর্টাল",
};

/**
 * Translates a navigation node title by href when locale is Bangla.
 * Always keeps /admin/* routes in English (unless shown inside the public Login dropdown).
 */
export function localizeNavTitle(
  href: string,
  fallbackEn: string,
  locale: Locale,
  options?: { allowAdminLinkLabel?: boolean }
): string {
  if (locale !== "bn") return fallbackEn;
  if (href.startsWith("/admin") && !options?.allowAdminLinkLabel) {
    return fallbackEn;
  }
  return NAV_BN_MAP[href] || fallbackEn;
}
