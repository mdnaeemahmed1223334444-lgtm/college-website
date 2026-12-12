import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getBrandingSettings } from "@/features/website/queries";
import StudentLoginForm from "@/components/student/StudentLoginForm";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";
import { getServerLocale } from "@/lib/i18n/server";
import { localizeCollegeName, pick } from "@/lib/i18n/translations";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Login | Student Portal",
  description: "Sign in to your student portal to access your academic records, attendance, and notices.",
};

export default async function StudentLoginPage() {
  const student = await getAuthenticatedStudent();
  if (student) {
    redirect("/student/dashboard");
  }

  const [branding, locale] = await Promise.all([getBrandingSettings(), getServerLocale()]);
  const collegeName = localizeCollegeName(locale, branding.collegeName);
  const shortName = branding.shortName || "HRMDC";

  return (
    <div className="student-portal-root min-h-[100dvh] pt-safe pb-safe flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-100 px-4 py-8 sm:py-12">
      <div className="w-full max-w-md profile-fade-up">
        <div className="flex justify-end mb-3">
          <LanguageSwitcher variant="light" />
        </div>

        {/* College Branding */}
        <div className="text-center mb-6 sm:mb-8">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt={collegeName}
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full object-cover mx-auto mb-3 sm:mb-4 shadow-lg ring-4 ring-white bg-white"
            />
          ) : (
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-[#101f32] flex items-center justify-center mx-auto mb-3 sm:mb-4 shadow-lg ring-4 ring-white">
              <span className="text-xl sm:text-2xl font-serif font-bold text-[#c5a46d]">
                {shortName.slice(0, 2)}
              </span>
            </div>
          )}
          <h1 className="text-lg sm:text-2xl font-black text-[#101f32] tracking-tight leading-snug px-2">
            {collegeName}
          </h1>
          <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-1">
            {pick(locale, "Official Student Portal", "অফিসিয়াল শিক্ষার্থী পোর্টাল")}
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200/80 overflow-hidden">
          <div className="bg-gradient-to-r from-[#101f32] via-[#19304d] to-[#1e3a5f] px-5 sm:px-6 py-4 sm:py-5">
            <h2 className="text-base sm:text-lg font-bold text-white">
              {pick(locale, "Sign In to Your Account", "আপনার অ্যাকাউন্টে সাইন-ইন করুন")}
            </h2>
            <p className="text-blue-200/90 text-xs mt-0.5">
              {pick(
                locale,
                "Works seamlessly on PC, Android & iPhone",
                "পিসি, অ্যান্ড্রয়েড ও আইফোনে সহজে ব্যবহারযোগ্য"
              )}
            </p>
          </div>

          <div className="p-5 sm:p-6">
            <StudentLoginForm />
          </div>
        </div>

        {/* Footer links */}
        <div className="mt-6 text-center space-y-2.5">
          <p className="text-xs text-slate-500 px-2">
            {pick(
              locale,
              "Forgot your password? Contact the college administration office.",
              "পাসওয়ার্ড ভুলে গেছেন? কলেজ প্রশাসনিক অফিসে যোগাযোগ করুন।"
            )}
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl text-xs font-bold text-[#101f32] hover:bg-white/80 transition"
          >
            {pick(locale, "← Back to College Website", "← কলেজ ওয়েবসাইটে ফিরে যান")}
          </Link>
        </div>
      </div>
    </div>
  );
}
