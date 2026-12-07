import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getBrandingSettings } from "@/features/website/queries";

export const metadata = {
  title: "Digital Student ID Card | Student Portal",
  description: "Official digital identity card with student details and campus entry credentials.",
};

export default async function StudentIdCardPage() {
  const student = await getAuthenticatedStudent();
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
            Digital Student ID Card
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Official college digital identity credential and campus entry pass.
          </p>
        </div>
        <Link
          href="/student/dashboard"
          className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
        >
          ← Dashboard
        </Link>
      </div>

      {/* ID Card Outer (Responsive from 320px iPhone SE to Desktop PC) */}
      <div className="sp-enter profile-hero-sheen sp-card-interactive relative overflow-hidden rounded-3xl border-2 border-[#101f32] bg-gradient-to-br from-[#101f32] via-[#19304f] to-[#0f172a] text-white shadow-2xl p-4 sm:p-7">
        {/* Subtle Gold Accent Top Strip */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#c5a46d] via-[#f0dca8] to-[#c5a46d]" />

        {/* Subtle Watermark */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none flex items-center justify-center overflow-hidden">
          <span className="text-6xl sm:text-[110px] font-black uppercase tracking-widest">
            {shortName}
          </span>
        </div>

        {/* Top Institution Header */}
        <div className="relative flex items-center gap-3 sm:gap-4 border-b border-white/15 pb-4 pt-1">
          {branding.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={branding.logoUrl}
              alt="College Logo"
              className="h-12 w-12 sm:h-16 sm:w-16 rounded-full object-cover ring-2 ring-[#c5a46d]/70 bg-white shrink-0"
            />
          ) : (
            <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-white/10 ring-2 ring-[#c5a46d]/70 flex items-center justify-center text-base sm:text-xl font-black text-[#dfc89f] shrink-0">
              {shortName.slice(0, 2)}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm sm:text-lg font-black tracking-tight uppercase leading-snug text-white break-words">
              {collegeName}
            </h3>
            <p className="text-[10px] sm:text-xs text-blue-200 mt-0.5 break-words">
              EIIN: {branding.eiin || "108386"} • Code: {branding.collegeCode || "DB-1043, NU-6633"}
            </p>
            <span className="inline-block mt-1.5 rounded-md bg-[#c5a46d] px-2 py-0.5 text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#101f32]">
              STUDENT IDENTITY CARD
            </span>
          </div>
        </div>

        {/* Body Content */}
        <div className="relative mt-5 sm:mt-6 flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
          {/* Student Photo */}
          <div className="shrink-0 text-center">
            {student.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photo_url}
                alt={student.full_name}
                loading="lazy"
                className="h-32 w-28 sm:h-36 sm:w-32 rounded-2xl object-cover ring-4 ring-white/25 shadow-lg bg-slate-800 mx-auto transition-transform duration-300 hover:scale-105"
              />
            ) : (
              <div className="h-32 w-28 sm:h-36 sm:w-32 rounded-2xl bg-white/10 ring-4 ring-white/25 flex items-center justify-center shadow-lg mx-auto">
                <span className="text-4xl font-black text-[#dfc89f]">
                  {student.full_name.charAt(0)}
                </span>
              </div>
            )}
            <div className="mt-2.5">
              <span className="inline-block rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-0.5 text-[10px] font-extrabold text-emerald-300 uppercase tracking-wider">
                ● {student.status}
              </span>
            </div>
          </div>

          {/* Student Details */}
          <div className="flex-1 w-full min-w-0 space-y-3 text-center sm:text-left">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                Student Name
              </div>
              <div className="text-lg sm:text-xl font-black text-white leading-tight break-words">
                {student.full_name}
              </div>
              {student.bangla_name && (
                <div className="text-xs text-blue-200 font-medium mt-0.5">
                  {student.bangla_name}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-3 border-t border-white/15 text-xs text-left">
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Student ID
                </span>
                <span className="font-mono font-bold text-[#dfc89f] text-xs sm:text-sm break-all">
                  {student.student_code}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Roll Number
                </span>
                <span className="font-bold text-white text-xs sm:text-sm">#{student.roll}</span>
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Batch / Year
                </span>
                <span className="font-bold text-white break-words">{student.batch_name}</span>
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Group / Stream
                </span>
                <span className="font-bold text-white">
                  {studyGroupLabel[student.study_group] || student.study_group}
                </span>
              </div>
              {student.blood_group && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    Blood Group
                  </span>
                  <span className="font-bold text-rose-300">{student.blood_group}</span>
                </div>
              )}
              {student.phone && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    Contact Phone
                  </span>
                  <span className="font-mono text-white text-[11px] break-all">
                    {student.phone}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Smart Card Strip */}
        <div className="relative mt-5 sm:mt-6 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-blue-200">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>🪪 Smart Card:</span>
            <span className="font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded-md break-all">
              {student.rfid_card_id || "GATE-PASS REGISTERED"}
            </span>
          </div>
          <div className="font-mono text-[10px] text-blue-300 tracking-wider sm:text-right">
            SESSION: {student.academic_session || "2025-2026"}
          </div>
        </div>
      </div>

      {/* Guidelines Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 text-xs text-slate-600 space-y-2 shadow-2xs">
        <h3 className="font-extrabold text-sm text-slate-900">ID Card Guidelines</h3>
        <ul className="list-disc list-inside space-y-1.5 leading-relaxed">
          <li>Carry your physical or digital ID card during college hours and examinations.</li>
          <li>Tap your registered RFID card at Gate 01 for automated attendance logging.</li>
          <li>For lost cards or data corrections, contact the College Registrar office.</li>
        </ul>
      </div>
    </div>
  );
}
