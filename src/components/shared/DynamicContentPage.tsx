import Link from "next/link";
import { getBrandingSettings, getPageBySlug } from "@/features/website/queries";
import { publicNav } from "@/config/navigation/public";
import { getServerLocale } from "@/lib/i18n/server";
import {
  localizeCollegeName,
  localizeNavTitle,
  pick,
  toBanglaDigits,
  type Locale,
} from "@/lib/i18n/translations";

interface Props {
  slug: string;
  fallbackTitle: string;
  fallbackContent?: string;
  category?: "about" | "academic" | "information";
}

function formatUpdatedDate(rawDate: string, locale: Locale): string {
  const date = new Date(rawDate);
  if (Number.isNaN(date.getTime())) return rawDate;
  if (locale === "bn") {
    const formatted = date.toLocaleDateString("bn-BD", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Dhaka",
    });
    return toBanglaDigits(formatted);
  }
  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Dhaka",
  });
}

function sanitizeCollegePlaceholders(html: string, collegeName: string): string {
  return html
    .replace(/Dhaka Model College/g, collegeName)
    .replace(/Haji Rahmatullah Model Degree College/g, collegeName);
}

/**
 * Detects whether a page's HTML content is still one of the built-in default or
 * SQL-seeded English templates (so Bangla mode shows authentic localized Bangla copy),
 * while preserving any custom admin-entered HTML content untouched.
 */
function isDefaultSeededContent(page: { id?: string; content?: string | null } | null): boolean {
  if (!page || !page.content?.trim()) return true;
  if (page.id?.startsWith("def-")) return true;
  const lower = page.content.toLowerCase();
  const knownDefaultFingerprints = [
    "established with the vision of providing high-quality, inclusive education",
    "it is my distinct privilege to welcome you to",
    "to be a premier center of academic excellence that fosters creative thinking",
    "was established in 1998 by a consortium of visionary educationists",
    "was established in 1996 by visionary educationists",
    "operates under the governance of a distinguished management committee",
    "students must adhere to the highest standards of personal integrity",
    "wearing the prescribed college uniform promotes equality",
    "we believe that academic success is achieved through strong cooperation",
    "extracurricular engagement builds leadership, team spirit",
  ];
  return knownDefaultFingerprints.some((fp) => lower.includes(fp));
}

function getDefaultBanglaContent(
  cleanSlug: string,
  collegeName: string,
  establishedYear: string
): string | null {
  const bnYear = toBanglaDigits(establishedYear);

  switch (cleanSlug) {
    case "about/overview":
      return `
        <h2>${collegeName}-এ স্বাগতম</h2>
        <p>মানসম্মত ও অন্তর্ভুক্তিমূলক শিক্ষা প্রদানের লক্ষ্য নিয়ে প্রতিষ্ঠিত <strong>${collegeName}</strong> অত্র অঞ্চলের অন্যতম স্বনামধন্য উচ্চ মাধ্যমিক ও ডিগ্রি শিক্ষাপ্রতিষ্ঠান হিসেবে সুপরিচিত। আমাদের ক্যাম্পাসে রয়েছে আধুনিক শ্রেণিকক্ষ, সমৃদ্ধ বিজ্ঞান গবেষণাগার, ডিজিটাল গ্রন্থাগার এবং প্রাণবন্ত সহশিক্ষা কার্যক্রম।</p>
        <h3>আমাদের ঐতিহ্য ও অগ্রযাত্রা</h3>
        <p>${bnYear} সালে প্রতিষ্ঠার পর থেকে হাজারো শিক্ষার্থী এখান থেকে কৃতিত্বের সাথে উত্তীর্ণ হয়ে দেশের ও বিদেশের শিক্ষাঙ্গন, চিকিৎসাসেবা, প্রশাসন, ব্যবসা ও তথ্যপ্রযুক্তি খাতে সুনামের সাথে অবদান রেখে চলেছেন।</p>
        <h3>একাডেমিক বিভাগসমূহ</h3>
        <p>আমরা বিজ্ঞান, ব্যবসায় শিক্ষা এবং মানবিক—এই তিনটি একাডেমিক শাখায় উচ্চ মাধ্যমিক ও ডিগ্রি পর্যায়ের শিক্ষা কার্যক্রম পরিচালনা করি। অভিজ্ঞ ও নিবেদিতপ্রাণ শিক্ষকমণ্ডলীর নিবিড় তত্ত্বাবধানে প্রতিটি শিক্ষার্থীর মেধা ও চরিত্র বিকাশে আমরা প্রতিশ্রুতিবদ্ধ।</p>
      `;

    case "about/principals-message":
      return `
        <h2>অধ্যক্ষের বাণী</h2>
        <p>প্রিয় শিক্ষার্থী, সম্মানিত অভিভাবক ও শুভানুধ্যায়ী,</p>
        <p><strong>${collegeName}</strong>-এর পক্ষ থেকে আপনাদের সকলকে আন্তরিক শুভেচ্ছা ও স্বাগতম। দ্রুত পরিবর্তনশীল এই বিশ্বে শিক্ষা কেবল পাঠ্যবইয়ের গণ্ডিতে সীমাবদ্ধ থাকলে চলবে না। আমাদের মূল লক্ষ্য হলো প্রতিটি শিক্ষার্থীর মধ্যে বিশ্লেষণী চিন্তাশক্তি, জ্ঞানপিপাসা এবং উন্নত নৈতিক চরিত্র গড়ে তোলা।</p>
        <p>আমরা এমন একটি সহযোগিতামূলক ও শৃঙ্খলাপূর্ণ একাডেমিক পরিবেশ নিশ্চিত করি, যেখানে প্রত্যেক শিক্ষার্থী আত্মবিশ্বাসের সাথে উচ্চশিক্ষা ও কর্মজীবনের জন্য নিজেকে যোগ্য করে তুলতে পারে।</p>
        <p><strong>অধ্যক্ষ</strong><br/>${collegeName}</p>
      `;

    case "about/mission-vision":
      return `
        <h2>আমাদের রূপকল্প (ভিশন)</h2>
        <p>সৃজনশীল চিন্তাশক্তি, নৈতিক নেতৃত্ব এবং দায়িত্বশীল নাগরিকত্ব গড়ে তোলার মাধ্যমে একটি শীর্ষস্থানীয় একাডেমিক উৎকর্ষকেন্দ্র হিসেবে প্রতিষ্ঠিত হওয়া।</p>
        <h2>আমাদের অভিলক্ষ্য (মিশন)</h2>
        <ul>
          <li>বিজ্ঞান, ব্যবসায় শিক্ষা এবং মানবিক বিভাগে মানসম্মত ও সময়োপযোগী শিক্ষা নিশ্চিত করা।</li>
          <li>শিক্ষার্থীদের মধ্যে বিশ্লেষণী যুক্তিবোধ এবং উদ্ভাবনী সমস্যা সমাধানের দক্ষতা বিকাশ করা।</li>
          <li>নৈতিক মূল্যবোধ, শৃঙ্খলা এবং সমাজকল্যাণের প্রতি শ্রদ্ধাবোধ জাগ্রত করা।</li>
          <li>বিশ্ববিদ্যালয়ে উচ্চশিক্ষা ও আধুনিক কর্মজীবনের জন্য প্রযুক্তিগত দক্ষতা অর্জন নিশ্চিত করা।</li>
        </ul>
      `;

    case "about/history":
      return `
        <h2>${bnYear} সাল থেকে আমাদের যাত্রা</h2>
        <p>শৃঙ্খলাপূর্ণ ও মানসম্মত উচ্চ মাধ্যমিক এবং ডিগ্রি শিক্ষার প্রসারের লক্ষ্যে দূরদর্শী শিক্ষানুরাগীদের উদ্যোগে ${bnYear} সালে <strong>${collegeName}</strong> প্রতিষ্ঠিত হয়।</p>
        <p>নিবেদিতপ্রাণ শিক্ষকমণ্ডলী ও অল্পসংখ্যক শিক্ষার্থী নিয়ে যাত্রা শুরু করে প্রতিষ্ঠানটি ধাপে ধাপে আধুনিক একাডেমিক ভবন, উন্নত বিজ্ঞান গবেষণাগার, সমৃদ্ধ লাইব্রেরি এবং মাল্টিমিডিয়া শ্রেণিকক্ষসমৃদ্ধ একটি আধুনিক ক্যাম্পাসে পরিণত হয়েছে।</p>
        <h3>অগ্রগতি ও স্বীকৃতি</h3>
        <p>ধারাবাহিক ভালো বোর্ড ফলাফল, সহশিক্ষা কার্যক্রমে সাফল্য এবং নৈতিক শিক্ষার সমন্বয়ে কলেজটি শিক্ষার্থী ও অভিভাবকদের আস্থার প্রতীকে পরিণত হয়েছে।</p>
      `;

    case "about/management-committee":
      return `
        <h2>গভর্নিং বডি ও পরিচালনা পর্ষদ</h2>
        <p><strong>${collegeName}</strong> একটি সুসংগঠিত ও দূরদর্শী গভর্নিং বডি (পরিচালনা পর্ষদ)-এর তত্ত্বাবধানে পরিচালিত হয়। এই পর্ষদে স্বনামধন্য শিক্ষাবিদ, সমাজসেবক, সরকারি প্রতিনিধি, শিক্ষক প্রতিনিধি এবং অভিভাবক প্রতিনিধিগণ অন্তর্ভুক্ত রয়েছেন।</p>
        <h3>পরিচালনা পর্ষদের মূল দায়িত্বসমূহ</h3>
        <ul>
          <li>কলেজের একাডেমিক মানোন্নয়ন ও দীর্ঘমেয়াদী উন্নয়ন পরিকল্পনা প্রণয়ন।</li>
          <li>স্বচ্ছ প্রশাসনিক ও আর্থিক ব্যবস্থাপনা নিশ্চিত করা।</li>
          <li>অবকাঠামোগত উন্নয়ন, ল্যাবরেটরি ও গ্রন্থাগার আধুনিকায়নে দিকনির্দেশনা প্রদান।</li>
          <li>শিক্ষার্থী কল্যাণ, বৃত্তি ও শৃঙ্খলা রক্ষায় কার্যকর নীতিমালা বাস্তবায়ন।</li>
        </ul>
      `;

    case "academic/regulations":
      return `
        <h2>একাডেমিক আচরণবিধি ও নিয়মাবলী</h2>
        <p>সকল শিক্ষার্থীকে ব্যক্তিগত সততা, শৃঙ্খলা এবং শিক্ষক, কর্মচারী ও সহপাঠীদের প্রতি শ্রদ্ধাশীল আচরণ বজায় রাখতে হবে।</p>
        <h3>উপস্থিতির বাধ্যবাধকতা</h3>
        <p>বোর্ড ও চূড়ান্ত পরীক্ষায় অংশগ্রহণের যোগ্যতা অর্জনের জন্য তত্ত্বীয় ও ব্যবহারিক ক্লাসে ন্যূনতম ৭৫% উপস্থিতি থাকা আবশ্যক।</p>
        <h3>ক্যাম্পাস শৃঙ্খলা</h3>
        <ul>
          <li>কলেজ ক্যাম্পাসে অবস্থানকালে সর্বদা স্টুডেন্ট আইডি কার্ড পরিধান করতে হবে।</li>
          <li>নির্ধারিত কলেজ ইউনিফর্ম ও পোশাক বিধি কঠোরভাবে অনুসরণ করতে হবে।</li>
          <li>শ্রেণিকক্ষ ও ল্যাবরেটরি চলাকালীন মোবাইল ফোন ব্যবহার সম্পূর্ণ নিষিদ্ধ।</li>
          <li>র‍্যাগিং, বুলিং বা কলেজের সম্পত্তি ক্ষতির বিষয়ে শূন্য সহনশীলতা নীতি প্রযোজ্য।</li>
        </ul>
      `;

    case "academic/dress-code":
      return `
        <h2>শিক্ষার্থীদের ইউনিফর্ম ও পোশাক বিধি</h2>
        <p>নির্ধারিত কলেজ ইউনিফর্ম শিক্ষার্থীদের মধ্যে সমতা, শৃঙ্খলা ও প্রাতিষ্ঠানিক মর্যাদাবোধ তৈরি করে। প্রথম কার্যদিবস থেকেই সকল শিক্ষার্থীকে নির্ধারিত ইউনিফর্ম পরিধান করতে হবে।</p>
        <h3>ছাত্রদের পোশাক</h3>
        <p>কলেজ মনোগ্রামযুক্ত সাদা ফুল/হাফ হাতা ফর্মাল শার্ট, নেভি ব্লু প্যান্ট, কালো বেল্ট এবং সাদা মোজাসহ কালো ফর্মাল জুতা।</p>
        <h3>ছাত্রীদের পোশাক</h3>
        <p>সাদা সালোয়ার-কামিজ ও নেভি ব্লু ওড়না (শীতকালে নেভি ব্লু ব্লেজার বা কার্ডিগান) এবং সাদা মোজাসহ কালো জুতা।</p>
      `;

    case "academic/parent-guidelines":
      return `
        <h2>অভিভাবক ও কলেজের সমন্বিত অংশীদারিত্ব</h2>
        <p>শিক্ষার্থীর সার্বিক সাফল্য অর্জনে অভিভাবক ও কলেজ প্রশাসনের নিয়মিত যোগাযোগ ও সহযোগিতা অত্যন্ত গুরুত্বপূর্ণ।</p>
        <ul>
          <li>স্টুডেন্ট পোর্টালের মাধ্যমে আপনার সন্তানের দৈনিক উপস্থিতি ও পরীক্ষার ফলাফল নিয়মিত পর্যবেক্ষণ করুন।</li>
          <li>প্রতিটি টার্মে নির্ধারিত অভিভাবক-শিক্ষক সভায় (PTM) উপস্থিত থাকুন।</li>
          <li>শিক্ষার্থী যেন সময়মতো কলেজে উপস্থিত হয় এবং নির্ধারিত ইউনিফর্ম পরিধান করে তা নিশ্চিত করুন।</li>
          <li>একাডেমিক কোনো সহায়তার প্রয়োজন হলে শ্রেণিশিক্ষক বা একাডেমিক উপদেষ্টার সাথে যোগাযোগ করুন।</li>
        </ul>
      `;

    case "academic/co-curricular":
      return `
        <h2>ক্লাব ও সহশিক্ষা কার্যক্রম</h2>
        <p>পাঠ্যবইয়ের পাশাপাশি সহশিক্ষা কার্যক্রম শিক্ষার্থীদের নেতৃত্বগুণ, দলগত কাজ এবং সৃজনশীলতা বিকাশে সহায়ক। <strong>${collegeName}</strong>-এ নিচের ক্লাবসমূহ সক্রিয়ভাবে পরিচালিত হয়:</p>
        <ul>
          <li><strong>বিজ্ঞান ও রোবোটিক্স ক্লাব:</strong> বার্ষিক বিজ্ঞান মেলা, প্রোগ্রামিং ও প্রজেক্ট প্রদর্শনী।</li>
          <li><strong>বিতর্ক ও বক্তৃতা সংসদ:</strong> বাংলা ও ইংরেজি সংসদীয় বিতর্ক প্রতিযোগিতা।</li>
          <li><strong>সাংস্কৃতিক ক্লাব:</strong> সংগীত, নাটক, আবৃত্তি এবং জাতীয় দিবস উদযাপন।</li>
          <li><strong>ক্রীড়া ক্লাব:</strong> ফুটবল, ক্রিকেট, ব্যাডমিন্টন এবং বার্ষিক ক্রীড়া প্রতিযোগিতা।</li>
          <li><strong>রোভার স্কাউটস:</strong> নেতৃত্ব প্রশিক্ষণ ও সমাজসেবামূলক কার্যক্রম।</li>
        </ul>
      `;

    default:
      return null;
  }
}

export default async function DynamicContentPage({
  slug,
  fallbackTitle,
  fallbackContent,
  category = "about",
}: Props) {
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  const [page, branding, locale] = await Promise.all([
    getPageBySlug(cleanSlug),
    getBrandingSettings(),
    getServerLocale(),
  ]);

  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const establishedYear = branding.establishedYear || "1996";

  const pageHref = `/${cleanSlug}`;
  const rawTitle = page?.title || fallbackTitle;
  const title = localizeNavTitle(pageHref, rawTitle, locale);

  // Find parent nav section & sidebar sister links
  const parentNode = publicNav.find((n) => n.href === `/${category}`);
  const categoryLabel = localizeNavTitle(`/${category}`, parentNode?.title || category, locale);
  const sublinks = parentNode?.children || [];

  // Resolve localized content while preserving custom admin-entered HTML
  const banglaDefault =
    locale === "bn" ? getDefaultBanglaContent(cleanSlug, collegeName, establishedYear) : null;

  let content: string;
  if (locale === "bn" && isDefaultSeededContent(page) && banglaDefault) {
    content = banglaDefault;
  } else if (page?.content?.trim()) {
    content = sanitizeCollegePlaceholders(page.content, collegeName);
  } else if (fallbackContent) {
    content = sanitizeCollegePlaceholders(fallbackContent, collegeName);
  } else {
    content =
      locale === "bn"
        ? "<p>এই পৃষ্ঠার তথ্য শীঘ্রই হালনাগাদ করা হবে। অনুগ্রহ করে পরে আবার দেখুন।</p>"
        : "<p>Content is being updated. Please check back shortly.</p>";
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 sm:py-10">
      {/* Breadcrumb */}
      <nav
        aria-label={pick(locale, "Breadcrumb", "ব্রেডক্রাম্ব")}
        className="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500"
      >
        <Link href="/" className="hover:text-[#101f32] font-medium transition-colors">
          {pick(locale, "Home", "হোম")}
        </Link>
        {pageHref !== `/${category}` && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/${category}`} className="hover:text-[#101f32] font-medium transition-colors">
              {categoryLabel}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-[#101f32]">{title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Main Content Area */}
        <div className="lg:col-span-3 space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm">
            <div className="border-b border-slate-200 pb-5 mb-6">
              <span
                className={`inline-block text-[11px] font-bold text-[#a6834b] mb-1.5 ${
                  locale === "bn" ? "tracking-normal" : "uppercase tracking-[2px]"
                }`}
              >
                {categoryLabel}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-[#101f32]">
                {title}
              </h1>
              {page?.updated_at && (
                <p className="mt-1.5 text-xs text-slate-400">
                  {pick(locale, "Last updated:", "সর্বশেষ হালনাগাদ:")}{" "}
                  {formatUpdatedDate(page.updated_at, locale)}
                </p>
              )}
            </div>

            <article
              className="max-w-none text-[15px] text-slate-700 leading-relaxed [&_h2]:font-serif [&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-bold [&_h2]:text-[#101f32] [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:first:mt-0 [&_h3]:text-base [&_h3]:sm:text-lg [&_h3]:font-bold [&_h3]:text-[#101f32] [&_h3]:mt-5 [&_h3]:mb-2 [&_p]:mb-4 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-2 [&_ul]:my-3.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2 [&_ol]:my-3.5 [&_li]:leading-relaxed [&_strong]:font-semibold [&_strong]:text-slate-900 [&_a]:text-blue-700 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: content }}
            />
          </div>
        </div>

        {/* Sidebar Sublinks */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h3
              className={`text-xs font-bold text-slate-500 mb-3.5 pb-2 border-b border-slate-100 ${
                locale === "bn" ? "tracking-normal" : "uppercase tracking-wider"
              }`}
            >
              {pick(locale, "In this section", "এই বিভাগের আরও পৃষ্ঠা")}
            </h3>
            <ul className="space-y-1 text-xs">
              {sublinks.map((link) => {
                const isActive = link.href === pageHref;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`block rounded-lg px-3 py-2 font-medium transition-colors ${
                        isActive
                          ? "bg-[#101f32] text-[#dfc89f] font-semibold shadow-xs"
                          : "text-slate-700 hover:bg-slate-100 hover:text-[#101f32]"
                      }`}
                    >
                      {localizeNavTitle(link.href, link.title, locale)}
                    </Link>

                    {link.children && link.children.length > 0 && (
                      <ul className="ml-3 mt-1 mb-1.5 pl-2.5 border-l border-slate-200 space-y-0.5">
                        {link.children.map((sub) => {
                          const isSubActive = sub.href === pageHref;
                          return (
                            <li key={sub.href}>
                              <Link
                                href={sub.href}
                                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition-colors ${
                                  isSubActive
                                    ? "bg-[#101f32] text-[#dfc89f] font-semibold"
                                    : "text-slate-600 hover:bg-slate-100 hover:text-[#101f32]"
                                }`}
                              >
                                <span className="text-[#c5a46d]" aria-hidden="true">
                                  ↳
                                </span>
                                <span>{localizeNavTitle(sub.href, sub.title, locale)}</span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Quick Help Card */}
          <div className="rounded-2xl border border-[#c5a46d]/30 bg-gradient-to-br from-[#101f32] to-[#1b324e] p-5 text-white shadow-sm space-y-2.5">
            <h4 className="text-sm font-bold text-[#dfc89f]">
              {pick(locale, "Need Assistance?", "সহায়তা প্রয়োজন?")}
            </h4>
            <p className="text-xs text-slate-200 leading-relaxed">
              {pick(
                locale,
                "Contact our college administration office during working hours (8:00 AM – 3:00 PM).",
                "অফিস চলাকালীন সময়ে (সকাল ৮:০০ – দুপুর ৩:০০) আমাদের কলেজ প্রশাসনিক অফিসে যোগাযোগ করুন।"
              )}
            </p>
            <div className="pt-1.5">
              <Link
                href="/contact"
                className="inline-block rounded-lg bg-[#c5a46d] px-3.5 py-2 text-xs font-bold text-[#101f32] hover:bg-[#dfc89f] transition-colors"
              >
                {pick(locale, "Contact Office", "অফিসে যোগাযোগ")}
              </Link>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
