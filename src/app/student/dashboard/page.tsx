import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getStudentAttendanceSummary } from "@/features/attendance/queries";
import { formatDhakaDate, getDhakaDate, formatDhakaDayOfWeek } from "@/lib/utils/datetime";
import { privateAdmin } from "@/lib/supabase/private-server";

export const metadata = {
  title: "Student Dashboard | Student Portal",
};

function StatCard({
  label,
  value,
  unit,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  unit?: string;
  color: string;
  icon: string;
}) {
  return (
    <div className={`rounded-2xl border p-3.5 sm:p-5 transition-all ${color}`}>
      <div className="flex items-center justify-between gap-1 mb-2 sm:mb-3">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider opacity-80 truncate">
          {label}
        </span>
        <span className="text-lg sm:text-2xl shrink-0 leading-none">{icon}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-2xl sm:text-3xl font-black tracking-tight">{value}</span>
        {unit && <span className="text-xs sm:text-sm font-bold opacity-75">{unit}</span>}
      </div>
    </div>
  );
}

function QuickLink({
  href,
  label,
  icon,
  description,
  accent,
}: {
  href: string;
  label: string;
  icon: string;
  description: string;
  accent: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:p-4 hover:border-blue-300 hover:shadow-md active:scale-[0.98] transition-all"
    >
      <span
        className={`flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl text-xl ${accent}`}
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors leading-snug">
          {label}
        </p>
        <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
          {description}
        </p>
      </div>
    </Link>
  );
}

export default async function StudentDashboardPage() {
  const student = await getAuthenticatedStudent();
  if (!student) redirect("/student/login");

  const today = formatDhakaDate(getDhakaDate());
  const todayDay = formatDhakaDayOfWeek(getDhakaDate());

  const supabase = privateAdmin();

  const [attendance, routineData] = await Promise.all([
    getStudentAttendanceSummary(student.id),
    (async () => {
      if (!supabase) return [];
      try {
        let query = supabase
          .from("class_routines")
          .select("*")
          .eq("is_published", true)
          .eq("day_of_week", todayDay);

        if (student.batch_id) {
          query = query.or(`batch_id.is.null,batch_id.eq.${student.batch_id}`);
        } else {
          query = query.is("batch_id", null);
        }

        const { data } = await query.order("start_time");
        if (data && data.length > 0) {
          return data.filter(
            (r: any) => !r.study_group || r.study_group === student.study_group
          );
        }
      } catch {
        // ignore
      }
      return [];
    })(),
  ]);

  let todayClasses: any[] = routineData;

  if (todayClasses.length === 0 && !["Friday", "Saturday"].includes(todayDay)) {
    const groupKey = student.study_group || "science";
    const defaultPeriods = [
      { start_time: "09:00", end_time: "09:45" },
      { start_time: "09:45", end_time: "10:30" },
      { start_time: "10:30", end_time: "11:15" },
      { start_time: "11:15", end_time: "12:00" },
      { start_time: "12:00", end_time: "12:45" },
      { start_time: "12:45", end_time: "13:30" },
      { start_time: "13:30", end_time: "14:10" },
    ];
    const defaultSubjects: Record<string, Record<string, string[]>> = {
      science: {
        Sunday: ["Physics 1st Paper", "Chemistry 1st Paper", "Higher Math 1st Paper", "Biology 1st Paper", "Bangla 1st Paper", "English 1st Paper", "ICT"],
        Monday: ["Chemistry 1st Paper", "Physics 1st Paper", "Biology 1st Paper", "Higher Math 1st Paper", "English 1st Paper", "Bangla 1st Paper", "Physics Practical"],
        Tuesday: ["Higher Math 1st Paper", "Biology 1st Paper", "Physics 1st Paper", "Chemistry 1st Paper", "ICT", "English 2nd Paper", "Chemistry Practical"],
        Wednesday: ["Biology 1st Paper", "Higher Math 1st Paper", "Chemistry 1st Paper", "Physics 1st Paper", "Bangla 2nd Paper", "English 2nd Paper", "Biology Practical"],
        Thursday: ["Physics 2nd Paper", "Chemistry 2nd Paper", "Biology 2nd Paper", "Higher Math 2nd Paper", "ICT Lab", "General Science Review", "Physical Training (PT)"],
      },
      business_studies: {
        Sunday: ["Accounting 1st Paper", "Business Organization", "Finance & Banking", "Economics 1st Paper", "Bangla 1st Paper", "English 1st Paper", "ICT"],
        Monday: ["Business Organization", "Accounting 1st Paper", "Economics 1st Paper", "Finance & Banking", "English 1st Paper", "Bangla 1st Paper", "Business Math"],
        Tuesday: ["Finance & Banking", "Economics 1st Paper", "Accounting 1st Paper", "Business Organization", "ICT", "English 2nd Paper", "Accounting Workshop"],
        Wednesday: ["Economics 1st Paper", "Finance & Banking", "Business Organization", "Accounting 1st Paper", "Bangla 2nd Paper", "English 2nd Paper", "Case Studies"],
        Thursday: ["Accounting 2nd Paper", "Business Org 2nd", "Finance 2nd Paper", "Economics 2nd Paper", "ICT Lab", "Career Guidance", "Physical Training (PT)"],
      },
      humanities: {
        Sunday: ["History 1st Paper", "Civics & Governance", "Economics 1st Paper", "Social Work 1st Paper", "Bangla 1st Paper", "English 1st Paper", "ICT"],
        Monday: ["Civics & Governance", "History 1st Paper", "Social Work 1st Paper", "Economics 1st Paper", "English 1st Paper", "Bangla 1st Paper", "General Studies"],
        Tuesday: ["Economics 1st Paper", "Social Work 1st Paper", "History 1st Paper", "Civics & Governance", "ICT", "English 2nd Paper", "Debate & Logic"],
        Wednesday: ["Social Work 1st Paper", "Economics 1st Paper", "Civics & Governance", "History 1st Paper", "Bangla 2nd Paper", "English 2nd Paper", "Literature & Culture"],
        Thursday: ["History 2nd Paper", "Civics 2nd Paper", "Economics 2nd Paper", "Social Work 2nd Paper", "ICT Practical", "Reading / Library", "Physical Training (PT)"],
      },
    };
    const daySubjects = (defaultSubjects[groupKey] || defaultSubjects.science)[todayDay] || [];
    todayClasses = daySubjects.map((sub, idx) => ({
      subject: sub,
      start_time: defaultPeriods[idx]?.start_time || "09:00",
      end_time: defaultPeriods[idx]?.end_time || "10:00",
      teacher_name: "Assigned Faculty",
      is_physical_training:
        sub.toLowerCase().includes("physical training") || sub.toLowerCase().includes("(pt)"),
    }));
  }

  const studyGroupLabel: Record<string, string> = {
    science: "Science",
    business_studies: "Business Studies",
    humanities: "Humanities",
  };

  const firstName = student.full_name.split(" ")[0];
  const attendancePct = attendance ? Math.min(100, Math.max(0, attendance.percentage)) : 0;

  return (
    <div className="space-y-5 sm:space-y-7 w-full max-w-full">
      {/* Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-700">
            {todayDay} • {today}
          </p>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight text-slate-900 mt-0.5">
            Welcome back, {firstName}!
          </h2>
        </div>
        <div className="hidden sm:flex items-center gap-2">
          <Link
            href="/student/id-card"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs transition"
          >
            🪪 Digital ID Card
          </Link>
          <Link
            href="/student/profile"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#101f32] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#19304d] shadow-2xs transition"
          >
            👤 My Profile
          </Link>
        </div>
      </div>

      {/* Hero Student Identity Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101f32] via-[#193252] to-[#1d4ed8] p-4 sm:p-6 text-white shadow-lg shadow-blue-950/10">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#c5a46d]/15 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
          {/* Avatar + Name row on mobile */}
          <div className="flex items-center gap-3.5 sm:block shrink-0">
            {student.photo_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={student.photo_url}
                alt={student.full_name}
                className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-2 ring-[#c5a46d]/80 shadow-md bg-white/10 shrink-0"
              />
            ) : (
              <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-white/15 ring-2 ring-[#c5a46d]/80 flex items-center justify-center shadow-md shrink-0">
                <span className="text-2xl sm:text-3xl font-black text-[#dfc89f]">
                  {student.full_name.charAt(0).toUpperCase()}
                </span>
              </div>
            )}
            <div className="sm:hidden min-w-0 flex-1">
              <h3 className="text-base font-black text-white leading-tight truncate">
                {student.full_name}
              </h3>
              {student.bangla_name && (
                <p className="text-blue-200 text-xs truncate mt-0.5">{student.bangla_name}</p>
              )}
              <span className="inline-block mt-1.5 rounded-full bg-[#c5a46d]/25 border border-[#c5a46d]/40 px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#dfc89f]">
                {student.student_code}
              </span>
            </div>
          </div>

          {/* Info & Badges */}
          <div className="flex-1 min-w-0">
            <div className="hidden sm:block">
              <h3 className="text-xl font-black text-white truncate">{student.full_name}</h3>
              {student.bangla_name && (
                <p className="text-blue-200 text-sm">{student.bangla_name}</p>
              )}
            </div>

            <div className="sm:mt-3 flex flex-wrap gap-2 text-[11px] sm:text-xs font-bold">
              <span className="hidden sm:inline-flex items-center bg-white/15 rounded-full px-3 py-1 font-mono">
                🪪 {student.student_code}
              </span>
              <span className="inline-flex items-center bg-white/15 rounded-full px-2.5 sm:px-3 py-1">
                📚 {student.batch_name}
              </span>
              {student.study_group && (
                <span className="inline-flex items-center bg-white/15 rounded-full px-2.5 sm:px-3 py-1">
                  🔬 {studyGroupLabel[student.study_group] || student.study_group}
                </span>
              )}
              {student.roll && (
                <span className="inline-flex items-center bg-white/15 rounded-full px-2.5 sm:px-3 py-1">
                  Roll #{student.roll}
                </span>
              )}
              {student.section && (
                <span className="inline-flex items-center bg-white/15 rounded-full px-2.5 sm:px-3 py-1">
                  Sec {student.section}
                </span>
              )}
            </div>

            {/* Mobile Action Row */}
            <div className="mt-3.5 grid grid-cols-2 gap-2 sm:hidden">
              <Link
                href="/student/id-card"
                className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold text-white active:scale-95 transition"
              >
                🪪 View ID Card
              </Link>
              <Link
                href="/student/profile"
                className="flex items-center justify-center gap-1.5 h-10 rounded-xl bg-[#c5a46d] text-[#101f32] text-xs font-extrabold active:scale-95 transition"
              >
                👤 My Profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Attendance Summary + Visual Progress Bar */}
      {attendance && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
              Attendance Overview
            </h3>
            <Link
              href="/student/attendance"
              className="text-xs font-bold text-blue-700 hover:text-blue-900"
            >
              Full History →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
            <StatCard
              label="Present"
              value={attendance.present_days}
              unit="Days"
              color="border-emerald-200/80 bg-emerald-50/90 text-emerald-900"
              icon="✅"
            />
            <StatCard
              label="Late"
              value={attendance.late_days}
              unit="Days"
              color="border-amber-200/80 bg-amber-50/90 text-amber-900"
              icon="⏰"
            />
            <StatCard
              label="Absent"
              value={attendance.absent_days}
              unit="Days"
              color="border-rose-200/80 bg-rose-50/90 text-rose-900"
              icon="❌"
            />
            <StatCard
              label="Rate"
              value={attendance.percentage}
              unit="%"
              color={
                attendance.percentage >= 75
                  ? "border-blue-200/80 bg-blue-50/90 text-blue-900"
                  : "border-red-200 bg-red-50 text-red-900"
              }
              icon={attendance.percentage >= 75 ? "📊" : "⚠️"}
            />
          </div>

          {/* Progress bar card */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5 sm:p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-slate-700">
                Exam Eligibility Progress (Min. 75% required)
              </span>
              <span
                className={
                  attendance.percentage >= 75 ? "text-emerald-700" : "text-rose-700"
                }
              >
                {attendance.percentage >= 75 ? "✓ Eligible" : "⚠ Below 75%"}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  attendance.percentage >= 75 ? "bg-emerald-500" : "bg-rose-500"
                }`}
                style={{ width: `${attendancePct}%` }}
              />
            </div>
          </div>
        </section>
      )}

      {/* Today's Classes — Swipeable Strip on Phones, Responsive Grid on Tablet/PC */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
            <span>📅</span> Today&apos;s Classes —{" "}
            <span className="text-blue-700">{todayDay}</span>
          </h3>
          <Link
            href="/student/class-routine"
            className="text-xs font-bold text-blue-700 hover:text-blue-900 shrink-0"
          >
            Full Routine →
          </Link>
        </div>

        {todayClasses.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-xs sm:text-sm text-slate-500 shadow-2xs">
            {["Friday", "Saturday"].includes(todayDay) ? (
              <p className="font-semibold text-slate-700">
                🎉 Today is a weekend off-day. No classes scheduled.
              </p>
            ) : (
              <p>No classes scheduled for today.</p>
            )}
          </div>
        ) : (
          <>
            <p className="text-[11px] text-slate-400 sm:hidden -mt-1.5">
              Swipe left/right to browse all {todayClasses.length} periods →
            </p>
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 -mx-3.5 px-3.5 no-scrollbar sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-2 lg:grid-cols-3">
              {todayClasses.map((c: any, i: number) => (
                <div
                  key={c.id || i}
                  className="snap-start shrink-0 w-[78vw] max-w-[280px] sm:w-auto sm:max-w-none rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs hover:border-blue-300 transition-all"
                  style={c.color ? { borderTopColor: c.color, borderTopWidth: 3 } : {}}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5 font-mono font-bold">
                    <span>
                      {c.start_time?.slice(0, 5)} – {c.end_time?.slice(0, 5)}
                    </span>
                    <span className="rounded-md bg-blue-50 border border-blue-200/80 px-2 py-0.5 text-[10px] font-black text-blue-700">
                      P{i + 1}
                    </span>
                  </div>
                  <h4 className="text-sm font-extrabold text-slate-900 truncate">
                    {c.subject}
                  </h4>
                  <div className="flex items-center justify-between mt-2 text-xs">
                    <span className="text-slate-500 truncate">
                      {c.teacher_name || "Assigned Faculty"}
                    </span>
                    {c.is_physical_training && (
                      <span className="rounded-full bg-orange-100 text-orange-800 border border-orange-200 px-2 py-0.5 text-[10px] font-bold shrink-0">
                        🏃 PT
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      {/* Quick Access App Grid */}
      <section className="space-y-3">
        <h3 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-slate-500">
          Quick Access
        </h3>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 sm:grid-cols-3">
          <QuickLink
            href="/student/attendance"
            label="Attendance"
            icon="🪪"
            accent="bg-emerald-50 text-emerald-700"
            description="Gate check-in & departure logs"
          />
          <QuickLink
            href="/student/class-routine"
            label="Class Routine"
            icon="📅"
            accent="bg-blue-50 text-blue-700"
            description="Weekly schedule & PDF download"
          />
          <QuickLink
            href="/student/exam-schedule"
            label="Exam Schedule"
            icon="📝"
            accent="bg-indigo-50 text-indigo-700"
            description="Upcoming exam dates & rooms"
          />
          <QuickLink
            href="/student/results"
            label="Exam Results"
            icon="🏆"
            accent="bg-amber-50 text-amber-700"
            description="Subject marks, grades & GPA"
          />
          <QuickLink
            href="/student/notices"
            label="Notices"
            icon="📢"
            accent="bg-rose-50 text-rose-700"
            description="Official college announcements"
          />
          <QuickLink
            href="/student/id-card"
            label="Digital ID Card"
            icon="🎓"
            accent="bg-purple-50 text-purple-700"
            description="Campus smart identity pass"
          />
        </div>
      </section>

      {/* Smart Card Status Footer Banner */}
      {student.rfid_card_id && (
        <div className="rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-4 text-xs text-indigo-950 flex items-start gap-3">
          <span className="text-xl shrink-0">🪪</span>
          <div className="min-w-0 leading-relaxed">
            <span className="font-extrabold">Smart RFID Card Active:</span> Card ID{" "}
            <code className="font-mono font-bold bg-white/80 px-1.5 py-0.5 rounded border border-indigo-200 break-all">
              {student.rfid_card_id}
            </code>{" "}
            is linked to your account. Tap at Gate 01 to record attendance automatically.
          </div>
        </div>
      )}
    </div>
  );
}
