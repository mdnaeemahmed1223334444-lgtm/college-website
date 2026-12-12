import Link from "next/link";
import { getPageBySlug } from "@/features/website/queries";
import { publicNav } from "@/config/navigation/public";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeNavTitle, pick } from "@/lib/i18n/translations";

interface Props {
  slug: string;
  fallbackTitle: string;
  fallbackContent?: string;
  category?: "about" | "academic" | "information";
}

export default async function DynamicContentPage({
  slug,
  fallbackTitle,
  fallbackContent,
  category = "about",
}: Props) {
  const [page, locale] = await Promise.all([getPageBySlug(slug), getServerLocale()]);

  const pageHref = slug.startsWith("/") ? slug : `/${slug}`;
  const rawTitle = page?.title || fallbackTitle;
  const title = localizeNavTitle(pageHref, rawTitle, locale);
  const categoryLabel = localizeNavTitle(`/${category}`, category, locale);
  const content =
    page?.content ||
    fallbackContent ||
    (locale === "bn"
      ? "<p>এই পৃষ্ঠার তথ্য শীঘ্রই হালনাগাদ করা হবে। অনুগ্রহ করে পরে আবার দেখুন।</p>"
      : "<p>Content is being updated. Please check back shortly.</p>");

  // Find sidebar sister links
  const parentNode = publicNav.find((n) => n.href.includes(category));
  const sublinks = parentNode?.children || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-blue-600">
          {pick(locale, "Home", "হোম")}
        </Link>
        <span>/</span>
        <Link href={`/${category}`} className="capitalize hover:text-blue-600">
          {categoryLabel}
        </Link>
        <span>/</span>
        <span className="font-semibold text-gray-800">{title}</span>
      </nav>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-4">
        {/* Main Content Area */}
        <div className="lg:col-span-3 space-y-6">
          <div className="border-b pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">{title}</h1>
              {page?.updated_at && (
                <p className="mt-1 text-xs text-gray-400">
                  {pick(locale, "Last updated:", "সর্বশেষ হালনাগাদ:")}{" "}
                  {new Date(page.updated_at).toLocaleDateString()}
                </p>
              )}
            </div>

            <Link
              href="/admin/website/pages"
              className="inline-flex items-center text-xs text-gray-400 hover:text-blue-600"
            >
              ✎ {pick(locale, "Edit in Admin", "অ্যাডমিনে সম্পাদনা")}
            </Link>
          </div>

          <article
            className="prose prose-blue max-w-none text-gray-700 leading-relaxed space-y-4"
            dangerouslySetInnerHTML={{ __html: content }}
          />
        </div>

        {/* Sidebar Sublinks */}
        <aside className="space-y-6">
          <div className="rounded-lg border bg-gray-50 p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
              {pick(locale, "In this section", "এই বিভাগের আরও পৃষ্ঠা")}
            </h3>
            <ul className="space-y-1.5 text-xs">
              {sublinks.map((link) => {
                const isActive = link.href.endsWith(slug) || link.href === `/${slug}`;
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className={`block rounded px-2.5 py-1.5 font-medium transition ${
                        isActive
                          ? "bg-blue-600 text-white"
                          : "text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {localizeNavTitle(link.href, link.title, locale)}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Quick Help Card */}
          <div className="rounded-lg border border-blue-100 bg-blue-50/60 p-4 space-y-2">
            <h4 className="text-xs font-bold text-blue-900">
              {pick(locale, "Need Assistance?", "সহায়তা প্রয়োজন?")}
            </h4>
            <p className="text-xs text-blue-800">
              {pick(
                locale,
                "Contact our college administration office during working hours (8:00 AM - 3:00 PM).",
                "অফিস চলাকালীন সময়ে (সকাল ৮:০০ - দুপুর ৩:০০) আমাদের কলেজ প্রশাসনিক অফিসে যোগাযোগ করুন।"
              )}
            </p>
            <div className="pt-2">
              <Link
                href="/contact"
                className="inline-block rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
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
