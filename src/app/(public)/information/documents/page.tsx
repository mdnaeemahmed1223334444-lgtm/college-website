import Link from "next/link";
import { getDocuments } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { pick, toBanglaDigits, type Locale } from "@/lib/i18n/translations";

function localizeDocumentCategory(locale: Locale, category?: string | null): string {
  if (!category) return pick(locale, "General", "সাধারণ");
  const key = category.toLowerCase().trim();
  if (key === "all") return pick(locale, "All", "সকল");
  if (locale !== "bn") return category;
  const map: Record<string, string> = {
    admission: "ভর্তি",
    syllabus: "সিলেবাস",
    "general forms": "সাধারণ ফর্ম",
    policies: "নীতিমালা",
    academic: "একাডেমিক",
    examination: "পরীক্ষা",
    general: "সাধারণ",
  };
  return map[key] || category;
}

export default async function PublicDocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const [{ category }, locale] = await Promise.all([searchParams, getServerLocale()]);
  const documents = await getDocuments({
    category: category || "all",
    activeOnly: true,
  });

  const categories = ["all", "Admission", "Syllabus", "General Forms", "Policies"];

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
          {pick(locale, "Important Documents", "গুরুত্বপূর্ণ ডকুমেন্টস")}
        </span>
      </nav>

      <div className="border-b pb-4">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          {pick(locale, "Downloadable Documents & Forms", "ডাউনলোডযোগ্য ডকুমেন্ট ও ফর্মসমূহ")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            locale,
            "Official syllabus guides, admission prospectuses, leave forms, and institutional conduct handbooks.",
            "অফিসিয়াল সিলেবাস গাইড, ভর্তি প্রসপেক্টাস, ছুটির আবেদন ফর্ম এবং প্রাতিষ্ঠানিক আচরণবিধি নির্দেশিকা।"
          )}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {categories.map((c) => {
          const isActive = (!category && c === "all") || category?.toLowerCase() === c.toLowerCase();
          return (
            <Link
              key={c}
              href={
                c === "all"
                  ? "/information/documents"
                  : `/information/documents?category=${encodeURIComponent(c)}`
              }
              className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                isActive
                  ? "bg-blue-600 text-white shadow-xs"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              {localizeDocumentCategory(locale, c)}
            </Link>
          );
        })}
      </div>

      {/* Documents Table */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs text-gray-600">
            <thead
              className={`border-b bg-gray-50 text-[11px] font-semibold text-gray-500 ${
                locale === "bn" ? "" : "uppercase"
              }`}
            >
              <tr>
                <th className="px-5 py-3.5">{pick(locale, "Document Title", "ডকুমেন্টের শিরোনাম")}</th>
                <th className="px-5 py-3.5">{pick(locale, "Category", "বিভাগ")}</th>
                <th className="px-5 py-3.5">{pick(locale, "Format & Size", "ফরম্যাট ও সাইজ")}</th>
                <th className="px-5 py-3.5 text-right">{pick(locale, "Download", "ডাউনলোড")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {documents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-400">
                    {pick(
                      locale,
                      "No documents found in this section.",
                      "এই বিভাগে কোনো ডকুমেন্ট পাওয়া যায়নি।"
                    )}
                  </td>
                </tr>
              ) : (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-xs font-bold text-red-700">
                          {doc.file_type}
                        </span>
                        <span className="font-semibold text-gray-900 text-sm">{doc.title}</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="whitespace-nowrap rounded bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-700">
                        {localizeDocumentCategory(locale, doc.category)}
                      </span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap font-mono text-gray-500">
                      {doc.file_type}
                      {doc.file_size
                        ? ` • ${locale === "bn" ? toBanglaDigits(doc.file_size) : doc.file_size}`
                        : ""}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <a
                        href={`${doc.file_url}${doc.file_url.includes("?") ? "&" : "?"}download=1`}
                        download
                        className="inline-flex whitespace-nowrap items-center gap-1.5 rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 transition"
                      >
                        <span>📥</span> {pick(locale, "Direct Download", "সরাসরি ডাউনলোড")}
                      </a>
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
