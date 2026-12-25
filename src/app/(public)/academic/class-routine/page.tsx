import Link from "next/link";
import { privateAdmin } from "@/lib/supabase/private-server";
import { getDhakaDate, formatDhakaDayOfWeek } from "@/lib/utils/datetime";
import TeacherRoutineViewer from "@/components/teacher/TeacherRoutineViewer";
import { getServerLocale } from "@/lib/i18n/server";
import { pick } from "@/lib/i18n/translations";
import { getTeacherProfiles } from "@/features/staff/queries";

export const metadata = {
  title: "Class Routine | Hedayet Rashida Memorial Degree College (HRMDC)",
  description: "Official 7-period academic class routine for Science, Business Studies, and Humanities groups.",
};

export default async function PublicClassRoutinePage() {
  const [locale, teachers, supabase] = await Promise.all([
    getServerLocale(),
    getTeacherProfiles(),
    Promise.resolve(privateAdmin()),
  ]);
  const todayName = formatDhakaDayOfWeek(getDhakaDate());

  let dbRoutines: any[] = [];
  let batches: any[] = [];

  if (supabase) {
    try {
      const [rRes, bRes] = await Promise.all([
        supabase
          .from("class_routines")
          .select("*")
          .eq("is_published", true)
          .order("day_of_week")
          .order("start_time"),
        supabase.from("batches").select("id, name"),
      ]);
      dbRoutines = rRes.data || [];
      batches = bRes.data || [];
    } catch {
      // ignore
    }
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 py-10 px-4">
      <nav className="no-print flex items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-blue-600">
          {pick(locale, "Home", "হোম")}
        </Link>
        <span>/</span>
        <Link href="/academic" className="hover:text-blue-600">
          {pick(locale, "Academic", "একাডেমিক")}
        </Link>
        <span>/</span>
        <span className="font-semibold text-gray-800">
          {pick(locale, "Class Routine", "ক্লাস রুটিন")}
        </span>
      </nav>

      <div className="no-print text-center sm:text-left">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900">
          {pick(locale, "Academic Class Routine", "একাডেমিক ক্লাস রুটিন")}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {pick(
            locale,
            "Official 7-period daily timetable with Recess / Tiffin break (11:15 AM – 11:45 AM).",
            "টিফিন বিরতি (11:15 AM – 11:45 AM) সহ অনুমোদিত ৭-পিরিয়ডের দৈনিক ক্লাস সময়সূচী।"
          )}
        </p>
      </div>

      <TeacherRoutineViewer
        todayName={todayName}
        dbRoutines={dbRoutines}
        batches={batches}
        teachers={teachers}
        mode="public"
      />
    </div>
  );
}
