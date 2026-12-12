import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getDocuments } from "@/features/content/queries";
import { getServerLocale } from "@/lib/i18n/server";
import { pick, toBanglaDigits } from "@/lib/i18n/translations";

export const metadata = {
  title: "Download Documents | Student Portal",
  description: "Download academic forms, syllabi, admission guidelines, and certificates.",
};

export default async function StudentDocumentsPage() {
  const [student, locale] = await Promise.all([
    getAuthenticatedStudent(),
    getServerLocale(),
  ]);
  if (!student) redirect("/student/login");

  const documents = await getDocuments({ activeOnly: true });

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {pick(locale, "Download Documents", "ডকুমেন্ট ডাউনলোড")}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {pick(
              locale,
              "Official forms, syllabus files, and administrative document downloads.",
              "অফিসিয়াল ফর্ম, সিলেবাস এবং প্রশাসনিক নথিপত্র ডাউনলোড করুন।"
            )}
          </p>
        </div>
        <Link
          href="/student/dashboard"
          className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-xs"
        >
          {pick(locale, "← Dashboard", "← ড্যাশবোর্ড")}
        </Link>
      </div>

      {/* Student's Uploaded Document (if available) */}
      {student.document_url && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-5 shadow-xs">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-block rounded-full bg-indigo-200 text-indigo-900 px-2.5 py-0.5 text-[10px] font-extrabold uppercase">
                {pick(locale, "Your Personal Document", "আপনার ব্যক্তিগত ডকুমেন্ট")}
              </span>
              <h3 className="text-base font-bold text-indigo-950 mt-1">
                {student.document_name ||
                  pick(locale, "Official Enrolled Student Document", "অফিসিয়াল শিক্ষার্থী ডকুমেন্ট")}
              </h3>
              <p className="text-xs text-indigo-800 mt-0.5">
                {pick(
                  locale,
                  "Uploaded and verified by the College Administration Office.",
                  "কলেজ প্রশাসন অফিস কর্তৃক আপলোড ও যাচাইকৃত।"
                )}
              </p>
            </div>
            <a
              href={student.document_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800 shadow-xs transition"
            >
              📥 {pick(locale, "Download", "ডাউনলোড")}
            </a>
          </div>
        </div>
      )}

      {/* General College Documents */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-xs">
        <div className="p-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
          <h3 className="font-bold text-sm text-gray-900">
            {pick(locale, "College Documents & Forms", "কলেজের ডকুমেন্ট ও ফর্মসমূহ")}
          </h3>
          <span className="text-xs font-semibold text-gray-500">
            {pick(
              locale,
              `${documents.length} files available`,
              `${toBanglaDigits(documents.length)}টি ফাইল উপলব্ধ`
            )}
          </span>
        </div>

        <div className="divide-y divide-gray-100">
          {documents.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-xs">
              {pick(locale, "No general documents uploaded yet.", "এখনো কোনো সাধারণ ডকুমেন্ট আপলোড করা হয়নি।")}
            </div>
          ) : (
            documents.map((doc) => (
              <div
                key={doc.id}
                className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 hover:bg-gray-50/60 transition"
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-0.5">📄</span>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900">{doc.title}</h4>
                    <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-gray-500">
                      <span className="bg-gray-100 px-2 py-0.5 rounded font-medium">{doc.category}</span>
                      {doc.file_type && <span className="uppercase font-mono">{doc.file_type}</span>}
                      {doc.file_size && <span>• {doc.file_size}</span>}
                    </div>
                  </div>
                </div>

                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg border border-gray-300 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-xs self-start sm:self-center transition"
                >
                  {pick(locale, "Download File ↗", "ফাইল ডাউনলোড ↗")}
                </a>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
