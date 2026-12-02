"use server";

import { revalidatePath } from "next/cache";
import { mainAdmin } from "@/lib/supabase/main-server";
import { privateAdmin } from "@/lib/supabase/private-server";
import { requireRole } from "@/lib/auth/current-user";
import { getStudents } from "@/features/students/queries";
import { getTeacherProfiles } from "@/features/staff/queries";
import {
  type WhatsAppSettings,
  type WhatsAppRecipient,
  type WhatsAppTarget,
  type WhatsAppTemplateItem,
  type WhatsAppBroadcastLog,
  defaultWhatsAppSettings,
  defaultWhatsAppTemplates,
  replaceWhatsAppVariables,
  normalizeWhatsAppNumber,
} from "./whatsapp-types";

const SETTINGS_KEY = "whatsapp_settings";
const TEMPLATES_KEY = "whatsapp_templates";
const LOGS_KEY = "whatsapp_broadcast_logs";

/**
 * Returns the client for site_settings.
 * site_settings lives on the MAIN database (mainAdmin).
 */
function getSettingsClient() {
  const main = mainAdmin();
  if (main) return main;
  return privateAdmin();
}

// ── SETTINGS ──

export async function getWhatsAppSettings(): Promise<WhatsAppSettings> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", SETTINGS_KEY)
        .maybeSingle();

      if (data?.value && typeof data.value === "object") {
        return { ...defaultWhatsAppSettings, ...data.value };
      }
    } catch {
      // fallback
    }
  }
  return defaultWhatsAppSettings;
}

export async function saveWhatsAppSettingsAction(formData: FormData) {
  try {
    await requireRole(["admin"]);
    const supabase = getSettingsClient();
    if (!supabase) return { success: false, error: "Database unavailable" };

    const service_url = ((formData.get("service_url") as string) || "").trim().replace(/\/+$/, "");
    const api_key = ((formData.get("api_key") as string) || "").trim();
    const enabled = formData.get("enabled") === "on" || formData.get("enabled") === "true";
    const notify_checkin = formData.get("notify_checkin") === "on" || formData.get("notify_checkin") === "true";
    const notify_checkout = formData.get("notify_checkout") === "on" || formData.get("notify_checkout") === "true";
    const notify_late = formData.get("notify_late") === "on" || formData.get("notify_late") === "true";
    const notify_absent = formData.get("notify_absent") === "on" || formData.get("notify_absent") === "true";

    const newSettings: WhatsAppSettings = {
      service_url,
      api_key,
      enabled,
      notify_checkin,
      notify_checkout,
      notify_late,
      notify_absent,
      country_code_prefix: "880",
    };

    const { error } = await supabase.from("site_settings").upsert({
      key: SETTINGS_KEY,
      value: newSettings,
      updated_at: new Date().toISOString(),
    });

    if (error) throw error;

    revalidatePath("/admin/communication/whatsapp");
    return { success: true, message: "WhatsApp settings saved successfully." };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to save settings." };
  }
}

// ── CONNECTION STATUS ──

export async function checkWhatsAppConnectionStatusAction(): Promise<{
  connected: boolean;
  status: string;
  auth_storage?: string | null;
  phone?: string | null;
  name?: string | null;
  error?: string;
}> {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return { connected: false, status: "NOT_CONFIGURED", error: "Render service URL not configured yet." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(`${settings.service_url}/status`, {
      method: "GET",
      headers: {
        "x-api-key": settings.api_key,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { connected: false, status: `HTTP_${res.status}`, error: `Server returned status ${res.status}` };
    }

    const data = await res.json();
    return {
      connected: Boolean(data.connected),
      status: data.status || (data.connected ? "connected" : "disconnected"),
      auth_storage: data.auth_storage || null,
      phone: data.phone || null,
      name: data.name || null,
    };
  } catch (err: any) {
    return { connected: false, status: "OFFLINE", error: err.message || "Could not reach Render WhatsApp service." };
  }
}

// ── TEMPLATES ──

export async function getWhatsAppTemplates(): Promise<WhatsAppTemplateItem[]> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", TEMPLATES_KEY)
        .maybeSingle();

      if (data?.value && Array.isArray(data.value) && data.value.length > 0) {
        return data.value as WhatsAppTemplateItem[];
      }
    } catch {
      // fallback
    }
  }
  return defaultWhatsAppTemplates;
}

export async function saveWhatsAppTemplateAction(template: WhatsAppTemplateItem) {
  try {
    await requireRole(["admin"]);
    const supabase = getSettingsClient();
    if (!supabase) return { success: false, error: "Database unavailable" };

    const current = await getWhatsAppTemplates();
    const existingIndex = current.findIndex((t) => t.id === template.id);

    let updated: WhatsAppTemplateItem[];
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = { ...template, isBuiltIn: false };
    } else {
      updated = [...current, { ...template, isBuiltIn: false }];
    }

    await supabase.from("site_settings").upsert({
      key: TEMPLATES_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    });

    revalidatePath("/admin/communication/whatsapp");
    return { success: true, message: "Template saved successfully." };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to save template." };
  }
}

// ── BROADCAST LOGS ──

export async function getWhatsAppBroadcastLogs(): Promise<WhatsAppBroadcastLog[]> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", LOGS_KEY)
        .maybeSingle();

      if (data?.value && Array.isArray(data.value)) {
        return data.value as WhatsAppBroadcastLog[];
      }
    } catch {
      // fallback
    }
  }
  return [];
}

async function appendWhatsAppBroadcastLog(log: WhatsAppBroadcastLog) {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const current = await getWhatsAppBroadcastLogs();
      const updated = [log, ...current].slice(0, 50);
      await supabase.from("site_settings").upsert({
        key: LOGS_KEY,
        value: updated,
        updated_at: new Date().toISOString(),
      });
    } catch {
      // non-critical
    }
  }
}

// ── RECIPIENT RESOLVER ──

export interface ResolveWhatsAppOptions {
  target: WhatsAppTarget;
  batchId?: string;
  studyGroup?: "all" | "science" | "business_studies" | "humanities";
  customNumbers?: string;
  excludedStudentIds?: string[];
}

export async function resolveWhatsAppRecipients(
  options: ResolveWhatsAppOptions
): Promise<WhatsAppRecipient[]> {
  const { target, batchId, studyGroup, customNumbers, excludedStudentIds = [] } = options;
  const excludedSet = new Set(excludedStudentIds.map((id) => id.toLowerCase().trim()));
  const recipients: WhatsAppRecipient[] = [];
  const seenNumbers = new Set<string>();

  // 1. Students / Guardians
  const needStudentsOrGuardians =
    target === "all" ||
    target === "students" ||
    target === "guardians" ||
    target === "batch" ||
    target === "science" ||
    target === "business_studies" ||
    target === "humanities";

  if (needStudentsOrGuardians) {
    const students = await getStudents();

    for (const s of students) {
      if (s.status !== "active") continue;

      // Group filter
      const desiredGroup =
        studyGroup && studyGroup !== "all"
          ? studyGroup
          : target === "science"
          ? "science"
          : target === "business_studies"
          ? "business_studies"
          : target === "humanities"
          ? "humanities"
          : null;

      if (desiredGroup && s.study_group !== desiredGroup) continue;

      // Batch filter
      if (batchId && batchId !== "all" && batchId !== "all_running") {
        if (s.batch_id !== batchId) continue;
      }

      // Checkbox exclusion
      if (excludedSet.has(s.id.toLowerCase()) || excludedSet.has(s.student_code.toLowerCase())) {
        continue;
      }

      if (target === "guardians") {
        // Preferred: Guardian Phone, then Father Phone, then Mother Phone, then Student's notification whatsapp
        const rawPhone = s.guardian_phone || s.father_phone || s.mother_phone || s.notification_whatsapp || s.phone;
        const clean = normalizeWhatsAppNumber(rawPhone);
        if (clean && !seenNumbers.has(clean)) {
          seenNumbers.add(clean);
          recipients.push({
            phone: rawPhone || clean,
            cleanPhone: clean,
            name: s.guardian_name || `Guardian of ${s.full_name}`,
            role: "guardian",
            studentId: s.id,
            studentCode: s.student_code,
            roll: s.roll,
            batchName: s.batch_name,
            studyGroup: s.study_group,
          });
        }
      } else {
        // Students: Preferred notification_whatsapp, then student phone
        const rawPhone = s.notification_whatsapp || s.phone || s.guardian_phone;
        const clean = normalizeWhatsAppNumber(rawPhone);
        if (clean && !seenNumbers.has(clean)) {
          seenNumbers.add(clean);
          recipients.push({
            phone: rawPhone || clean,
            cleanPhone: clean,
            name: s.full_name,
            role: "student",
            studentId: s.id,
            studentCode: s.student_code,
            roll: s.roll,
            batchName: s.batch_name,
            studyGroup: s.study_group,
          });
        }
      }
    }
  }

  // 2. Teachers / Staff
  if (target === "all" || target === "teachers") {
    const teachers = await getTeacherProfiles();
    for (const t of teachers) {
      const clean = normalizeWhatsAppNumber(t.phone);
      if (clean && !seenNumbers.has(clean)) {
        seenNumbers.add(clean);
        recipients.push({
          phone: t.phone || clean,
          cleanPhone: clean,
          name: t.full_name,
          role: "teacher",
        });
      }
    }
  }

  // 3. Custom Numbers
  if (customNumbers) {
    const lines = customNumbers.split(/[,\n;]+/).map((s) => s.trim()).filter(Boolean);
    for (const line of lines) {
      const clean = normalizeWhatsAppNumber(line);
      if (clean && !seenNumbers.has(clean)) {
        seenNumbers.add(clean);
        recipients.push({
          phone: line,
          cleanPhone: clean,
          name: `Custom (${clean})`,
          role: "custom",
        });
      }
    }
  }

  return recipients;
}

// ── SEND BROADCAST ACTION ──

export async function sendWhatsAppBroadcastAction(
  _prevState: any,
  formData: FormData
): Promise<{ success: boolean; message?: string; error?: string; count?: number }> {
  try {
    await requireRole(["admin"]);
    const settings = await getWhatsAppSettings();

    if (!settings.service_url) {
      return {
        success: false,
        error: "WhatsApp service URL is not configured. Please configure your Render service URL in Settings.",
      };
    }

    const message = ((formData.get("message") as string) || "").trim();
    if (!message) {
      return { success: false, error: "Message text cannot be empty." };
    }

    const target = (formData.get("target") as WhatsAppTarget) || "all";
    const batchId = (formData.get("batch_id") as string) || undefined;
    const studyGroup = (formData.get("study_group") as any) || undefined;
    const customNumbers = (formData.get("custom_numbers") as string) || undefined;

    const deselectedJson = (formData.get("deselected_student_ids") as string) || "[]";
    let excludedStudentIds: string[] = [];
    try {
      excludedStudentIds = JSON.parse(deselectedJson);
    } catch {}

    const recipients = await resolveWhatsAppRecipients({
      target,
      batchId,
      studyGroup,
      customNumbers,
      excludedStudentIds,
    });

    if (recipients.length === 0) {
      return { success: false, error: "No eligible recipients with valid phone numbers found." };
    }

    const numbersToSend = recipients.map((r) => r.cleanPhone);

    // Call Render Baileys microservice
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${settings.service_url}/send`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({
        numbers: numbersToSend,
        message,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      return { success: false, error: errJson.error || "Failed to dispatch message to WhatsApp service." };
    }

    // Log broadcast
    await appendWhatsAppBroadcastLog({
      id: `wplog_${Date.now()}`,
      timestamp: new Date().toISOString(),
      target,
      recipient_count: numbersToSend.length,
      message_preview: message.slice(0, 100),
      status: "sent",
      delivered_by: "Admin Dispatch",
    });

    revalidatePath("/admin/communication/whatsapp");
    return {
      success: true,
      count: numbersToSend.length,
      message: `Successfully dispatched WhatsApp broadcast to ${numbersToSend.length} recipients.`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "An unexpected error occurred while sending." };
  }
}

/**
 * Sends an instant single WhatsApp notification (e.g. for RFID attendance scans).
 * Runs without blocking the scanner.
 */
export async function sendInstantWhatsAppNotification(
  phone: string,
  message: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.enabled || !settings.service_url) {
      return { success: false, error: "WhatsApp notifications are disabled or unconfigured." };
    }

    const clean = normalizeWhatsAppNumber(phone);
    if (!clean) {
      return { success: false, error: "Invalid phone number." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const res = await fetch(`${settings.service_url}/send-instant`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({
        number: clean,
        message,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      return { success: false, error: errJson.error };
    }

    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Automatically triggers WhatsApp attendance alerts for check-in / departure events.
 * Designed to execute in the background so RFID scanner operations are not blocked.
 */
export async function sendAttendanceScanNotification(
  student: {
    full_name: string;
    student_code: string;
    roll?: number | string;
    phone?: string | null;
    guardian_phone?: string | null;
    father_phone?: string | null;
    mother_phone?: string | null;
    notes?: string | null;
  },
  event: "checkin" | "checkout",
  timeFormatted: string,
  dateFormatted: string,
  isLate: boolean = false
) {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.enabled || !settings.service_url) return;

    if (event === "checkin" && !settings.notify_checkin) return;
    if (event === "checkout" && !settings.notify_checkout) return;
    if (isLate && !settings.notify_late) return;

    // Resolve WhatsApp number: check notification_whatsapp in extended notes first, then fallbacks
    let notifPhone: string | null = null;
    if (student.notes && student.notes.startsWith("{")) {
      try {
        const ext = JSON.parse(student.notes);
        notifPhone = ext.notification_whatsapp || null;
      } catch {}
    }

    const rawTarget =
      notifPhone ||
      student.guardian_phone ||
      student.father_phone ||
      student.mother_phone ||
      student.phone;

    if (!rawTarget) return;

    const templates = await getWhatsAppTemplates();
    const targetCategory =
      event === "checkout"
        ? "attendance_checkout"
        : isLate
        ? "attendance_late"
        : "attendance_present";

    const tpl =
      templates.find((t) => t.category === targetCategory) ||
      defaultWhatsAppTemplates.find((t) => t.category === targetCategory);

    if (!tpl) return;

    const message = replaceWhatsAppVariables(tpl.templateText, {
      student_name: student.full_name,
      student_code: student.student_code,
      roll: student.roll,
      time: timeFormatted,
      date: dateFormatted,
      college_name: "Hedayet Rashida Memorial Degree College (HRMDC)",
    });

    await sendInstantWhatsAppNotification(rawTarget, message);
  } catch (err) {
    console.error("Attendance WhatsApp notification dispatch error:", err);
  }
}
