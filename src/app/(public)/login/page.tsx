import LoginForm from "@/components/auth/LoginForm";
import { getServerLocale } from "@/lib/i18n/server";
import { pick } from "@/lib/i18n/translations";

// Login / Portal page. One login for Admin, Teacher and Student; the role decides the destination.
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const [{ next }, locale] = await Promise.all([searchParams, getServerLocale()]);

  return (
    <div className="mx-auto max-w-lg space-y-5 py-6 px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          {pick(locale, "College Portal Sign-In", "কলেজ পোর্টাল সাইন-ইন")}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {pick(
            locale,
            "Sign in to access your administrative workspace, teacher portal, or student dashboard.",
            "আপনার অ্যাডমিন প্যানেল, শিক্ষক পোর্টাল অথবা শিক্ষার্থী ড্যাশবোর্ডে প্রবেশ করতে সাইন-ইন করুন।"
          )}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <LoginForm next={next} />
      </div>
    </div>
  );
}
