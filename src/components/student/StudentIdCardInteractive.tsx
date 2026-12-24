"use client";

import { AuroraBackground, DecryptedText, ShinyText, TiltedCard } from "@/components/ui/reactbits";

interface StudentIdCardInteractiveProps {
  collegeName: string;
  shortName: string;
  logoUrl?: string | null;
  eiin: string;
  collegeCode: string;
  student: {
    fullName: string;
    banglaName?: string | null;
    studentCode: string;
    roll?: number | null;
    batchName?: string | null;
    studyGroupLabel: string;
    bloodGroup?: string | null;
    phone?: string | null;
    photoUrl?: string | null;
    status?: string | null;
    academicSession?: string | null;
    mainSubject?: string | null;
    optionalSubject?: string | null;
    sscGpa?: string | null;
    sscRoll?: string | null;
    sscRegistration?: string | null;
  };
}

export default function StudentIdCardInteractive({
  collegeName,
  shortName,
  logoUrl,
  eiin,
  collegeCode,
  student,
}: StudentIdCardInteractiveProps) {
  return (
    <TiltedCard maxTilt={6} className="sp-enter rounded-3xl">
      <AuroraBackground
        variant="royal"
        className="rounded-3xl border-2 border-[#c5a46d]/40 text-white shadow-2xl shadow-slate-950/25 p-4 sm:p-7"
      >
        {/* Subtle Gold Accent Top Strip */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#c5a46d] via-[#fff2cc] to-[#c5a46d]" />

        {/* Subtle Watermark */}
        <div className="absolute inset-0 opacity-[0.04] pointer-events-none flex items-center justify-center overflow-hidden">
          <span className="text-6xl sm:text-[110px] font-black uppercase tracking-widest">
            {shortName}
          </span>
        </div>

        {/* Top Institution Header */}
        <div className="relative flex items-center gap-3 sm:gap-4 border-b border-white/15 pb-4 pt-1">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt="College Logo"
              className="h-12 w-12 sm:h-16 sm:w-16 rounded-full object-cover ring-2 ring-[#c5a46d]/80 bg-white shrink-0"
            />
          ) : (
            <div className="h-12 w-12 sm:h-16 sm:w-16 rounded-full bg-white/10 ring-2 ring-[#c5a46d]/80 flex items-center justify-center text-base sm:text-xl font-black text-[#dfc89f] shrink-0">
              {shortName.slice(0, 2)}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="text-sm sm:text-lg font-black tracking-tight uppercase leading-snug text-white break-words">
              {collegeName}
            </h3>
            <p className="text-[10px] sm:text-xs text-blue-200 mt-0.5 break-words">
              EIIN: {eiin} • Code: {collegeCode}
            </p>
            <div className="inline-flex items-center gap-1.5 mt-1.5 rounded-md bg-white/10 border border-[#c5a46d]/50 px-2.5 py-0.5">
              <ShinyText
                text="OFFICIAL STUDENT IDENTITY CARD"
                tone="gold"
                className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest"
              />
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="relative mt-5 sm:mt-6 flex flex-col sm:flex-row gap-5 sm:gap-6 items-center sm:items-start">
          {/* Student Photo */}
          <div className="shrink-0 text-center">
            {student.photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photoUrl}
                alt={student.fullName}
                loading="lazy"
                className="h-32 w-28 sm:h-36 sm:w-32 rounded-2xl object-cover ring-4 ring-white/25 shadow-lg bg-slate-800 mx-auto"
              />
            ) : (
              <div className="h-32 w-28 sm:h-36 sm:w-32 rounded-2xl bg-white/10 ring-4 ring-white/25 flex items-center justify-center shadow-lg mx-auto">
                <span className="text-4xl font-black text-[#dfc89f]">
                  {student.fullName.charAt(0)}
                </span>
              </div>
            )}
            <div className="mt-2.5">
              <span className="inline-block rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-0.5 text-[10px] font-extrabold text-emerald-300 uppercase tracking-wider">
                ● {student.status || "ACTIVE"}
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
                {student.fullName}
              </div>
              {student.banglaName && (
                <div className="text-xs text-blue-200 font-medium mt-0.5">
                  {student.banglaName}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 pt-3 border-t border-white/15 text-xs text-left">
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Student ID
                </span>
                <DecryptedText
                  text={student.studentCode}
                  className="font-mono font-bold text-[#f3dfb6] text-xs sm:text-sm break-all"
                />
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Roll Number
                </span>
                <span className="font-bold text-white text-xs sm:text-sm">
                  {student.roll != null ? `#${student.roll}` : "Pending"}
                </span>
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Batch / Year
                </span>
                <span className="font-bold text-white break-words">{student.batchName}</span>
              </div>
              <div className="min-w-0">
                <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                  Group / Stream
                </span>
                <span className="font-bold text-white">{student.studyGroupLabel}</span>
              </div>
              {student.mainSubject && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    Main Subject
                  </span>
                  <span className="font-bold text-emerald-300 break-words">{student.mainSubject}</span>
                </div>
              )}
              {student.optionalSubject && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    Optional (4th) Subject
                  </span>
                  <span className="font-bold text-amber-200 break-words">{student.optionalSubject}</span>
                </div>
              )}
              {student.sscGpa && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    SSC GPA
                  </span>
                  <span className="font-mono font-bold text-white">{student.sscGpa}</span>
                </div>
              )}
              {student.sscRoll && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    SSC Roll No.
                  </span>
                  <span className="font-mono font-bold text-white">{student.sscRoll}</span>
                </div>
              )}
              {student.sscRegistration && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    SSC Reg. No.
                  </span>
                  <span className="font-mono font-bold text-white break-all">{student.sscRegistration}</span>
                </div>
              )}
              {student.bloodGroup && (
                <div className="min-w-0">
                  <span className="text-blue-300 font-semibold block text-[10px] uppercase">
                    Blood Group
                  </span>
                  <span className="font-bold text-rose-300">{student.bloodGroup}</span>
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

        {/* Bottom Verified ID Strip */}
        <div className="relative mt-5 sm:mt-6 pt-3.5 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-blue-200">
          <div className="flex flex-wrap items-center gap-1.5">
            <span>🎓 Official Pass:</span>
            <span className="font-mono font-bold text-white bg-white/10 px-2 py-0.5 rounded-md break-all">
              <DecryptedText text={student.studentCode} />
            </span>
          </div>
          <div className="font-mono text-[10px] text-blue-300 tracking-wider sm:text-right">
            SESSION: {student.academicSession || "2025-2026"}
          </div>
        </div>
      </AuroraBackground>
    </TiltedCard>
  );
}
