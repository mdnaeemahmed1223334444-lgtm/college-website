import { cookies } from "next/headers";
import { requireRole } from "@/lib/auth/current-user";
import { getTeacherProfiles } from "@/features/staff/queries";
import { getStudents } from "@/features/students/queries";
import {
  getGuideTeacherAssignments,
  getWhatsAppSessionsRegistry,
  getWhatsAppTemplates,
} from "@/features/communication/whatsapp-service";
import TeacherWhatsAppClient from "@/components/teacher/TeacherWhatsAppClient";

export const metadata = {
  title: "WhatsApp & Guided Students | Teacher Portal",
  description: "Link your WhatsApp via QR code and communicate with your assigned guided students.",
};

export default async function TeacherWhatsAppPage() {
  const user = await requireRole(["teacher", "admin"]);

  const [teachers, students, assignments, sessions, templates] = await Promise.all([
    getTeacherProfiles(),
    getStudents(),
    getGuideTeacherAssignments(),
    getWhatsAppSessionsRegistry(),
    getWhatsAppTemplates(),
  ]);

  let cookieTeacherId: string | undefined;
  try {
    const cookieStore = await cookies();
    cookieTeacherId = cookieStore.get("teacher_staff_id")?.value;
  } catch {}

  // Match the logged-in teacher record accurately
  const matchedTeacher =
    (cookieTeacherId && teachers.find((t) => t.id === cookieTeacherId)) ||
    (user.email &&
      teachers.find((t) => t.email?.toLowerCase() === user.email?.toLowerCase())) ||
    teachers.find((t) => t.id === user.id) ||
    teachers[0];

  const fallbackTeacher = matchedTeacher || {
    id: user.id,
    employee_id: "T-000",
    full_name: user.fullName || "Faculty Member",
    role: "teacher" as const,
    designation: "Lecturer",
    department: "Academic",
    email: user.email || "",
    phone: "",
    status: "active" as const,
  };

  const allowTeacherSwitch =
    user.role === "admin" || user.id === "dev-user" || !cookieTeacherId;

  return (
    <div className="max-w-6xl mx-auto">
      <TeacherWhatsAppClient
        activeTeacher={fallbackTeacher as any}
        allTeachers={teachers}
        allStudents={students}
        assignments={assignments}
        sessions={sessions}
        templates={templates}
        allowTeacherSwitch={allowTeacherSwitch}
      />
    </div>
  );
}
