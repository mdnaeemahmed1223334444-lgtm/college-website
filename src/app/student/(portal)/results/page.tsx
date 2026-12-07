import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { privateAdmin } from "@/lib/supabase/private-server";
import StudentResultsClient from "@/components/student/StudentResultsClient";
import type { ExamResultGroup } from "@/components/student/StudentResultsClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Examination Results | Student Portal",
  description: "View your published exam marks, subject grades, and GPA.",
};

export default async function StudentResultsPage() {
  const student = await getAuthenticatedStudent();
  if (!student) redirect("/student/login");

  let results: any[] = [];
  const supabase = privateAdmin();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("exam_results")
        .select("*")
        .eq("student_id", student.id)
        .eq("is_published", true)
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        results = data;
      }
    } catch {
      // Table may not exist yet or empty
    }
  }

  const byExam = new Map<string, any[]>();
  for (const r of results) {
    const key = r.exam_name || "General Examination";
    if (!byExam.has(key)) byExam.set(key, []);
    byExam.get(key)!.push(r);
  }

  const groups: ExamResultGroup[] = Array.from(byExam.entries()).map(([examName, items]) => {
    const totalPossible = items.reduce((acc, curr) => acc + (Number(curr.total_marks) || 100), 0);
    const totalObtained = items.reduce((acc, curr) => acc + (Number(curr.obtained_marks) || 0), 0);
    const percentage = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;
    const validGpaItems = items.filter((i) => i.gpa !== null && i.gpa !== undefined);
    const avgGpa =
      validGpaItems.length > 0
        ? Number(
            (
              validGpaItems.reduce((acc, curr) => acc + Number(curr.gpa), 0) / validGpaItems.length
            ).toFixed(2)
          )
        : null;

    return {
      examName,
      totalObtained,
      totalPossible,
      percentage,
      avgGpa,
      items: items.map((row) => ({
        id: String(row.id),
        subject: row.subject || "Subject",
        obtainedMarks: row.obtained_marks != null ? Number(row.obtained_marks) : null,
        totalMarks: Number(row.total_marks) || 100,
        grade: row.grade,
        gpa: row.gpa != null ? Number(row.gpa) : null,
      })),
    };
  });

  return (
    <StudentResultsClient
      studentName={student.full_name}
      studentCode={student.student_code}
      batchName={student.batch_name}
      studyGroup={student.study_group}
      groups={groups}
    />
  );
}
