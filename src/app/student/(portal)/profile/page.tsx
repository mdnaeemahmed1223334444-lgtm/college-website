import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { privateAdmin } from "@/lib/supabase/private-server";
import StudentProfileClient from "@/components/student/StudentProfileClient";
import type { StudentExamSummary } from "@/components/student/StudentProfileClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Profile - Student Portal",
  description: "View academic status, identity details, results, and personal information.",
};

export default async function StudentProfilePage() {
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
      if (data) results = data;
    } catch {
      // ignore
    }
  }

  // Group published results by exam_name
  const byExam = new Map<string, any[]>();
  for (const r of results) {
    const key = r.exam_name || "General Examination";
    if (!byExam.has(key)) byExam.set(key, []);
    byExam.get(key)!.push(r);
  }

  const examSummaries: StudentExamSummary[] = Array.from(byExam.entries()).map(
    ([examName, items]) => {
      const totalObtained = items.reduce((acc, c) => acc + (Number(c.obtained_marks) || 0), 0);
      const totalPossible = items.reduce((acc, c) => acc + (Number(c.total_marks) || 100), 0);
      const percentage = totalPossible > 0 ? Math.round((totalObtained / totalPossible) * 100) : 0;
      const validGpa = items.filter((i) => i.gpa != null);
      const avgGpa =
        validGpa.length > 0
          ? (validGpa.reduce((acc, c) => acc + Number(c.gpa), 0) / validGpa.length).toFixed(2)
          : null;

      return {
        examName,
        subjectCount: items.length,
        totalObtained,
        totalPossible,
        percentage,
        avgGpa,
      };
    }
  );

  return (
    <StudentProfileClient
      student={{
        id: student.id,
        student_code: student.student_code,
        full_name: student.full_name,
        bangla_name: student.bangla_name,
        batch_name: student.batch_name,
        study_group: student.study_group,
        roll: student.roll,
        section: student.section,
        status: student.status,
        gender: student.gender,
        religion: student.religion,
        date_of_birth: student.date_of_birth,
        blood_group: student.blood_group,
        phone: student.phone,
        email: student.email,
        notification_whatsapp: student.notification_whatsapp,
        notification_email: student.notification_email,
        address: student.address,
        permanent_address: student.permanent_address,
        father_name: student.father_name,
        father_phone: student.father_phone,
        mother_name: student.mother_name,
        mother_phone: student.mother_phone,
        guardian_name: student.guardian_name,
        guardian_phone: student.guardian_phone,
        guardian_relation: student.guardian_relation,
        photo_url: student.photo_url,
        academic_session: student.academic_session,
        admission_date: student.admission_date,
        previous_institution: student.previous_institution,
        ssc_gpa: student.ssc_gpa,
        ssc_roll: student.ssc_roll,
        ssc_registration: student.ssc_registration,
        main_subject: student.main_subject,
        optional_subject: student.optional_subject,
      }}
      examSummaries={examSummaries}
    />
  );
}
