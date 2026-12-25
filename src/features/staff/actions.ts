"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/current-user";
import { privateAdmin } from "@/lib/supabase/private-server";
import { mainAdmin } from "@/lib/supabase/main-server";
import { deleteUploadedFile } from "@/lib/storage/uploader";
import { staffProfileSchema, staffAssignmentSchema, staffStatusSchema } from "./schema";
import { getClassSections } from "./queries";
import type { StaffFeedback, ClassSectionConfig } from "./types";
import { inferStudyGroupFromText, subjectsMatch } from "@/lib/academic/teacher-subject-sync";

function revalidateTeacherAndRoutinePaths() {
  revalidatePath("/admin/staff");
  revalidatePath("/admin/staff/departments");
  revalidatePath("/admin/staff/subjects");
  revalidatePath("/admin/staff/class-section");
  revalidatePath("/admin/staff/workload");
  revalidatePath("/admin/academic/routines");
  revalidatePath("/teacher/routines");
  revalidatePath("/teacher/classes");
  revalidatePath("/student/class-routine");
  revalidatePath("/student/dashboard");
  revalidatePath("/academic/class-routine");
}

async function syncTeacherToRoutines(
  privClient: NonNullable<ReturnType<typeof privateAdmin>>,
  teacherName: string,
  subjects: string[],
  targetGroups: Array<string | null> = []
) {
  if (!teacherName || subjects.length === 0) return;
  try {
    const { data: rows } = await privClient
      .from("class_routines")
      .select("id, study_group, subject, teacher_name");

    if (!rows || rows.length === 0) return;

    const validGroups = targetGroups.filter((g): g is string => Boolean(g));
    const idsToUpdate: string[] = [];

    for (const r of rows) {
      const groupOk =
        validGroups.length === 0 ||
        !r.study_group ||
        validGroups.includes(r.study_group);
      if (!groupOk) continue;

      if (subjects.some((sub) => subjectsMatch(r.subject, sub))) {
        idsToUpdate.push(r.id);
      }
    }

    if (idsToUpdate.length > 0) {
      await privClient
        .from("class_routines")
        .update({ teacher_name: teacherName })
        .in("id", idsToUpdate);
    }
  } catch (err) {
    console.warn("syncTeacherToRoutines warning:", err);
  }
}

function extractErrorMessage(err: any, fallback: string): string {
  const msg =
    err?.message ||
    err?.error_description ||
    (err instanceof Error ? err.message : typeof err === "string" ? err : fallback);
  const hint = err?.hint ? ` (Hint: ${err.hint})` : err?.details ? ` (${err.details})` : "";
  return `${msg}${hint}`;
}

function normalizeDate(raw?: string | null): string {
  if (!raw || !raw.trim()) return new Date().toISOString().split("T")[0];
  const s = raw.trim();
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [m, d, y] = s.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  return !isNaN(parsed.getTime()) ? parsed.toISOString().split("T")[0] : new Date().toISOString().split("T")[0];
}

function normalizeOptionalDate(raw?: string | null): string | undefined {
  if (!raw || !raw.trim()) return undefined;
  const s = raw.trim();
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    const [m, d, y] = s.split("/");
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parsed = new Date(s);
  return !isNaN(parsed.getTime()) ? parsed.toISOString().split("T")[0] : undefined;
}

export async function saveStaffProfileAction(
  _prevState: StaffFeedback,
  formData: FormData
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);

    const id = (formData.get("id") as string) || undefined;
    const rawRole = formData.get("role") as string;
    const isTeacher = rawRole === "teacher";

    // Auto-generate employee_id if empty
    let employee_id = (formData.get("employee_id") as string)?.trim();
    if (!employee_id) {
      const randNum = Math.floor(100 + Math.random() * 900);
      employee_id = isTeacher ? `T-${randNum}` : `S-${randNum}`;
    }

    const assignedSubjectsRaw = formData.get("assigned_subjects") as string;
    const assignedClassesRaw = formData.get("assigned_classes") as string;

    const assigned_subjects = assignedSubjectsRaw
      ? assignedSubjectsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const assigned_classes = assignedClassesRaw
      ? assignedClassesRaw
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean)
      : [];

    // Helper: formData.get() returns null for missing fields; Zod .string() rejects null
    const str = (key: string): string => (formData.get(key) as string) ?? "";
    const opt = (key: string): string | undefined => (formData.get(key) as string) || undefined;

    const parsed = staffProfileSchema.safeParse({
      id,
      employee_id,
      full_name: str("full_name"),
      bangla_name: opt("bangla_name"),
      role: str("role") || "teacher",
      designation: str("designation"),
      department: str("department"),
      email: str("email"),
      phone: str("phone"),
      gender: str("gender") || "male",
      blood_group: str("blood_group") || "A+",
      religion: opt("religion"),
      date_of_birth: normalizeOptionalDate(opt("date_of_birth")),
      nid: opt("nid"),
      present_address: opt("present_address"),
      permanent_address: opt("permanent_address"),
      highest_degree: str("highest_degree"),
      institution: opt("institution"),
      specialization: opt("specialization"),
      experience_years: str("experience_years") || 0,
      joining_date: normalizeDate(str("joining_date")),
      employment_type: str("employment_type") || "permanent",
      status: str("status") || "active",
      photo_url: opt("photo_url"),
      bio: opt("bio"),
      room_number: opt("room_number"),
      is_head_of_department: formData.get("is_head_of_department") === "true" || formData.get("is_head_of_department") === "on",
      is_class_teacher: formData.get("is_class_teacher") === "true" || formData.get("is_class_teacher") === "on",
      class_teacher_section: opt("class_teacher_section"),
      weekly_periods: str("weekly_periods") || 0,
      assigned_subjects,
      assigned_classes,
      display_order: str("display_order") || 0,
      show_on_website: formData.get("show_on_website") !== "false",
      portal_password: opt("portal_password"),
    });

    if (!parsed.success) {
      const err = parsed.error.issues[0]?.message || "Validation failed";
      return { error: err };
    }

    const payload: Record<string, any> = { ...parsed.data };
    if (payload.portal_password) {
      if (payload.portal_password.length < 6) {
        return { error: "Portal password must be at least 6 characters long (or leave blank)." };
      }
    } else {
      if (id) {
        delete payload.portal_password;
      } else {
        payload.portal_password = isTeacher ? "teacher123" : "staff123";
      }
    }
    const privClient = privateAdmin();

    if (privClient) {
      if (id) {
        // If photo was changed, automatically delete the old unused photo from the website
        const { data: existing } = await privClient
          .from("staff_profiles")
          .select("photo_url")
          .eq("id", id)
          .single();
        if (existing?.photo_url && existing.photo_url !== payload.photo_url) {
          await deleteUploadedFile(existing.photo_url);
        }

        const { error } = await privClient
          .from("staff_profiles")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);
        if (error) throw error;
      } else {
        // Remove undefined/null id so PostgreSQL uses default gen_random_uuid()
        delete payload.id;

        const { error } = await privClient.from("staff_profiles").insert({
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
    }

    revalidatePath("/admin/staff");
    revalidatePath("/admin/staff/list");
    revalidatePath("/admin/staff/profiles");
    revalidatePath("/admin/staff/accounts");
    revalidatePath("/admin/staff/departments");
    revalidatePath("/admin/staff/subjects");
    revalidatePath("/admin/staff/class-section");
    revalidatePath("/admin/staff/workload");
    revalidatePath("/about/teachers");
    revalidatePath("/about/staff");

    return {
      success: true,
      message: id
        ? `Profile for ${payload.full_name} (${payload.employee_id}) updated successfully.`
        : `New profile for ${payload.full_name} (${payload.employee_id}) created successfully.`,
    };
  } catch (err: any) {
    console.error("saveStaffProfileAction database error:", err);
    return { error: extractErrorMessage(err, "Failed to save profile") };
  }
}

export async function deleteStaffProfileAction(id: string): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);

    const privClient = privateAdmin();
    if (privClient) {
      // Find staff photo and delete it if hosted on website so unused pictures are removed
      const { data: existing } = await privClient
        .from("staff_profiles")
        .select("photo_url")
        .eq("id", id)
        .single();
      if (existing?.photo_url) {
        await deleteUploadedFile(existing.photo_url);
      }

      const { error } = await privClient.from("staff_profiles").delete().eq("id", id);
      if (error) throw error;
    }

    revalidatePath("/admin/staff");
    revalidatePath("/admin/staff/list");
    revalidatePath("/admin/staff/profiles");
    revalidatePath("/about/teachers");
    revalidatePath("/about/staff");

    return { success: true, message: "Staff profile deleted successfully." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to delete profile") };
  }
}

export async function toggleStaffStatusAction(
  id: string,
  newStatus: "active" | "on_leave" | "suspended" | "retired"
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);

    const parsed = staffStatusSchema.safeParse({ staff_id: id, status: newStatus });
    if (!parsed.success) {
      return { error: "Invalid status value" };
    }

    const privClient = privateAdmin();
    if (privClient) {
      const { error } = await privClient
        .from("staff_profiles")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    }

    revalidatePath("/admin/staff");
    revalidatePath("/admin/staff/list");
    revalidatePath("/admin/staff/profiles");

    return { success: true, message: `Status updated to ${newStatus}.` };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to update status") };
  }
}

export async function saveStaffAssignmentsAction(
  _prevState: StaffFeedback,
  formData: FormData
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);

    const staff_id = formData.get("staff_id") as string;
    const privClient = privateAdmin();

    // Fetch existing record first so partial assignment forms (e.g. Appoint Class Teacher)
    // do not wipe out existing assigned_subjects, assigned_classes, or weekly_periods.
    let existingStaff: any = null;
    if (privClient && staff_id) {
      const { data } = await privClient
        .from("staff_profiles")
        .select(
          "full_name, department, is_head_of_department, is_class_teacher, class_teacher_section, weekly_periods, assigned_subjects, assigned_classes"
        )
        .eq("id", staff_id)
        .maybeSingle();
      existingStaff = data;
    }

    const department =
      (formData.get("department") as string) || existingStaff?.department || "Academic";
    const is_head_of_department = formData.has("is_head_of_department")
      ? formData.get("is_head_of_department") === "true"
      : Boolean(existingStaff?.is_head_of_department);
    const is_class_teacher = formData.has("is_class_teacher")
      ? formData.get("is_class_teacher") === "true"
      : Boolean(existingStaff?.is_class_teacher);
    const class_teacher_section = formData.has("class_teacher_section")
      ? (formData.get("class_teacher_section") as string) || undefined
      : existingStaff?.class_teacher_section || undefined;
    const weekly_periods = formData.has("weekly_periods")
      ? Number(formData.get("weekly_periods") || 0)
      : Number(existingStaff?.weekly_periods || 0);

    const assigned_subjects: string[] = formData.has("assigned_subjects")
      ? String(formData.get("assigned_subjects") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : Array.isArray(existingStaff?.assigned_subjects)
      ? existingStaff.assigned_subjects
      : [];

    const assigned_classes: string[] = formData.has("assigned_classes")
      ? String(formData.get("assigned_classes") || "")
          .split(",")
          .map((c) => c.trim())
          .filter(Boolean)
      : Array.isArray(existingStaff?.assigned_classes)
      ? existingStaff.assigned_classes
      : [];

    const parsed = staffAssignmentSchema.safeParse({
      staff_id,
      department,
      is_head_of_department,
      is_class_teacher,
      class_teacher_section,
      weekly_periods,
      assigned_subjects,
      assigned_classes,
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Validation error" };
    }

    if (privClient) {
      const { error } = await privClient
        .from("staff_profiles")
        .update({
          department,
          is_head_of_department,
          is_class_teacher,
          class_teacher_section,
          weekly_periods,
          assigned_subjects,
          assigned_classes,
          updated_at: new Date().toISOString(),
        })
        .eq("id", staff_id);
      if (error) throw error;

      if (formData.has("assigned_subjects") && existingStaff?.full_name) {
        const targetGroups = assigned_classes
          .map((c) => inferStudyGroupFromText(c))
          .filter(Boolean);
        await syncTeacherToRoutines(
          privClient,
          existingStaff.full_name,
          assigned_subjects,
          targetGroups
        );
      }
    }

    revalidateTeacherAndRoutinePaths();

    return { success: true, message: "Assignments saved and synced with class routines." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to save assignments") };
  }
}

export async function adminResetTeacherPasswordAction(
  staffId: string,
  newPassword: string
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);

    if (!newPassword || newPassword.length < 6) {
      return { error: "Password must be at least 6 characters long." };
    }

    const privClient = privateAdmin();
    if (privClient) {
      const { error } = await privClient
        .from("staff_profiles")
        .update({
          portal_password: newPassword,
          updated_at: new Date().toISOString(),
        })
        .eq("id", staffId);

      if (error) {
        console.warn("Could not update portal_password in staff_profiles:", error.message);
      }
    }

    revalidatePath("/admin/staff/accounts");
    revalidatePath("/admin/staff");

    return { success: true, message: "Teacher portal password updated successfully." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to reset teacher password") };
  }
}

export async function assignSectionSubjectAction(
  teacherId: string,
  sectionCode: string,
  subjectName: string
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);
    const privClient = privateAdmin();
    if (!privClient) return { error: "Database not connected" };

    const { data: teacher, error: fetchErr } = await privClient
      .from("staff_profiles")
      .select("full_name, assigned_subjects, assigned_classes")
      .eq("id", teacherId)
      .single();

    if (fetchErr || !teacher) return { error: "Teacher not found" };

    const cleanSub = subjectName.trim();
    const cleanSec = sectionCode.trim();

    const existingSubjects: string[] = teacher.assigned_subjects || [];
    const existingClasses: string[] = teacher.assigned_classes || [];

    const updatedSubjects = Array.from(new Set([...existingSubjects, cleanSub])).filter(Boolean);
    const updatedClasses = Array.from(new Set([...existingClasses, cleanSec])).filter(Boolean);

    const { error } = await privClient
      .from("staff_profiles")
      .update({
        assigned_subjects: updatedSubjects,
        assigned_classes: updatedClasses,
        updated_at: new Date().toISOString(),
      })
      .eq("id", teacherId);

    if (error) throw error;

    // Sync teacher assignment into class_routines for matching group & subject
    const inferredGroup = inferStudyGroupFromText(cleanSec);
    await syncTeacherToRoutines(
      privClient,
      teacher.full_name,
      [cleanSub],
      inferredGroup ? [inferredGroup] : []
    );

    revalidateTeacherAndRoutinePaths();
    return {
      success: true,
      message: `Assigned ${cleanSub} in ${cleanSec} and synced with Class Routine & Subject Matrix.`,
    };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to assign subject") };
  }
}

export async function removeSectionSubjectAction(
  teacherId: string,
  sectionCode: string,
  subjectName: string
): Promise<StaffFeedback> {
  try {
    await requireRole(["admin"]);
    const privClient = privateAdmin();
    if (!privClient) return { error: "Database not connected" };

    const { data: teacher, error: fetchErr } = await privClient
      .from("staff_profiles")
      .select("full_name, assigned_subjects, assigned_classes")
      .eq("id", teacherId)
      .single();

    if (fetchErr || !teacher) return { error: "Teacher not found" };

    const updatedSubjects = (teacher.assigned_subjects || []).filter(
      (s: string) => s.toLowerCase() !== subjectName.toLowerCase()
    );

    const { error } = await privClient
      .from("staff_profiles")
      .update({
        assigned_subjects: updatedSubjects,
        updated_at: new Date().toISOString(),
      })
      .eq("id", teacherId);

    if (error) throw error;

    // Clear matching routine teacher assignments for this removed subject & group
    try {
      const inferredGroup = inferStudyGroupFromText(sectionCode);
      const { data: routineRows } = await privClient
        .from("class_routines")
        .select("id, study_group, subject, teacher_name")
        .eq("teacher_name", teacher.full_name);

      if (routineRows && routineRows.length > 0) {
        const idsToClear = routineRows
          .filter(
            (r: any) =>
              (!inferredGroup || !r.study_group || r.study_group === inferredGroup) &&
              subjectsMatch(r.subject, subjectName)
          )
          .map((r: any) => r.id);

        if (idsToClear.length > 0) {
          await privClient
            .from("class_routines")
            .update({ teacher_name: null })
            .in("id", idsToClear);
        }
      }
    } catch (syncErr) {
      console.warn("removeSectionSubjectAction routine sync warning:", syncErr);
    }

    revalidateTeacherAndRoutinePaths();
    return {
      success: true,
      message: `Removed ${subjectName} from teacher assignment and synced routines.`,
    };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to remove subject") };
  }
}

function buildSectionCode(className: string, group: string, section: string): string {
  const shortSec = section.replace(/^section\s+/i, "").trim();
  return `${className.trim()} - ${group.trim()} ${shortSec}`.trim();
}

async function persistClassSections(sections: ClassSectionConfig[]): Promise<{ error?: string }> {
  const supabase = mainAdmin();
  if (!supabase) return { error: "Main database connection not configured" };

  const { error } = await supabase.from("site_settings").upsert({
    key: "class_sections",
    value: { sections },
    updated_at: new Date().toISOString(),
  });
  if (error) return { error: extractErrorMessage(error, "Failed to save sections") };
  return {};
}

export async function addClassSectionAction(input: {
  className: string;
  group: string;
  section: string;
  code?: string;
}): Promise<StaffFeedback & { sections?: ClassSectionConfig[] }> {
  try {
    await requireRole(["admin"]);
    const className = (input.className || "").trim();
    const group = (input.group || "").trim();
    const section = (input.section || "").trim();
    if (!className || !group || !section) {
      return { error: "Class, Group, and Section name are required." };
    }

    const code = (input.code || "").trim() || buildSectionCode(className, group, section);
    const current = await getClassSections();

    if (current.some((s) => s.code.toLowerCase() === code.toLowerCase())) {
      return { error: `A section with code "${code}" already exists.` };
    }

    const nextSection: ClassSectionConfig = {
      id: `sec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      className,
      group,
      section,
      code,
    };

    const updated = [...current, nextSection];
    const saved = await persistClassSections(updated);
    if (saved.error) return { error: saved.error };

    revalidateTeacherAndRoutinePaths();
    return { success: true, message: `Added section "${code}".`, sections: updated };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to add section") };
  }
}

export async function editClassSectionAction(input: {
  id: string;
  oldCode: string;
  className: string;
  group: string;
  section: string;
  code?: string;
}): Promise<StaffFeedback & { sections?: ClassSectionConfig[] }> {
  try {
    await requireRole(["admin"]);
    const className = (input.className || "").trim();
    const group = (input.group || "").trim();
    const section = (input.section || "").trim();
    if (!className || !group || !section) {
      return { error: "Class, Group, and Section name are required." };
    }

    const newCode = (input.code || "").trim() || buildSectionCode(className, group, section);
    const current = await getClassSections();

    if (current.some((s) => s.id !== input.id && s.code.toLowerCase() === newCode.toLowerCase())) {
      return { error: `Another section already uses code "${newCode}".` };
    }

    const updated = current.map((s) =>
      s.id === input.id ? { ...s, className, group, section, code: newCode } : s
    );

    const saved = await persistClassSections(updated);
    if (saved.error) return { error: saved.error };

    // Sync teacher class_teacher_section & assigned_classes if code changed
    if (input.oldCode && input.oldCode !== newCode) {
      const privClient = privateAdmin();
      if (privClient) {
        try {
          await privClient
            .from("staff_profiles")
            .update({ class_teacher_section: newCode, updated_at: new Date().toISOString() })
            .eq("class_teacher_section", input.oldCode);

          const { data: assignedTeachers } = await privClient
            .from("staff_profiles")
            .select("id, assigned_classes");

          for (const t of assignedTeachers || []) {
            const clsList: string[] = Array.isArray(t.assigned_classes) ? t.assigned_classes : [];
            if (clsList.includes(input.oldCode)) {
              const nextList = Array.from(
                new Set(clsList.map((c) => (c === input.oldCode ? newCode : c)))
              );
              await privClient
                .from("staff_profiles")
                .update({ assigned_classes: nextList, updated_at: new Date().toISOString() })
                .eq("id", t.id);
            }
          }
        } catch (syncErr) {
          console.warn("editClassSectionAction teacher sync warning:", syncErr);
        }
      }
    }

    revalidateTeacherAndRoutinePaths();
    return { success: true, message: `Updated section "${newCode}".`, sections: updated };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to update section") };
  }
}

export async function deleteClassSectionAction(input: {
  id: string;
  code: string;
}): Promise<StaffFeedback & { sections?: ClassSectionConfig[] }> {
  try {
    await requireRole(["admin"]);
    const current = await getClassSections();
    const updated = current.filter((s) => s.id !== input.id && s.code !== input.code);

    const saved = await persistClassSections(updated);
    if (saved.error) return { error: saved.error };

    // Clean up teacher references to deleted section
    const privClient = privateAdmin();
    if (privClient && input.code) {
      try {
        await privClient
          .from("staff_profiles")
          .update({
            is_class_teacher: false,
            class_teacher_section: null,
            updated_at: new Date().toISOString(),
          })
          .eq("class_teacher_section", input.code);

        const { data: assignedTeachers } = await privClient
          .from("staff_profiles")
          .select("id, assigned_classes");

        for (const t of assignedTeachers || []) {
          const clsList: string[] = Array.isArray(t.assigned_classes) ? t.assigned_classes : [];
          if (clsList.includes(input.code)) {
            const nextList = clsList.filter((c) => c !== input.code);
            await privClient
              .from("staff_profiles")
              .update({ assigned_classes: nextList, updated_at: new Date().toISOString() })
              .eq("id", t.id);
          }
        }
      } catch (syncErr) {
        console.warn("deleteClassSectionAction teacher cleanup warning:", syncErr);
      }
    }

    revalidateTeacherAndRoutinePaths();
    return { success: true, message: `Removed section "${input.code}".`, sections: updated };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to remove section") };
  }
}
