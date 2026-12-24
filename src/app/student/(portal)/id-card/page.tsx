import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getBrandingSettings } from "@/features/website/queries";
import StudentIdCardInteractive from "@/components/student/StudentIdCardInteractive";
import { getServerLocale } from "@/lib/i18n/server";
import { pick } from "@/lib/i18n/translations";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Digital Student ID Card | Student Portal",
  description: "Official digital identity card with student details and campus entry credentials.",
};

export default async function StudentIdCardPage() {
  const [student, locale] = await Promise.all([
    getAuthenticatedStudent(),
    getServerLocale(),
  ]);
  if (!student) redirect("/student/login");

  const branding = await getBrandingSettings();
  const collegeName = branding.collegeName || "Hedayet Rashida Memorial Degree College";
  const shortName = branding.shortName || "HRMDC";

  const studyGroupLabel: Record<string, string> = {
    science: "Science",
    business_studies: "Business Studies",
    humanities: "Humanities",
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-2xl mx-auto w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {pick(locale, "Digital Student ID Card", "ডিজিটাল স্টুডেন্ট আইডি কার্ড")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pick(
              locale,
              "Interactive 3D holographic college identity credential & smart gate pass.",
              "ইন্টারেক্টিভ থ্রিডি ডিজিটাল কলেজ পরিচয়পত্র এবং স্মার্ট গেট পাস।"
            )}
          </p>
        </div>
        <Link
          href="/student/dashboard"
          prefetch={false}
          className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
        >
          {pick(locale, "← Dashboard", "← ড্যাশবোর্ড")}
        </Link>
      </div>

      {/* Interactive 3D Tilted Holographic ID Card */}
      <StudentIdCardInteractive
        collegeName={collegeName}
        shortName={shortName}
        logoUrl={branding.logoUrl}
        eiin={branding.eiin || "108386"}
        collegeCode={branding.collegeCode || "DB-1043, NU-6633"}
        student={{
          fullName: student.full_name,
          banglaName: student.bangla_name,
          studentCode: student.student_code,
          roll: student.roll,
          batchName: student.batch_name,
          studyGroupLabel: studyGroupLabel[student.study_group] || student.study_group,
          bloodGroup: student.blood_group,
          phone: student.phone,
          photoUrl: student.photo_url,
          status: student.status,
          academicSession: student.academic_session,
          mainSubject: student.main_subject,
          optionalSubject: student.optional_subject,
          sscGpa: student.ssc_gpa,
          sscRoll: student.ssc_roll,
          sscRegistration: student.ssc_registration,
        }}
      />

      {/* Guidelines Card */}
      <div className="rounded-2xl border border-slate-200 bg-white/95 p-4 sm:p-5 text-xs text-slate-600 space-y-2 shadow-2xs">
        <h3 className="font-extrabold text-sm text-slate-900">
          {pick(locale, "ID Card Guidelines", "আইডি কার্ড ব্যবহারের নির্দেশিকা")}
        </h3>
        <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
          <li>
            {pick(
              locale,
              "Carry your physical or digital ID card during college hours and examinations.",
              "কলেজ চলাকালীন এবং পরীক্ষার সময় আপনার মূল অথবা ডিজিটাল আইডি কার্ড সঙ্গে রাখুন।"
            )}
          </li>
          <li>
            {pick(
              locale,
              "Tap your college ID card at Gate 01 for automated attendance logging.",
              "স্বয়ংক্রিয় উপস্থিতির জন্য গেট ০১-এ আপনার কলেজ আইডি কার্ড স্ক্যান করুন।"
            )}
          </li>
          <li>
            {pick(
              locale,
              "For lost cards or data corrections, contact the College Registrar office.",
              "কার্ড হারিয়ে গেলে বা তথ্য সংশোধনের জন্য কলেজ রেজিস্ট্রার অফিসে যোগাযোগ করুন।"
            )}
          </li>
        </ul>
      </div>
    </div>
  );
}
