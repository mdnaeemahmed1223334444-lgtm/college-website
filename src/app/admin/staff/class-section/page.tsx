import { getClassSections, getTeacherProfiles } from "@/features/staff/queries";
import ClassSectionAssignmentManager from "@/components/admin/staff/ClassSectionAssignmentManager";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Class & Section Assignment | Administration",
};

export default async function Page() {
  const [teachers, sections] = await Promise.all([
    getTeacherProfiles(),
    getClassSections(),
  ]);
  return <ClassSectionAssignmentManager teachers={teachers} initialSections={sections} />;
}
