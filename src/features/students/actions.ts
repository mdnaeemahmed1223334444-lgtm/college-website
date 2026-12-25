"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth/current-user";
import { privateAdmin } from "@/lib/supabase/private-server";
import { deleteUploadedFile } from "@/lib/storage/uploader";
import { studentSchema, batchSchema } from "./schema";
import type { StudentFeedback } from "./types";
import { hashPassword } from "./auth";
import { normalizeBulkGenderValue } from "@/lib/students/bulk-import";

function extractErrorMessage(err: any, fallback: string): string {
  const msg =
    err?.message ||
    err?.error_description ||
    (err instanceof Error ? err.message : typeof err === "string" ? err : fallback);
  const hint = err?.hint ? ` (Hint: ${err.hint})` : err?.details ? ` (${err.details})` : "";
  return `${msg}${hint}`;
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

export async function saveStudentAction(
  _prevState: StudentFeedback,
  formData: FormData
): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const id = (formData.get("id") as string) || undefined;
    const currentYear = new Date().getFullYear();
    let student_code = (formData.get("student_code") as string)?.trim();
    if (!student_code) {
      student_code = `STU-${currentYear}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    const str = (key: string): string => (formData.get(key) as string) ?? "";
    const opt = (key: string): string | undefined => (formData.get(key) as string) || undefined;

    const rawPassword = (formData.get("password") as string)?.trim();
    let newPasswordHash: string | undefined = undefined;
    if (rawPassword && rawPassword.length >= 6) {
      newPasswordHash = await hashPassword(rawPassword);
    }

    const parsed = studentSchema.safeParse({
      id,
      student_code,
      full_name: str("full_name"),
      bangla_name: opt("bangla_name"),
      batch_id: str("batch_id"),
      study_group: str("study_group") || "science",
      roll: formData.get("roll"),
      section: opt("section"),
      status: str("status") || "active",
      gender: str("gender") || "male",
      religion: opt("religion"),
      date_of_birth: normalizeOptionalDate(opt("date_of_birth")),
      blood_group: opt("blood_group"),
      phone: opt("phone"),
      email: opt("email"),
      address: opt("address"),
      permanent_address: opt("permanent_address"),
      father_name: opt("father_name"),
      father_phone: opt("father_phone"),
      mother_name: opt("mother_name"),
      mother_phone: opt("mother_phone"),
      guardian_name: opt("guardian_name"),
      guardian_phone: opt("guardian_phone"),
      guardian_relation: opt("guardian_relation"),
      photo_url: opt("photo_url"),
      rfid_card_id: opt("rfid_card_id"),
      rfid_card_data: opt("rfid_card_data"),
      notification_whatsapp: opt("notification_whatsapp"),
      notification_email: opt("notification_email"),
      academic_session: opt("academic_session") || "2025-2026",
      admission_date: normalizeOptionalDate(opt("admission_date")),
      registration_number: opt("registration_number"),
      previous_institution: opt("previous_institution"),
      ssc_gpa: opt("ssc_gpa"),
      ssc_roll: opt("ssc_roll"),
      ssc_registration: opt("ssc_registration"),
      main_subject: opt("main_subject"),
      optional_subject: opt("optional_subject"),
      document_url: opt("document_url"),
      document_name: opt("document_name"),
      notes: opt("notes"),
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Validation failed" };
    }

    const privClient = privateAdmin();

    // Prepare extended notes JSON to store extended fields & hashed password safely
    let extendedData: Record<string, any> = {
      academic_session: parsed.data.academic_session,
      admission_date: parsed.data.admission_date,
      registration_number: parsed.data.registration_number,
      previous_institution: parsed.data.previous_institution,
      ssc_gpa: parsed.data.ssc_gpa || null,
      ssc_roll: parsed.data.ssc_roll || null,
      ssc_registration: parsed.data.ssc_registration || null,
      main_subject: parsed.data.main_subject || null,
      optional_subject: parsed.data.optional_subject || null,
      document_url: parsed.data.document_url,
      document_name: parsed.data.document_name,
      notification_whatsapp: parsed.data.notification_whatsapp || "",
      notification_email: parsed.data.notification_email || "",
      admin_notes: parsed.data.notes || "",
    };

    if (newPasswordHash) {
      extendedData.password_hash = newPasswordHash;
      extendedData.current_password = rawPassword;
      extendedData.password_updated_at = new Date().toISOString();
    }

    const payload: Record<string, any> = {
      student_code: parsed.data.student_code,
      full_name: parsed.data.full_name,
      bangla_name: parsed.data.bangla_name,
      batch_id: parsed.data.batch_id,
      study_group: parsed.data.study_group,
      roll: parsed.data.roll ?? null,
      section: parsed.data.section,
      status: parsed.data.status,
      gender: parsed.data.gender,
      religion: parsed.data.religion,
      date_of_birth: parsed.data.date_of_birth,
      blood_group: parsed.data.blood_group,
      phone: parsed.data.phone,
      email: parsed.data.email,
      address: parsed.data.address,
      permanent_address: parsed.data.permanent_address,
      father_name: parsed.data.father_name,
      father_phone: parsed.data.father_phone,
      mother_name: parsed.data.mother_name,
      mother_phone: parsed.data.mother_phone,
      guardian_name: parsed.data.guardian_name,
      guardian_phone: parsed.data.guardian_phone,
      guardian_relation: parsed.data.guardian_relation,
      photo_url: parsed.data.photo_url,
      photo_key: parsed.data.photo_url || null,
      rfid_card_id: parsed.data.rfid_card_id,
      rfid_card_data: parsed.data.rfid_card_data,
      ssc_gpa: parsed.data.ssc_gpa || null,
      ssc_roll: parsed.data.ssc_roll || null,
      ssc_registration: parsed.data.ssc_registration || null,
      main_subject: parsed.data.main_subject || null,
      optional_subject: parsed.data.optional_subject || null,
    };

    if (privClient) {
      if (id) {
        // Automatic cleanup of old unused student photo
        const { data: existing } = await privClient
          .from("students")
          .select("photo_url, photo_key, notes")
          .eq("id", id)
          .single();

        if (existing?.notes && existing.notes.startsWith("{")) {
          try {
            const oldNotes = JSON.parse(existing.notes);
            if (!extendedData.password_hash && oldNotes.password_hash) {
              extendedData.password_hash = oldNotes.password_hash;
            }
            if (!extendedData.current_password && oldNotes.current_password) {
              extendedData.current_password = oldNotes.current_password;
            }
          } catch {}
        }

        const oldPhoto = existing?.photo_url || existing?.photo_key;
        if (oldPhoto && oldPhoto !== payload.photo_url) {
          await deleteUploadedFile(oldPhoto);
        }

        payload.notes = JSON.stringify(extendedData);

        const { error } = await privClient
          .from("students")
          .update({
            ...payload,
            updated_at: new Date().toISOString(),
          })
          .eq("id", id);

        if (error) throw error;
      } else {
        payload.notes = JSON.stringify(extendedData);

        const { error } = await privClient.from("students").insert({
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });

        if (error) throw error;
      }
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/list");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/import-export");
    revalidatePath("/admin/students/id-generation");
    revalidatePath("/student/profile");
    revalidatePath("/student/id-card");

    return {
      success: true,
      message: id
        ? `Student record for ${payload.full_name} (${payload.student_code}) updated successfully.`
        : `New student ${payload.full_name} (${payload.student_code}) enrolled successfully.`,
    };
  } catch (err: any) {
    console.error("saveStudentAction database error:", err);
    return { error: extractErrorMessage(err, "Failed to save student profile") };
  }
}

export async function deleteStudentAction(id: string): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const privClient = privateAdmin();
    if (privClient) {
      // Find student photo and delete it if hosted on website so unused pictures are removed
      const { data: existing } = await privClient
        .from("students")
        .select("photo_url, photo_key")
        .eq("id", id)
        .single();

      const photo = existing?.photo_url || existing?.photo_key;
      if (photo) {
        await deleteUploadedFile(photo);
      }

      const { error } = await privClient.from("students").delete().eq("id", id);
      if (error) throw error;
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/list");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/import-export");
    revalidatePath("/admin/students/id-generation");
    revalidatePath("/student/profile");
    revalidatePath("/student/id-card");

    return { success: true, message: "Student record deleted successfully." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to delete student record") };
  }
}

export async function toggleStudentStatusAction(
  id: string,
  newStatus: "active" | "suspended" | "dropped" | "passed_out"
): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const privClient = privateAdmin();
    if (privClient) {
      const { error } = await privClient
        .from("students")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/list");

    return { success: true, message: `Status updated to ${newStatus}.` };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to update status") };
  }
}

export async function saveBatchAction(
  _prevState: StudentFeedback,
  formData: FormData
): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const id = (formData.get("id") as string) || undefined;
    const parsed = batchSchema.safeParse({
      id,
      name: formData.get("name"),
      exam_year: formData.get("exam_year"),
      status: formData.get("status") || "running",
      current_year: formData.get("current_year") || "first_year",
    });

    if (!parsed.success) {
      return { error: parsed.error.issues[0]?.message || "Validation failed" };
    }

    const privClient = privateAdmin();
    if (privClient) {
      const payload: Record<string, any> = { ...parsed.data };
      if (id) {
        const { error } = await privClient
          .from("batches")
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
      } else {
        delete payload.id;
        const { error } = await privClient.from("batches").insert({
          ...payload,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        if (error) throw error;
      }
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/list");

    return { success: true, message: "Batch saved successfully." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to save batch") };
  }
}

export async function deleteBatchAction(id: string): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const privClient = privateAdmin();
    if (privClient) {
      const { error } = await privClient.from("batches").delete().eq("id", id);
      if (error) throw error;
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/list");

    return { success: true, message: "Batch deleted successfully." };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to delete batch (check if students are attached)") };
  }
}

export async function updateBatchStatusAndStudentsAction(
  batchId: string,
  newBatchStatus: "running" | "passed",
  newStudentStatus: "active" | "passed_out" | "suspended" | "dropped",
  currentYear?: "first_year" | "second_year" | null
): Promise<StudentFeedback> {
  try {
    await requireRole(["admin"]);

    const privClient = privateAdmin();
    if (privClient) {
      // 1. Update the batch table
      const { error: batchErr } = await privClient
        .from("batches")
        .update({
          status: newBatchStatus,
          current_year: newBatchStatus === "running" ? currentYear || "second_year" : null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", batchId);

      if (batchErr) throw batchErr;

      // 2. Bulk update all students belonging to this batch
      const { error: stuErr } = await privClient
        .from("students")
        .update({
          status: newStudentStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("batch_id", batchId);

      if (stuErr) throw stuErr;
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/list");

    return {
      success: true,
      message: `Batch status updated to '${newBatchStatus}' and all enrolled students set to '${newStudentStatus}'.`,
    };
  } catch (err: unknown) {
    return { error: extractErrorMessage(err, "Failed to update batch status and students") };
  }
}

export interface BulkStudentInput {
  student_code?: string | null;
  full_name?: string | null;
  bangla_name?: string | null;
  batch?: string | null;
  batch_id?: string | null;
  study_group?: string | null;
  roll?: string | number | null;
  section?: string | null;
  academic_session?: string | null;
  admission_date?: string | null;
  main_subject?: string | null;
  optional_subject?: string | null;
  ssc_gpa?: string | number | null;
  ssc_roll?: string | number | null;
  ssc_registration?: string | number | null;
  previous_institution?: string | null;
  status?: string | null;
  gender?: string | null;
  religion?: string | null;
  date_of_birth?: string | null;
  blood_group?: string | null;
  phone?: string | null;
  email?: string | null;
  notification_whatsapp?: string | null;
  notification_email?: string | null;
  address?: string | null;
  permanent_address?: string | null;
  father_name?: string | null;
  father_phone?: string | null;
  mother_name?: string | null;
  mother_phone?: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
  guardian_relation?: string | null;
  photo_url?: string | null;
  notes?: string | null;
}

export interface BulkImportFeedback {
  success?: boolean;
  error?: string;
  message?: string;
  createdCount?: number;
  warnings?: string[];
}

function normalizeStudyGroup(raw?: string | null, fallback: "science" | "business_studies" | "humanities" = "science") {
  if (!raw) return fallback;
  const s = String(raw).trim().toLowerCase();
  if (s.includes("sci")) return "science";
  if (s.includes("bus") || s.includes("com") || s === "bs") return "business_studies";
  if (s.includes("hum") || s.includes("art")) return "humanities";
  return fallback;
}

function normalizeGender(raw?: string | null): "male" | "female" | "other" {
  if (!raw) return "male";
  const s = String(raw).trim().toLowerCase();
  if (s === "f" || s.startsWith("fem") || s === "girl") return "female";
  if (s === "o" || s === "other") return "other";
  return "male";
}

function normalizeStatus(raw?: string | null): "active" | "suspended" | "dropped" | "passed_out" {
  if (!raw) return "active";
  const s = String(raw).trim().toLowerCase();
  if (s === "suspended") return "suspended";
  if (s === "dropped") return "dropped";
  if (s === "passed_out" || s === "passed" || s === "alumni") return "passed_out";
  return "active";
}

function cleanText(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

function cleanEmail(val: unknown): string | null {
  const s = cleanText(val);
  if (!s) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? s : null;
}

export async function bulkCreateStudentsAction(
  rows: BulkStudentInput[],
  defaults: {
    batch_id?: string;
    study_group?: "science" | "business_studies" | "humanities";
    academic_session?: string;
    gender?: "male" | "female" | "other";
  } = {}
): Promise<BulkImportFeedback> {
  try {
    await requireRole(["admin"]);

    if (!Array.isArray(rows) || rows.length === 0) {
      return { error: "No student rows found to import." };
    }

    const privClient = privateAdmin();
    if (!privClient) {
      return { error: "Private database connection is not configured." };
    }

    // 1. Load existing batches (auto-create one if none exist)
    let { data: batches } = await privClient
      .from("batches")
      .select("id, name, exam_year, status")
      .order("exam_year", { ascending: false });

    if (!batches || batches.length === 0) {
      const yr = new Date().getFullYear() + 1;
      const { data: createdBatch, error: bErr } = await privClient
        .from("batches")
        .insert({
          name: `HSC Batch ${String(yr).slice(-2)}`,
          exam_year: yr,
          status: "running",
          current_year: "first_year",
        })
        .select("id, name, exam_year, status")
        .single();
      if (bErr) throw bErr;
      batches = createdBatch ? [createdBatch] : [];
    }

    const defaultBatchId =
      (defaults.batch_id && batches.some((b) => b.id === defaults.batch_id)
        ? defaults.batch_id
        : null) || batches[0].id;

    // 2. Load existing student_codes and (batch_id, study_group, roll) to prevent collisions
    const { data: existingStudents } = await privClient
      .from("students")
      .select("student_code, batch_id, study_group, roll");

    const usedCodes = new Set<string>(
      (existingStudents || []).map((s: any) => String(s.student_code).toUpperCase())
    );
    const usedRolls = new Set<string>(
      (existingStudents || [])
        .filter((s: any) => s.roll != null)
        .map((s: any) => `${s.batch_id}:${s.study_group}:${s.roll}`)
    );

    const warnings: string[] = [];
    const currentYear = new Date().getFullYear();
    const nowIso = new Date().toISOString();
    const recordsToInsert: Record<string, any>[] = [];

    rows.forEach((raw, idx) => {
      const rowNum = idx + 1;
      // Resolve batch
      let batchId = defaultBatchId;
      if (raw.batch_id && batches!.some((b) => b.id === raw.batch_id)) {
        batchId = raw.batch_id;
      } else if (raw.batch) {
        const bq = String(raw.batch).trim().toLowerCase();
        const found = batches!.find(
          (b) => b.name.toLowerCase() === bq || String(b.exam_year) === bq || b.name.toLowerCase().includes(bq)
        );
        if (found) batchId = found.id;
      }

      const studyGroup = normalizeStudyGroup(raw.study_group, defaults.study_group || "science");

      // Resolve unique student_code
      let studentCode = cleanText(raw.student_code);
      if (!studentCode || usedCodes.has(studentCode.toUpperCase())) {
        if (studentCode && usedCodes.has(studentCode.toUpperCase())) {
          warnings.push(`Row ${rowNum}: Duplicate student_code "${studentCode}" replaced with an auto-generated code.`);
        }
        let candidate = "";
        do {
          candidate = `STU-${currentYear}-${Math.floor(10000 + Math.random() * 90000)}`;
        } while (usedCodes.has(candidate.toUpperCase()));
        studentCode = candidate;
      }
      usedCodes.add(studentCode.toUpperCase());

      // Resolve roll safely (null if missing or collides)
      let rollNum: number | null = null;
      if (raw.roll !== null && raw.roll !== undefined && String(raw.roll).trim() !== "") {
        const parsedRoll = parseInt(String(raw.roll).trim(), 10);
        if (!isNaN(parsedRoll) && parsedRoll >= 1) {
          const rollKey = `${batchId}:${studyGroup}:${parsedRoll}`;
          if (usedRolls.has(rollKey)) {
            warnings.push(`Row ${rowNum} (${raw.full_name || studentCode}): Roll #${parsedRoll} already exists in this batch/group; left blank to assign later.`);
          } else {
            rollNum = parsedRoll;
            usedRolls.add(rollKey);
          }
        }
      }

      const fullName = cleanText(raw.full_name) || `Student ${studentCode}`;
      const academicSession = cleanText(raw.academic_session) || defaults.academic_session || "2025-2026";
      const sscGpa = cleanText(raw.ssc_gpa);
      const sscRoll = cleanText(raw.ssc_roll);
      const sscReg = cleanText(raw.ssc_registration);
      const mainSubject = cleanText(raw.main_subject);
      const optionalSubject = cleanText(raw.optional_subject);
      const notifWhatsapp = cleanText(raw.notification_whatsapp) || "";
      const notifEmail = cleanEmail(raw.notification_email) || "";
      const adminNotes = cleanText(raw.notes) || "";

      const extendedData = {
        academic_session: academicSession,
        admission_date: normalizeOptionalDate(cleanText(raw.admission_date)),
        previous_institution: cleanText(raw.previous_institution),
        ssc_gpa: sscGpa,
        ssc_roll: sscRoll,
        ssc_registration: sscReg,
        main_subject: mainSubject,
        optional_subject: optionalSubject,
        notification_whatsapp: notifWhatsapp,
        notification_email: notifEmail,
        admin_notes: adminNotes,
      };

      recordsToInsert.push({
        student_code: studentCode,
        full_name: fullName,
        bangla_name: cleanText(raw.bangla_name),
        batch_id: batchId,
        study_group: studyGroup,
        roll: rollNum,
        section: cleanText(raw.section),
        status: normalizeStatus(raw.status),
        gender: normalizeBulkGenderValue(raw.gender, defaults.gender || "male"),
        religion: cleanText(raw.religion),
        date_of_birth: normalizeOptionalDate(cleanText(raw.date_of_birth)) || null,
        blood_group: cleanText(raw.blood_group),
        phone: cleanText(raw.phone),
        email: cleanEmail(raw.email),
        address: cleanText(raw.address),
        permanent_address: cleanText(raw.permanent_address),
        father_name: cleanText(raw.father_name),
        father_phone: cleanText(raw.father_phone),
        mother_name: cleanText(raw.mother_name),
        mother_phone: cleanText(raw.mother_phone),
        guardian_name: cleanText(raw.guardian_name),
        guardian_phone: cleanText(raw.guardian_phone),
        guardian_relation: cleanText(raw.guardian_relation),
        photo_url: cleanText(raw.photo_url),
        photo_key: cleanText(raw.photo_url),
        academic_session: academicSession,
        admission_date: normalizeOptionalDate(cleanText(raw.admission_date)) || null,
        previous_institution: cleanText(raw.previous_institution),
        ssc_gpa: sscGpa,
        ssc_roll: sscRoll,
        ssc_registration: sscReg,
        main_subject: mainSubject,
        optional_subject: optionalSubject,
        notes: JSON.stringify(extendedData),
        created_at: nowIso,
        updated_at: nowIso,
      });
    });

    // Insert in chunks of 100
    for (let i = 0; i < recordsToInsert.length; i += 100) {
      const chunk = recordsToInsert.slice(i, i + 100);
      const { error } = await privClient.from("students").insert(chunk);
      if (error) throw error;
    }

    revalidatePath("/admin/students");
    revalidatePath("/admin/students/list");
    revalidatePath("/admin/students/batches");
    revalidatePath("/admin/students/import-export");
    revalidatePath("/admin/students/id-generation");

    return {
      success: true,
      createdCount: recordsToInsert.length,
      warnings,
      message: `Successfully created ${recordsToInsert.length} student profile${recordsToInsert.length === 1 ? "" : "s"}. Missing details & photos can be updated anytime from the Student Directory.`,
    };
  } catch (err: unknown) {
    console.error("bulkCreateStudentsAction error:", err);
    return { error: extractErrorMessage(err, "Failed to bulk import student profiles") };
  }
}
