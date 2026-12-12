import Link from "next/link";
import { getServerLocale } from "@/lib/i18n/server";
import { pick, toBanglaDigits } from "@/lib/i18n/translations";

export default async function NotFound() {
  const locale = await getServerLocale();

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-bold text-blue-600">
        {locale === "bn" ? toBanglaDigits(404) : "404"}
      </p>
      <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight text-gray-900">
        {pick(locale, "Page not found", "পৃষ্ঠাটি পাওয়া যায়নি")}
      </h1>
      <p className="mt-2 text-sm text-gray-500">
        {pick(
          locale,
          "Sorry, we couldn't find the page you're looking for.",
          "দুঃখিত, আপনি যে পৃষ্ঠাটি খুঁজছেন তা পাওয়া যায়নি।"
        )}
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700"
      >
        {pick(locale, "Back to home", "হোম পেজে ফিরে যান")}
      </Link>
    </main>
  );
}
