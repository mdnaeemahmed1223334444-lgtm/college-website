import Link from "next/link";
import { requireRole } from "@/lib/auth/current-user";
import { getTeacherProfiles } from "@/features/staff/queries";
import { privateAdmin } from "@/lib/supabase/private-server";
import { getServerLocale } from "@/lib/i18n/server";
import { pick, localizeStudyGroup } from "@/lib/i18n/translations";

export const metadata = {
  title: "Assigned Classes & Subjects | Teacher Portal",
};

export default async function TeacherClassesPage() {
  const [user, teachers, locale] = await Promise.all([
    requireRole(["teacher"]),
    getTeacherProfiles(),
    getServerLocale(),
  ]);

  const matchedTeacher = teachers.find(
    (t) =>
      t.id === user.id ||
      (user.email && t.email.toLowerCase() === user.email.toLowerCase()) ||
      t.full_name.toLowerCase() === (user.fullName || "").toLowerCase()
  );

  // Fetch scheduled routine periods assigned to this teacher
  const supabase = privateAdmin();
  let scheduledSlots: Array<{
    day_of_week: string;
    start_time: string;
    end_time: string;
    subject: string;
    study_group?: string | null;
  }> = [];

  if (supabase && (matchedTeacher?.full_name || user.fullName)) {
    const teacherName = matchedTeacher?.full_name || user.fullName;
    try {
      const { data } = await supabase
        .from("class_routines")
        .select("day_of_week, start_time, end_time, subject, study_group")
        .ilike("teacher_name", teacherName)
        .order("day_of_week")
        .order("start_time");
      if (data) scheduledSlots = data;
    } catch {
      // ignore
    }
  }

  const assignedClasses = matchedTeacher?.assigned_classes || [];
  const assignedSubjects = matchedTeacher?.assigned_subjects || [];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            {pick(locale, "My Assigned Classes & Subjects", "আমার নির্ধারিত ক্লাস ও বিষয়সমূহ")}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {pick(
              locale,
              "Sections, subjects, and class routine periods allocated to you by the administration.",
              "প্রশাসন কর্তৃক আপনার জন্য নির্ধারিত সেকশন, বিষয় এবং ক্লাস রুটিনের বিবরণ।"
            )}
          </p>
        </div>
        <Link
          href="/teacher/routines"
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 shadow-xs self-start"
        >
          {pick(locale, "View Full Class Routine →", "সম্পূর্ণ ক্লাস রুটিন দেখুন →")}
        </Link>
      </div>

      {/* Mentor / Class Teacher Badge */}
      {matchedTeacher?.is_class_teacher && matchedTeacher.class_teacher_section && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 flex items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              {pick(locale, "Class Teacher (Mentor)", "শ্রেণি শিক্ষক (গাইড)")}
            </span>
            <p className="text-base font-bold text-emerald-950 mt-0.5">
              {matchedTeacher.class_teacher_section}
            </p>
          </div>
          <span className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white">
            {pick(locale, "Appointed", "নিয়োগপ্রাপ্ত")}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Assigned Sections / Classes */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">
            {pick(locale, "Assigned Classes & Sections", "নির্ধারিত শ্রেণি ও সেকশন")}
          </h2>
          {assignedClasses.length === 0 ? (
            <p className="text-xs text-gray-500">
              {pick(
                locale,
                "No specific classes or sections assigned yet.",
                "এখনো কোনো নির্দিষ্ট শ্রেণি বা সেকশন নির্ধারণ করা হয়নি।"
              )}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {assignedClasses.map((cls, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-900"
                >
                  {cls}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Assigned Subjects */}
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3">
          <h2 className="text-sm font-bold text-gray-900">
            {pick(locale, "Assigned Subjects", "নির্ধারিত বিষয়সমূহ")}
          </h2>
          {assignedSubjects.length === 0 ? (
            <p className="text-xs text-gray-500">
              {pick(
                locale,
                "No subjects assigned yet.",
                "এখনো কোনো বিষয় নির্ধারণ করা হয়নি।"
              )}
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {assignedSubjects.map((sub, i) => (
                <span
                  key={i}
                  className="rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-bold text-teal-900"
                >
                  {sub}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Routine Periods Table */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">
            {pick(locale, "Your Scheduled Routine Periods", "রুটিন অনুযায়ী আপনার নির্ধারিত ক্লাস")}
          </h2>
          <span className="text-xs font-semibold text-gray-500">
            {scheduledSlots.length} {pick(locale, "periods/week", "পিরিয়ড/সপ্তাহ")}
          </span>
        </div>

        {scheduledSlots.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center border border-dashed border-gray-200 rounded-xl">
            {pick(
              locale,
              "No individual routine slots published under your name yet. Check the Master Class Routine above.",
              "রুটিনে আপনার নামে এখনো আলাদা পিরিয়ড প্রকাশিত হয়নি। উপরের সম্পূর্ণ ক্লাস রুটিন দেখুন।"
            )}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-600 uppercase border-b">
                <tr>
                  <th className="px-3 py-2">{pick(locale, "Day", "বার")}</th>
                  <th className="px-3 py-2">{pick(locale, "Time", "সময়")}</th>
                  <th className="px-3 py-2">{pick(locale, "Subject", "বিষয়")}</th>
                  <th className="px-3 py-2">{pick(locale, "Group", "বিভাগ")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {scheduledSlots.map((slot, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-bold text-gray-900">{slot.day_of_week}</td>
                    <td className="px-3 py-2 font-mono text-gray-600">
                      {slot.start_time?.slice(0, 5)} – {slot.end_time?.slice(0, 5)}
                    </td>
                    <td className="px-3 py-2 font-semibold text-emerald-800">{slot.subject}</td>
                    <td className="px-3 py-2 text-gray-600">
                      {slot.study_group ? localizeStudyGroup(locale, slot.study_group) : "All"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
