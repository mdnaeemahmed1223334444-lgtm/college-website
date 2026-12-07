import { redirect } from "next/navigation";
import { getAuthenticatedStudent } from "@/features/students/auth";
import { getNotices } from "@/features/content/queries";
import StudentNoticesClient from "@/components/student/StudentNoticesClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Notices & Announcements | Student Portal",
};

export default async function StudentNoticesPage() {
  const student = await getAuthenticatedStudent();
  if (!student) redirect("/student/login");

  const notices = await getNotices({ status: "published", limit: 50 });

  return (
    <StudentNoticesClient
      notices={notices.map((n: any) => ({
        id: n.id,
        title: n.title,
        category: n.category,
        published_at: n.published_at,
        content: n.content,
        attachment_url: n.attachment_url,
        is_urgent: Boolean(n.is_urgent),
        is_pinned: Boolean(n.is_pinned),
      }))}
    />
  );
}
