import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { privateAdmin } from "@/lib/supabase/private-server";
import { getServerLocale } from "@/lib/i18n/server";
import { pick } from "@/lib/i18n/translations";

export const metadata = {
  title: "Exam Schedule | Student Portal",
};

export default async function ExamSchedulePage() {
  const [student, locale] = await Promise.all([
    getAuthenticatedStudent(),
    getServerLocale(),
  ]);
  if (!student) redirect("/student/login");

  let exams: any[] = [];
  const supabase = privateAdmin();
  if (supabase) {
    try {
      let query = supabase
        .from("exam_routines")
        .select("*")
        .eq("is_published", true);

      if (student.batch_id) {
        query = query.or(`batch_id.is.null,batch_id.eq.${student.batch_id}`);
      } else {
        query = query.is("batch_id", null);
      }

      const { data } = await query
        .order("exam_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (data && data.length > 0) {
        exams = data.filter(
          (r: any) => !r.study_group || r.study_group === student.study_group
        );
      }
    } catch {
      // Table may not exist yet
    }
  }

  const byExam = new Map<string, any[]>();
  for (const r of exams) {
    const key = r.exam_name || "General Examination";
    if (!byExam.has(key)) byExam.set(key, []);
    byExam.get(key)!.push(r);
  }

  const formatDate = (raw?: string) =>
    raw
      ? new Date(raw).toLocaleDateString("en-GB", {
          weekday: "short",
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "—";

  const getCountdown = (raw?: string) => {
    if (!raw) return null;
    const target = new Date(raw);
    if (Number.isNaN(target.getTime())) return null;
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
    const diff = Math.round((targetStart - todayStart) / (1000 * 60 * 60 * 24));
    if (diff === 0)
      return { text: pick(locale, "Today", "আজ"), style: "bg-rose-100 text-rose-800 border-rose-200" };
    if (diff === 1)
      return {
        text: pick(locale, "Tomorrow", "আগামীকাল"),
        style: "bg-amber-100 text-amber-800 border-amber-200",
      };
    if (diff > 1)
      return {
        text: pick(locale, `In ${diff}d`, `${diff} দিন বাকি`),
        style: "bg-indigo-50 text-indigo-800 border-indigo-200",
      };
    return { text: pick(locale, "Past", "সম্পন্ন"), style: "bg-slate-100 text-slate-600 border-slate-200" };
  };

  return (
    <div className="space-y-5 sm:space-y-6 w-full max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
            {pick(locale, "Exam Schedule", "পরীক্ষার সময়সূচী")}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {pick(locale, "Upcoming examinations for", "আসন্ন পরীক্ষাসমূহ:")}{" "}
            <strong>{student.batch_name}</strong>
          </p>
        </div>
        <Link
          href="/student/dashboard"
          className="inline-flex items-center justify-center h-10 sm:h-9 rounded-xl border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-2xs self-start active:scale-95 transition"
        >
          {pick(locale, "← Back to Dashboard", "← ড্যাশবোর্ডে ফিরে যান")}
        </Link>
      </div>

      {exams.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 text-center shadow-2xs">
          <p className="text-5xl mb-3">📝</p>
          <p className="text-base sm:text-lg font-extrabold text-slate-900">
            {pick(locale, "No Exam Schedule Published", "কোনো পরীক্ষার সময়সূচী প্রকাশিত হয়নি")}
          </p>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            {pick(
              locale,
              "Exam schedules will appear here automatically once published by the examination office.",
              "পরীক্ষা নিয়ন্ত্রক শাখা সময়সূচী প্রকাশ করলে তা স্বয়ংক্রিয়ভাবে এখানে দেখা যাবে।"
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Array.from(byExam.entries()).map(([examName, records], groupIdx) => (
            <div
              key={examName}
              style={{ animationDelay: `${groupIdx * 80}ms` }}
              className="sp-enter sp-card-interactive rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs"
            >
              <div className="profile-hero-sheen bg-gradient-to-r from-[#101f32] via-[#1b365d] to-indigo-800 px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white truncate">{examName}</h3>
                <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold text-blue-100">
                  {pick(
                    locale,
                    `${records.length} Paper${records.length === 1 ? "" : "s"}`,
                    `${records.length}টি পরীক্ষা`
                  )}
                </span>
              </div>

              {/* Native Mobile Cards (< sm) */}
              <div className="block sm:hidden divide-y divide-slate-100">
                {records.map((r: any, i: number) => {
                  const badge = getCountdown(r.exam_date);
                  return (
                    <div key={r.id || i} className="p-4 space-y-2 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                          {r.subject}
                        </h4>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {badge && (
                            <span className={`rounded-lg border px-2 py-0.5 text-[10px] font-extrabold ${badge.style}`}>
                              {badge.text}
                            </span>
                          )}
                          <span className="rounded-lg bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                            {formatDate(r.exam_date)}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium">
                        <span className="font-mono">
                          ⏰ {r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}
                        </span>
                        {r.room && (
                          <span>
                            🏫 {pick(locale, "Room", "কক্ষ")} {r.room}
                          </span>
                        )}
                      </div>
                      {r.instructions && (
                        <p className="text-xs text-slate-500 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100">
                          ℹ️ {r.instructions}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop / Tablet Table (>= sm) */}
              <div className="hidden sm:block overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase tracking-wider font-bold">
                    <tr>
                      <th className="px-4 py-3">{pick(locale, "Date", "তারিখ")}</th>
                      <th className="px-4 py-3">{pick(locale, "Subject", "বিষয়")}</th>
                      <th className="px-4 py-3">{pick(locale, "Time", "সময়")}</th>
                      <th className="px-4 py-3">{pick(locale, "Room", "কক্ষ")}</th>
                      <th className="px-4 py-3">{pick(locale, "Instructions", "নির্দেশনা")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {records.map((r: any, i: number) => (
                      <tr key={r.id || i} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900 whitespace-nowrap">
                          {formatDate(r.exam_date)}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">{r.subject}</td>
                        <td className="px-4 py-3 font-mono text-slate-700 whitespace-nowrap">
                          {r.start_time?.slice(0, 5)} – {r.end_time?.slice(0, 5)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{r.room || "—"}</td>
                        <td className="px-4 py-3 text-slate-500 max-w-xs">
                          {r.instructions || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
