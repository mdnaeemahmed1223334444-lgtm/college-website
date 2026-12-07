import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getStudentAttendanceSummary } from "@/features/attendance/queries";
import { getNotices } from "@/features/content/queries";
import { formatDhakaDate, getDhakaDate, formatDhakaDayOfWeek } from "@/lib/utils/datetime";
import { privateAdmin } from "@/lib/supabase/private-server";
import StudentDashboardClient from "@/components/student/StudentDashboardClient";
import type {
  DashboardClassItem,
  DashboardExamItem,
  DashboardResultSummary,
} from "@/components/student/StudentDashboardClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Dashboard | Student Portal",
};

export default async function StudentDashboardPage() {
  const student = await getAuthenticatedStudent();
  if (!student) redirect("/student/login");

  const today = formatDhakaDate(getDhakaDate());
  const todayDay = formatDhakaDayOfWeek(getDhakaDate());
  const todayIso = new Date().toISOString().slice(0, 10);

  const supabase = privateAdmin();

  const [attendance, routineData, noticesData, upcomingExamsData, latestResultsData] =
    await Promise.all([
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
      getNotices({ status: "published", limit: 3 }).catch(() => []),
      (async () => {
        if (!supabase) return [];
        try {
          let query = supabase
            .from("exam_routines")
            .select("*")
            .eq("is_published", true)
            .gte("exam_date", todayIso);

          if (student.batch_id) {
            query = query.or(`batch_id.is.null,batch_id.eq.${student.batch_id}`);
          } else {
            query = query.is("batch_id", null);
          }

          const { data } = await query
            .order("exam_date", { ascending: true })
            .order("start_time", { ascending: true })
            .limit(8);

          if (data && data.length > 0) {
            return data
              .filter((r: any) => !r.study_group || r.study_group === student.study_group)
              .slice(0, 3);
          }
        } catch {
          // ignore
        }
        return [];
      })(),
      (async () => {
        if (!supabase) return [];
        try {
          const { data } = await supabase
            .from("exam_results")
            .select("exam_name, obtained_marks, total_marks, gpa, created_at")
            .eq("student_id", student.id)
            .eq("is_published", true)
            .order("created_at", { ascending: false })
            .limit(20);
          return data || [];
        } catch {
          return [];
        }
      })(),
    ]);

  let todayClassesRaw: any[] = routineData;

  if (todayClassesRaw.length === 0 && !["Friday", "Saturday"].includes(todayDay)) {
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
    todayClassesRaw = daySubjects.map((sub, idx) => ({
      id: `def-${idx}`,
      subject: sub,
      start_time: defaultPeriods[idx]?.start_time || "09:00",
      end_time: defaultPeriods[idx]?.end_time || "10:00",
      teacher_name: "Assigned Faculty",
      is_physical_training:
        sub.toLowerCase().includes("physical training") || sub.toLowerCase().includes("(pt)"),
    }));
  }

  const todayClasses: DashboardClassItem[] = todayClassesRaw.map((c: any, idx: number) => ({
    id: String(c.id || idx),
    subject: c.subject || "Scheduled Class",
    startTime: c.start_time?.slice(0, 5) || "09:00",
    endTime: c.end_time?.slice(0, 5) || "09:45",
    teacherName: c.teacher_name || "Assigned Faculty",
    isPT: Boolean(c.is_physical_training),
    color: c.color,
  }));

  const upcomingExams: DashboardExamItem[] = (upcomingExamsData || []).map((ex: any, idx: number) => ({
    id: String(ex.id || idx),
    examName: ex.exam_name || "Examination",
    subject: ex.subject || "Subject",
    examDate: ex.exam_date || "",
    startTime: ex.start_time?.slice(0, 5) || "10:00",
    room: ex.room,
  }));

  let latestResult: DashboardResultSummary | null = null;
  if (latestResultsData && latestResultsData.length > 0) {
    const latestExamName = latestResultsData[0].exam_name || "Latest Examination";
    const items = latestResultsData.filter(
      (r: any) => (r.exam_name || "Latest Examination") === latestExamName
    );
    const totalObtained = items.reduce((a: number, c: any) => a + (Number(c.obtained_marks) || 0), 0);
    const totalPossible = items.reduce((a: number, c: any) => a + (Number(c.total_marks) || 100), 0);
    const validGpa = items.filter((i: any) => i.gpa != null);
    const avgGpa =
      validGpa.length > 0
        ? Number(
            (
              validGpa.reduce((a: number, c: any) => a + Number(c.gpa), 0) / validGpa.length
            ).toFixed(2)
          )
        : null;
    latestResult = {
      latestExamName,
      percentage: totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0,
      avgGpa,
      subjectCount: items.length,
    };
  }

  return (
    <StudentDashboardClient
      student={{
        fullName: student.full_name,
        banglaName: student.bangla_name,
        studentCode: student.student_code,
        batchName: student.batch_name,
        studyGroup: student.study_group,
        roll: student.roll,
        section: student.section,
        photoUrl: student.photo_url,
        rfidCardId: student.rfid_card_id,
      }}
      todayLabel={today}
      todayDay={todayDay}
      attendance={
        attendance
          ? {
              presentDays: attendance.present_days,
              lateDays: attendance.late_days,
              absentDays: attendance.absent_days,
              totalDays: attendance.total_class_days,
              percentage: attendance.percentage,
              recentLogs: attendance.records.slice(0, 5).map((r) => ({
                id: r.id,
                date: r.formatted_date || r.date,
                day: r.day_of_week || "",
                inTime: r.formatted_time || r.in_time || "—",
                outTime: r.formatted_out_time || r.out_time || "—",
                status: r.status,
              })),
            }
          : null
      }
      todayClasses={todayClasses}
      recentNotices={(noticesData || []).map((n: any) => ({
        id: n.id,
        title: n.title,
        category: n.category,
        publishedAt: n.published_at,
        isUrgent: Boolean(n.is_urgent),
        isPinned: Boolean(n.is_pinned),
        content: n.content,
        attachmentUrl: n.attachment_url,
      }))}
      upcomingExams={upcomingExams}
      latestResult={latestResult}
    />
  );
}
