"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { studentChangePasswordAction } from "@/features/students/auth-actions";
import type { StudentAuthFeedback } from "@/features/students/auth-actions";
import {
  AuroraBackground,
  BlurText,
  DecryptedText,
  SpotlightCard,
} from "@/components/ui/reactbits";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export interface StudentProfileData {
  id: string;
  student_code: string;
  full_name: string;
  bangla_name?: string | null;
  batch_name?: string | null;
  study_group?: string | null;
  roll?: number | null;
  section?: string | null;
  status?: string | null;
  gender?: string | null;
  religion?: string | null;
  date_of_birth?: string | null;
  blood_group?: string | null;
  phone?: string | null;
  email?: string | null;
  notification_whatsapp?: string | null;
  notification_email?: string | null;
  address?: string | null;
  permanent_address?: string | null;
  father_name?: string | null;
  father_phone?: string | null;
  mother_name?: string | null;
  mother_phone?: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  guardian_relation?: string | null;
  photo_url?: string | null;
  academic_session?: string | null;
  admission_date?: string | null;
  previous_institution?: string | null;
  ssc_gpa?: string | null;
  ssc_roll?: string | null;
  ssc_registration?: string | null;
  main_subject?: string | null;
  optional_subject?: string | null;
}

export interface StudentExamSummary {
  examName: string;
  subjectCount: number;
  totalObtained: number;
  totalPossible: number;
  percentage: number;
  avgGpa: string | null;
}

interface StudentProfileClientProps {
  student: StudentProfileData;
  examSummaries: StudentExamSummary[];
}

type ProfileTab = "overview" | "academic" | "results" | "personal" | "security";

const studyGroupLabel: Record<string, string> = {
  science: "Science",
  business_studies: "Business Studies",
  humanities: "Humanities",
};

const TABS: { id: ProfileTab; label: string; labelBn: string; icon: string }[] = [
  { id: "overview", label: "Overview", labelBn: "এক নজরে", icon: "✨" },
  { id: "academic", label: "Academic", labelBn: "একাডেমিক", icon: "🎓" },
  { id: "results", label: "Results", labelBn: "ফলাফল", icon: "🏆" },
  { id: "personal", label: "Personal & Family", labelBn: "ব্যক্তিগত ও পরিবার", icon: "👤" },
  { id: "security", label: "Security", labelBn: "নিরাপত্তা", icon: "🔒" },
];

function formatDateGB(val?: string | null): string | undefined {
  if (!val) return undefined;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function InfoRow({
  label,
  value,
  href,
  mono = false,
  onCopy,
}: {
  label: string;
  value?: string | number | null;
  href?: string;
  mono?: boolean;
  onCopy?: (text: string, label: string) => void;
}) {
  if (value === undefined || value === null || value === "") return null;
  const strValue = String(value);

  return (
    <div className="group flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4 py-3 px-2 -mx-2 rounded-xl border-b border-slate-100 last:border-0 transition-colors duration-200 hover:bg-slate-50/90">
      <dt className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500 sm:w-44 shrink-0">
        {label}
      </dt>
      <dd className="flex items-center justify-between sm:justify-end gap-2 text-sm text-slate-900 font-semibold break-words min-w-0 flex-1 sm:text-right">
        <span className={mono ? "font-mono tracking-tight" : ""}>
          {href ? (
            <a
              href={href}
              className="text-blue-700 hover:text-blue-900 hover:underline transition-colors"
            >
              {strValue}
            </a>
          ) : (
            strValue
          )}
        </span>
        {onCopy && (
          <button
            type="button"
            onClick={() => onCopy(strValue, label)}
            title={`Copy ${label}`}
            className="inline-flex items-center justify-center h-7 w-7 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-[#101f32] hover:border-slate-300 active:scale-90 transition-all shrink-0 cursor-pointer"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </button>
        )}
      </dd>
    </div>
  );
}

function ProfileCard({
  title,
  icon,
  action,
  delayMs = 0,
  children,
}: {
  title: string;
  icon?: string;
  action?: React.ReactNode;
  delayMs?: number;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{ animationDelay: `${delayMs}ms` }}
      className="profile-fade-up profile-card-smooth rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs"
    >
      <div className="bg-gradient-to-r from-slate-50 to-white border-b border-slate-200/80 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
        <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          {icon && <span className="text-sm leading-none">{icon}</span>}
          <span>{title}</span>
        </h2>
        {action}
      </div>
      <div className="px-4 sm:px-5 py-2">{children}</div>
    </section>
  );
}

const initialPwdState: StudentAuthFeedback = {};

function PasswordSecurityForm() {
  const { pick } = useLanguage();
  const [state, formAction, isPending] = useActionState(
    studentChangePasswordAction,
    initialPwdState
  );
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newPwd, setNewPwd] = useState("");

  const strength = useMemo(() => {
    if (!newPwd) return { score: 0, label: "", color: "bg-slate-200" };
    let score = 0;
    if (newPwd.length >= 6) score += 1;
    if (newPwd.length >= 10) score += 1;
    if (/[A-Z]/.test(newPwd) && /[a-z]/.test(newPwd)) score += 1;
    if (/[0-9]/.test(newPwd) || /[^A-Za-z0-9]/.test(newPwd)) score += 1;

    if (score <= 1) return { score: 25, label: "Weak", color: "bg-rose-500" };
    if (score === 2) return { score: 50, label: "Fair", color: "bg-amber-500" };
    if (score === 3) return { score: 75, label: "Good", color: "bg-blue-500" };
    return { score: 100, label: "Strong", color: "bg-emerald-500" };
  }, [newPwd]);

  return (
    <form action={formAction} className="space-y-4 py-3">
      {state.error && (
        <div
          role="alert"
          className="profile-panel-switch rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs sm:text-sm text-rose-700 flex items-start gap-2.5"
        >
          <span className="text-base leading-none mt-0.5">⚠️</span>
          <p className="font-semibold">{state.error}</p>
        </div>
      )}

      {state.success && state.message && (
        <div
          role="status"
          className="profile-panel-switch rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-800 flex items-start gap-2.5"
        >
          <span className="text-base leading-none mt-0.5">✅</span>
          <p className="font-semibold">{state.message}</p>
        </div>
      )}

      <div>
        <label
          htmlFor="current_password"
          className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
        >
          {pick("Current Password", "বর্তমান পাসওয়ার্ড")}
        </label>
        <div className="relative">
          <input
            id="current_password"
            name="current_password"
            type={showCurrent ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder={pick("Enter current password", "বর্তমান পাসওয়ার্ড লিখুন")}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-3.5 pr-11 text-base sm:text-sm text-slate-900 placeholder-slate-400 transition"
          />
          <button
            type="button"
            onClick={() => setShowCurrent((v) => !v)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition cursor-pointer"
            aria-label={showCurrent ? "Hide current password" : "Show current password"}
          >
            {showCurrent ? "🙈" : "👁️"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="new_password"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            {pick("New Password", "নতুন পাসওয়ার্ড")}
          </label>
          <div className="relative">
            <input
              id="new_password"
              name="new_password"
              type={showNew ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder={pick("At least 6 characters", "কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড")}
              className="w-full h-11 rounded-xl border border-slate-300 bg-white pl-3.5 pr-11 text-base sm:text-sm text-slate-900 placeholder-slate-400 transition"
            />
            <button
              type="button"
              onClick={() => setShowNew((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 h-9 w-9 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 transition cursor-pointer"
              aria-label={showNew ? "Hide new password" : "Show new password"}
            >
              {showNew ? "🙈" : "👁️"}
            </button>
          </div>
          {newPwd.length > 0 && (
            <div className="mt-2 space-y-1">
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                  style={{ width: `${strength.score}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Password strength: <span className="text-slate-800">{strength.label}</span>
              </p>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="confirm_password"
            className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            {pick("Confirm New Password", "নতুন পাসওয়ার্ড নিশ্চিত করুন")}
          </label>
          <input
            id="confirm_password"
            name="confirm_password"
            type={showNew ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            placeholder={pick("Re-enter new password", "পুনরায় নতুন পাসওয়ার্ড লিখুন")}
            className="w-full h-11 rounded-xl border border-slate-300 bg-white px-3.5 text-base sm:text-sm text-slate-900 placeholder-slate-400 transition"
          />
        </div>
      </div>

      <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
        <p className="text-xs text-slate-500">
          {pick(
            "Keep your password private to protect your academic records.",
            "আপনার একাডেমিক তথ্য সুরক্ষিত রাখতে পাসওয়ার্ড গোপন রাখুন।"
          )}
        </p>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-gradient-to-r from-[#101f32] via-[#1b365d] to-blue-800 text-xs sm:text-sm font-bold text-white shadow-sm hover:shadow-md hover:opacity-95 active:scale-[0.98] disabled:opacity-60 transition-all cursor-pointer"
        >
          {isPending
            ? pick("Updating...", "হালনাগাদ হচ্ছে...")
            : pick("Update Password", "পাসওয়ার্ড পরিবর্তন করুন")}
        </button>
      </div>
    </form>
  );
}

export default function StudentProfileClient({
  student,
  examSummaries,
}: StudentProfileClientProps) {
  const { isBn, pick } = useLanguage();
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const [toast, setToast] = useState<string | null>(null);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2400);
    return () => clearTimeout(t);
  }, [toast]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast(`${label} copied: ${text}`);
    } catch {
      setToast(`Unable to copy ${label}`);
    }
  };

  // Profile completeness calculation for smooth visual progress bar
  const completeness = useMemo(() => {
    const fields = [
      student.full_name,
      student.student_code,
      student.batch_name,
      student.study_group,
      student.roll,
      student.phone,
      student.email,
      student.date_of_birth,
      student.blood_group,
      student.address,
      student.father_name,
      student.mother_name,
      student.photo_url,
    ];
    const filled = fields.filter((f) => f !== null && f !== undefined && String(f).trim() !== "").length;
    return Math.round((filled / fields.length) * 100);
  }, [student]);

  const groupDisplay =
    studyGroupLabel[student.study_group || ""] || student.study_group || "General";

  const academicCard = (delayMs = 80) => (
    <ProfileCard title="Academic Information" icon="🎓" delayMs={delayMs}>
      <dl>
        <InfoRow label="Student ID Code" value={student.student_code} mono onCopy={handleCopy} />
        <InfoRow label="Batch" value={student.batch_name} />
        <InfoRow label="Group / Stream" value={groupDisplay} />
        <InfoRow label="Roll Number" value={student.roll} mono />
        <InfoRow label="Section" value={student.section} />
        <InfoRow label="Academic Session" value={student.academic_session} />
        <InfoRow label="Main Subject" value={student.main_subject} />
        <InfoRow label="Optional (4th) Subject" value={student.optional_subject} />
        <InfoRow label="SSC GPA" value={student.ssc_gpa} mono />
        <InfoRow label="SSC Roll Number" value={student.ssc_roll} mono />
        <InfoRow label="SSC Registration No." value={student.ssc_registration} mono />
        <InfoRow label="Previous Institution" value={student.previous_institution} />
        <InfoRow label="Admission Date" value={formatDateGB(student.admission_date)} />
      </dl>
    </ProfileCard>
  );

  const resultsCard = (delayMs = 140) => (
    <ProfileCard
      title="Examination Results"
      icon="🏆"
      delayMs={delayMs}
      action={
        <Link
          href="/student/results"
          prefetch={false}
          className="text-xs font-bold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1 group transition-colors"
        >
          <span>Full Marksheet</span>
          <span className="inline-block transition-transform duration-200 group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      }
    >
      <div className="py-3">
        {examSummaries.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-5 text-center">
            <p className="text-sm font-semibold text-slate-600">No published examination results yet.</p>
            <p className="text-xs text-slate-400 mt-1">
              Your marks and GPA will appear here as soon as results are published.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {examSummaries.map((exam, idx) => (
              <div
                key={exam.examName}
                style={{ animationDelay: `${delayMs + idx * 60}ms` }}
                className="profile-fade-up rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50/80 to-white p-3.5 sm:p-4 transition-all duration-200 hover:border-blue-200 hover:shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{exam.examName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {exam.subjectCount} {exam.subjectCount === 1 ? "Subject" : "Subjects"} Evaluated
                    </p>
                  </div>
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="text-xs font-mono font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg">
                      {exam.totalObtained} / {exam.totalPossible} ({exam.percentage}%)
                    </span>
                    {exam.avgGpa && (
                      <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg">
                        GPA {exam.avgGpa}
                      </span>
                    )}
                  </div>
                </div>
                {/* Smooth animated score bar */}
                <div className="mt-3 h-2 w-full rounded-full bg-slate-200/70 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#101f32] via-blue-600 to-indigo-500 transition-all duration-700 ease-out"
                    style={{ width: mounted ? `${Math.min(100, Math.max(4, exam.percentage))}%` : "0%" }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ProfileCard>
  );

  const personalCard = (delayMs = 200) => (
    <ProfileCard title="Personal Information" icon="👤" delayMs={delayMs}>
      <dl>
        <InfoRow label="Full Name" value={student.full_name} />
        <InfoRow label="Bangla Name" value={student.bangla_name} />
        <InfoRow label="Gender" value={student.gender ? student.gender.charAt(0).toUpperCase() + student.gender.slice(1) : undefined} />
        <InfoRow label="Date of Birth" value={formatDateGB(student.date_of_birth)} />
        <InfoRow label="Blood Group" value={student.blood_group} />
        <InfoRow label="Religion" value={student.religion} />
        <InfoRow
          label="Phone"
          value={student.phone}
          href={student.phone ? `tel:${student.phone}` : undefined}
        />
        <InfoRow
          label="Email"
          value={student.email}
          href={student.email ? `mailto:${student.email}` : undefined}
        />
        <InfoRow
          label="Notification WhatsApp"
          value={student.notification_whatsapp}
          href={student.notification_whatsapp ? `tel:${student.notification_whatsapp}` : undefined}
        />
        <InfoRow
          label="Notification Email"
          value={student.notification_email}
          href={student.notification_email ? `mailto:${student.notification_email}` : undefined}
        />
        <InfoRow label="Present Address" value={student.address} />
        <InfoRow label="Permanent Address" value={student.permanent_address} />
      </dl>
    </ProfileCard>
  );

  const familyCard = (delayMs = 260) => (
    <ProfileCard title="Family & Guardian" icon="🏠" delayMs={delayMs}>
      <dl>
        <InfoRow label="Father's Name" value={student.father_name} />
        <InfoRow
          label="Father's Phone"
          value={student.father_phone}
          href={student.father_phone ? `tel:${student.father_phone}` : undefined}
        />
        <InfoRow label="Mother's Name" value={student.mother_name} />
        <InfoRow
          label="Mother's Phone"
          value={student.mother_phone}
          href={student.mother_phone ? `tel:${student.mother_phone}` : undefined}
        />
        <InfoRow label="Guardian Name" value={student.guardian_name} />
        <InfoRow
          label="Guardian Phone"
          value={student.guardian_phone}
          href={student.guardian_phone ? `tel:${student.guardian_phone}` : undefined}
        />
        <InfoRow label="Guardian Relation" value={student.guardian_relation} />
      </dl>
    </ProfileCard>
  );

  return (
    <div className="space-y-5 sm:space-y-6 max-w-4xl w-full">
      {/* ── HERO IDENTITY CARD WITH AURORA MESH & DECRYPTED ID ── */}
      <AuroraBackground
        variant="aurora"
        className="profile-fade-up rounded-3xl border border-white/15 p-5 sm:p-7 text-white shadow-xl shadow-indigo-950/15"
      >

        <div className="relative z-10 flex flex-col sm:flex-row gap-5 sm:items-center">
          {/* Interactive Avatar */}
          <button
            type="button"
            onClick={() => student.photo_url && setPhotoModalOpen(true)}
            className={`group relative h-24 w-24 sm:h-28 sm:w-28 rounded-2xl overflow-hidden ring-4 ring-[#c5a46d]/60 shadow-lg shrink-0 transition-transform duration-300 ease-out hover:scale-105 active:scale-95 ${
              student.photo_url ? "cursor-pointer" : "cursor-default"
            }`}
            aria-label={student.photo_url ? "Preview profile photo" : "Student avatar"}
          >
            {student.photo_url ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={student.photo_url}
                  alt={student.full_name}
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <span className="absolute inset-x-0 bottom-0 bg-slate-950/65 text-[10px] font-bold py-0.5 text-center text-white opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  Zoom
                </span>
              </>
            ) : (
              <div className="h-full w-full bg-white/15 backdrop-blur-xs flex items-center justify-center">
                <span className="text-4xl font-black text-[#dfc89f]">
                  {student.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
          </button>

          {/* Identity Details */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                  student.status === "active"
                    ? "bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/40"
                    : "bg-rose-400/25 text-rose-100 ring-1 ring-rose-300/40"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    student.status === "active" ? "bg-emerald-300 animate-pulse" : "bg-rose-300"
                  }`}
                />
                {student.status || "ACTIVE"}
              </span>
              {student.academic_session && (
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-100 ring-1 ring-white/15">
                  Session {student.academic_session}
                </span>
              )}
            </div>

            <BlurText
              as="h1"
              text={student.full_name}
              className="mt-2 text-xl sm:text-2xl font-black tracking-tight text-white leading-tight"
            />
            {student.bangla_name && (
              <p className="text-sm text-sky-100/90 mt-0.5 truncate">{student.bangla_name}</p>
            )}

            {/* Quick Interactive Chips */}
            <div className="mt-3.5 flex flex-wrap gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => handleCopy(student.student_code, "Student ID")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 hover:bg-white/25 active:scale-95 px-3 py-1.5 backdrop-blur-xs ring-1 ring-white/15 transition-all cursor-pointer"
                title="Tap to copy Student ID"
              >
                <span>🪪</span>
                <DecryptedText text={student.student_code} className="font-mono" />
                <span className="text-[10px] text-[#dfc89f]">Copy</span>
              </button>

              {student.batch_name && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 px-3 py-1.5 backdrop-blur-xs ring-1 ring-white/10">
                  <span>📚</span>
                  <span>{student.batch_name}</span>
                </span>
              )}

              {student.roll !== undefined && student.roll !== null && (
                <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/12 px-3 py-1.5 backdrop-blur-xs ring-1 ring-white/10">
                  <span>#</span>
                  <span>Roll {student.roll}</span>
                </span>
              )}

              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#c5a46d]/25 text-[#f6e3be] px-3 py-1.5 ring-1 ring-[#c5a46d]/40">
                <span>🎯</span>
                <span>{groupDisplay}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Strip: Completeness Bar + Quick Shortcuts */}
        <div className="relative z-10 mt-5 pt-4 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-xs">
            <div className="flex items-center justify-between text-[11px] font-bold text-blue-100/90 mb-1.5">
              <span>{pick("Profile Completeness", "প্রোফাইল সম্পূর্ণতা")}</span>
              <span className="font-mono text-[#dfc89f]">{completeness}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#c5a46d] via-[#f0d9ad] to-emerald-300 transition-all duration-1000 ease-out"
                style={{ width: mounted ? `${completeness}%` : "0%" }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href="/student/id-card"
              prefetch={false}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-[#101f32] text-xs font-extrabold shadow-xs hover:bg-blue-50 active:scale-95 transition-all"
            >
              <span>🪪</span>
              <span>{pick("Digital ID Card", "ডিজিটাল আইডি কার্ড")}</span>
            </Link>
            <Link
              href="/student/attendance"
              prefetch={false}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold ring-1 ring-white/20 active:scale-95 transition-all"
            >
              <span>📊</span>
              <span>{pick("Attendance", "উপস্থিতি")}</span>
            </Link>
          </div>
        </div>
      </AuroraBackground>

      {/* ── SMOOTH HORIZONTAL PILL TABS ── */}
      <div
        className="profile-fade-up flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-white border border-slate-200/90 p-1.5 shadow-2xs"
        style={{ animationDelay: "70ms" }}
        role="tablist"
        aria-label="Profile sections"
      >
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-bold transition-all duration-200 active:scale-95 cursor-pointer ${
                isActive
                  ? "bg-[#101f32] text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <span className="text-sm leading-none">{tab.icon}</span>
              <span>{isBn ? tab.labelBn : tab.label}</span>
              {tab.id === "results" && examSummaries.length > 0 && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${
                    isActive ? "bg-white/20 text-white" : "bg-blue-50 text-blue-700"
                  }`}
                >
                  {examSummaries.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── SMOOTH ANIMATED TAB CONTENT ── */}
      <div key={activeTab} className="profile-panel-switch space-y-5">
        {activeTab === "overview" && (
          <>
            {/* Quick Stat Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                {
                  label: "Roll No.",
                  value: student.roll != null ? `#${student.roll}` : "—",
                  accent: "from-blue-50 to-indigo-50 border-blue-200/70 text-blue-900",
                },
                {
                  label: "Blood Group",
                  value: student.blood_group || "—",
                  accent: "from-rose-50 to-orange-50 border-rose-200/70 text-rose-900",
                },
                {
                  label: "Published Exams",
                  value: String(examSummaries.length),
                  accent: "from-emerald-50 to-teal-50 border-emerald-200/70 text-emerald-900",
                },
                {
                  label: "Study Group",
                  value: groupDisplay,
                  accent: "from-amber-50 to-yellow-50 border-amber-200/70 text-amber-900",
                },
              ].map((stat, i) => (
                <SpotlightCard
                  key={stat.label}
                  spotlightColor="rgba(59, 130, 246, 0.16)"
                  style={{ animationDelay: `${i * 55}ms` }}
                  className={`profile-fade-up profile-card-smooth rounded-2xl border bg-gradient-to-br ${stat.accent} p-3.5 sm:p-4`}
                >
                  <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-70">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-lg sm:text-xl font-black tracking-tight truncate">
                    {stat.value}
                  </p>
                </SpotlightCard>
              ))}
            </div>

            {academicCard(80)}
            {resultsCard(140)}
            {personalCard(200)}
            {familyCard(260)}
          </>
        )}

        {activeTab === "academic" && academicCard(30)}

        {activeTab === "results" && resultsCard(30)}

        {activeTab === "personal" && (
          <>
            {personalCard(30)}
            {familyCard(110)}
          </>
        )}

        {activeTab === "security" && (
          <ProfileCard
            title={pick("Account Security & Password", "অ্যাকাউন্ট নিরাপত্তা ও পাসওয়ার্ড")}
            icon="🔒"
            delayMs={30}
          >
            <PasswordSecurityForm />
          </ProfileCard>
        )}
      </div>

      {/* ── PHOTO LIGHTBOX MODAL ── */}
      {photoModalOpen && student.photo_url && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 backdrop-blur-sm p-4 profile-panel-switch"
          onClick={() => setPhotoModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Student profile photo preview"
        >
          <div
            className="relative max-w-sm w-full rounded-3xl overflow-hidden bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={student.photo_url}
              alt={student.full_name}
              className="w-full max-h-[70dvh] object-cover rounded-2xl"
            />
            <div className="flex items-center justify-between px-3 py-2.5">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900 truncate">{student.full_name}</p>
                <p className="text-xs font-mono text-slate-500">{student.student_code}</p>
              </div>
              <button
                type="button"
                onClick={() => setPhotoModalOpen(false)}
                className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 active:scale-95 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FLOATING COPY TOAST ── */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="profile-toast-pop fixed bottom-24 lg:bottom-8 left-1/2 z-50 rounded-full bg-[#101f32] text-white px-4 py-2.5 text-xs font-bold shadow-xl border border-white/15 flex items-center gap-2 whitespace-nowrap"
        >
          <span className="text-emerald-400">✓</span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
