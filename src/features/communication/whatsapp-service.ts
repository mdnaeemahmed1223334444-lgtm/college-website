"use server";

import { revalidatePath } from "next/cache";
import { mainAdmin } from "@/lib/supabase/main-server";
import { privateAdmin } from "@/lib/supabase/private-server";
import { requireRole } from "@/lib/auth/current-user";
import { getStudents } from "@/features/students/queries";
import { getTeacherProfiles } from "@/features/staff/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { defaultHolidays } from "@/features/content/queries";
import {
  getDhakaDate,
  formatDhakaDate,
  formatDhakaTime,
  formatDhakaDayOfWeek,
} from "@/lib/utils/datetime";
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
const DAILY_ATT_NOTIFIED_KEY = "whatsapp_daily_att_notified";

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

export async function logoutWhatsAppAction(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  try {
    await requireRole(["admin"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return { success: false, error: "Render service URL is not configured." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    const res = await fetch(`${settings.service_url}/logout`, {
      method: "POST",
      headers: {
        "x-api-key": settings.api_key,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        error: data?.error || `Render returned status ${res.status}`,
      };
    }

    revalidatePath("/admin/communication/whatsapp");
    return {
      success: true,
      message: data?.message || "Logged out! Open Link Device (Scan QR) to pair a new phone number.",
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to log out WhatsApp." };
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
    const timeout = setTimeout(() => controller.abort(), 12000);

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

interface DailyAttNotifiedTracker {
  date: string;
  late: string[];
  absent: string[];
}

async function getDailyAttNotifiedTracker(targetDate: string): Promise<DailyAttNotifiedTracker> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", DAILY_ATT_NOTIFIED_KEY)
        .maybeSingle();

      if (data?.value && data.value.date === targetDate) {
        return {
          date: targetDate,
          late: Array.isArray(data.value.late) ? data.value.late : [],
          absent: Array.isArray(data.value.absent) ? data.value.absent : [],
        };
      }
    } catch {}
  }
  return { date: targetDate, late: [], absent: [] };
}

async function markDailyAttNotified(
  targetDate: string,
  newLateIds: string[],
  newAbsentIds: string[]
) {
  const supabase = getSettingsClient();
  if (!supabase || (newLateIds.length === 0 && newAbsentIds.length === 0)) return;
  try {
    const current = await getDailyAttNotifiedTracker(targetDate);
    const lateSet = new Set([...current.late, ...newLateIds]);
    const absentSet = new Set([...current.absent, ...newAbsentIds]);
    await supabase.from("site_settings").upsert({
      key: DAILY_ATT_NOTIFIED_KEY,
      value: {
        date: targetDate,
        late: Array.from(lateSet),
        absent: Array.from(absentSet),
      },
      updated_at: new Date().toISOString(),
    });
  } catch {}
}

function resolveStudentNotificationPhone(student: {
  phone?: string | null;
  guardian_phone?: string | null;
  father_phone?: string | null;
  mother_phone?: string | null;
  notes?: string | null;
}): string | null {
  let notifPhone: string | null = null;
  if (student.notes && student.notes.startsWith("{")) {
    try {
      const ext = JSON.parse(student.notes);
      notifPhone = ext.notification_whatsapp || null;
    } catch {}
  }
  const raw =
    notifPhone ||
    student.guardian_phone ||
    student.father_phone ||
    student.mother_phone ||
    student.phone;

  return normalizeWhatsAppNumber(raw);
}

/**
 * Automatically triggers WhatsApp attendance alerts for check-in / departure events.
 * Designed to execute in the background so RFID scanner operations are not blocked.
 */
export async function sendAttendanceScanNotification(
  student: {
    id?: string;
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

    if (event === "checkin" && !isLate && !settings.notify_checkin) return;
    if (event === "checkin" && isLate && !settings.notify_late) return;
    if (event === "checkout" && !settings.notify_checkout) return;

    const cleanTarget = resolveStudentNotificationPhone(student);
    if (!cleanTarget) return;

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

    const result = await sendInstantWhatsAppNotification(cleanTarget, message);
    if (result.success && event === "checkin" && isLate && student.id) {
      await markDailyAttNotified(getDhakaDate(), [student.id], []);
    }
  } catch (err) {
    console.error("Attendance WhatsApp notification dispatch error:", err);
  }
}

export interface PersonalizedWhatsAppAlert {
  student_id: string;
  student_code: string;
  student_name: string;
  roll?: number;
  type: "late" | "absent";
  number: string;
  message: string;
}

export interface DailyAttendanceNotifyResult {
  success: boolean;
  date: string;
  formatted_date: string;
  day_of_week: string;
  skipped: boolean;
  is_holiday: boolean;
  reason?: string;
  stats: {
    total_active_students: number;
    present_count: number;
    late_count: number;
    absent_count: number;
    late_alerts_queued: number;
    absent_alerts_queued: number;
    already_notified_skipped: number;
    missing_phone_skipped: number;
  };
  messages?: PersonalizedWhatsAppAlert[];
  error?: string;
}

/**
 * Checks today's attendance across all active students, skips holidays & weekly off-days,
 * and prepares or dispatches WhatsApp messages for Late and Absent students.
 */
export async function runDailyAttendanceNotificationCheck(options?: {
  date?: string;
  dryRun?: boolean;
  force?: boolean;
  ignoreHoliday?: boolean;
  prepareOnly?: boolean;
}): Promise<DailyAttendanceNotifyResult> {
  const targetDate = options?.date || getDhakaDate();
  const formattedDate = formatDhakaDate(targetDate);
  const dayOfWeek = formatDhakaDayOfWeek(targetDate);
  const dryRun = Boolean(options?.dryRun);
  const force = Boolean(options?.force);
  const ignoreHoliday = Boolean(options?.ignoreHoliday);
  const prepareOnly = Boolean(options?.prepareOnly);

  const emptyStats = {
    total_active_students: 0,
    present_count: 0,
    late_count: 0,
    absent_count: 0,
    late_alerts_queued: 0,
    absent_alerts_queued: 0,
    already_notified_skipped: 0,
    missing_phone_skipped: 0,
  };

  try {
    const [attSettings, waSettings, templates] = await Promise.all([
      getAttendanceTimeSettings(),
      getWhatsAppSettings(),
      getWhatsAppTemplates(),
    ]);

    if (!waSettings.enabled) {
      return {
        success: false,
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: false,
        reason: "WhatsApp notifications are disabled in settings.",
        stats: emptyStats,
      };
    }

    // 1. Check Weekly Off Days (e.g. Friday, Saturday)
    if (!ignoreHoliday && attSettings.weekly_off_days.includes(dayOfWeek)) {
      return {
        success: true,
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: true,
        reason: `Skipped: Today (${dayOfWeek}) is a weekly off-day.`,
        stats: emptyStats,
      };
    }

    // 2. Check Holidays table on MAIN Supabase (with defaultHolidays fallback)
    if (!ignoreHoliday) {
      const mainClient = mainAdmin();
      let holidayMatch: { title: string; type?: string } | null = null;

      if (mainClient) {
        const { data: holData, error: holErr } = await mainClient
          .from("holidays")
          .select("id, title, start_date, end_date, type")
          .lte("start_date", targetDate)
          .gte("end_date", targetDate)
          .limit(1)
          .maybeSingle();

        if (!holErr && holData) {
          holidayMatch = { title: holData.title, type: holData.type };
        } else if (holErr) {
          const fallbackHol = defaultHolidays.find(
            (h) => h.start_date <= targetDate && h.end_date >= targetDate
          );
          if (fallbackHol) holidayMatch = { title: fallbackHol.title, type: fallbackHol.type };
        }
      } else {
        const fallbackHol = defaultHolidays.find(
          (h) => h.start_date <= targetDate && h.end_date >= targetDate
        );
        if (fallbackHol) holidayMatch = { title: fallbackHol.title, type: fallbackHol.type };
      }

      if (holidayMatch) {
        return {
          success: true,
          date: targetDate,
          formatted_date: formattedDate,
          day_of_week: dayOfWeek,
          skipped: true,
          is_holiday: true,
          reason: `Skipped: Today (${formattedDate}) is a holiday — ${holidayMatch.title}.`,
          stats: emptyStats,
        };
      }
    }

    // 3. Fetch Active Students & Today's Attendance from PRIVATE Supabase
    const privClient = privateAdmin();
    if (!privClient) {
      return {
        success: false,
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: false,
        error: "Private database connection unavailable.",
        stats: emptyStats,
      };
    }

    const [{ data: studentsData, error: stdErr }, { data: attData, error: attErr }, tracker] =
      await Promise.all([
        privClient
          .from("students")
          .select("id, student_code, full_name, roll, status, phone, guardian_phone, father_phone, mother_phone, notes")
          .eq("status", "active"),
        privClient
          .from("student_attendance")
          .select("student_id, status, in_time")
          .eq("date", targetDate),
        getDailyAttNotifiedTracker(targetDate),
      ]);

    if (stdErr) throw stdErr;
    if (attErr) throw attErr;

    const students = studentsData || [];
    const attMap = new Map<string, { status: string; in_time?: string | null }>();
    for (const row of attData || []) {
      if (!attMap.has(row.student_id)) {
        attMap.set(row.student_id, { status: row.status, in_time: row.in_time });
      }
    }

    const lateTemplate =
      templates.find((t) => t.category === "attendance_late") ||
      defaultWhatsAppTemplates.find((t) => t.category === "attendance_late")!;
    const absentTemplate =
      templates.find((t) => t.category === "attendance_absent") ||
      defaultWhatsAppTemplates.find((t) => t.category === "attendance_absent")!;

    const alreadyLateSet = new Set(tracker.late);
    const alreadyAbsentSet = new Set(tracker.absent);

    const alerts: PersonalizedWhatsAppAlert[] = [];
    const newLateIds: string[] = [];
    const newAbsentIds: string[] = [];

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let alreadyNotifiedSkipped = 0;
    let missingPhoneSkipped = 0;

    for (const s of students) {
      const rec = attMap.get(s.id);
      const status = rec?.status;

      if (status === "present" || status === "leave") {
        presentCount++;
        continue;
      }

      const isLate = status === "late";
      if (isLate) {
        lateCount++;
        if (waSettings.notify_late === false) continue;
        if (!force && alreadyLateSet.has(s.id)) {
          alreadyNotifiedSkipped++;
          continue;
        }
      } else {
        absentCount++;
        if (waSettings.notify_absent === false) continue;
        if (!force && alreadyAbsentSet.has(s.id)) {
          alreadyNotifiedSkipped++;
          continue;
        }
      }

      const targetNumber = resolveStudentNotificationPhone(s);
      if (!targetNumber) {
        missingPhoneSkipped++;
        continue;
      }

      const tpl = isLate ? lateTemplate : absentTemplate;
      const message = replaceWhatsAppVariables(tpl.templateText, {
        student_name: s.full_name,
        student_code: s.student_code,
        roll: s.roll,
        time: isLate && rec?.in_time ? formatDhakaTime(rec.in_time) : "",
        date: formattedDate,
        college_name: "Hedayet Rashida Memorial Degree College (HRMDC)",
      });

      alerts.push({
        student_id: s.id,
        student_code: s.student_code,
        student_name: s.full_name,
        roll: s.roll,
        type: isLate ? "late" : "absent",
        number: targetNumber,
        message,
      });

      if (isLate) newLateIds.push(s.id);
      else newAbsentIds.push(s.id);
    }

    const stats = {
      total_active_students: students.length,
      present_count: presentCount,
      late_count: lateCount,
      absent_count: absentCount,
      late_alerts_queued: newLateIds.length,
      absent_alerts_queued: newAbsentIds.length,
      already_notified_skipped: alreadyNotifiedSkipped,
      missing_phone_skipped: missingPhoneSkipped,
    };

    // If prepareOnly is true (called by Render /check-attendance), mark notified & return messages
    if (prepareOnly) {
      if (!dryRun && alerts.length > 0) {
        await markDailyAttNotified(targetDate, newLateIds, newAbsentIds);
        await appendWhatsAppBroadcastLog({
          id: `wpatt_${Date.now()}`,
          timestamp: new Date().toISOString(),
          target: "guardians",
          recipient_count: alerts.length,
          message_preview: `Daily Attendance Alerts (${newLateIds.length} Late, ${newAbsentIds.length} Absent) for ${formattedDate}`,
          status: "sent",
          delivered_by: "Auto Cron Check",
        });
      }
      return {
        success: true,
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: false,
        is_holiday: false,
        stats,
        messages: alerts,
      };
    }

    // If not prepareOnly & not dryRun, push personalized messages to Render /send-personalized
    if (!dryRun && alerts.length > 0) {
      if (!waSettings.service_url) {
        return {
          success: false,
          date: targetDate,
          formatted_date: formattedDate,
          day_of_week: dayOfWeek,
          skipped: false,
          is_holiday: false,
          error: "Render WhatsApp service URL is not configured.",
          stats,
        };
      }

      // Trigger Render warmup/login first so session is ready if container was idle
      await fetch(`${waSettings.service_url}/login?wait=20`, {
        method: "GET",
      }).catch(() => {});

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const res = await fetch(`${waSettings.service_url}/send-personalized`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": waSettings.api_key,
        },
        body: JSON.stringify({ messages: alerts }),
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
        return {
          success: false,
          date: targetDate,
          formatted_date: formattedDate,
          day_of_week: dayOfWeek,
          skipped: false,
          is_holiday: false,
          error: errJson.error || "Render WhatsApp service rejected personalized dispatch.",
          stats,
        };
      }

      await markDailyAttNotified(targetDate, newLateIds, newAbsentIds);
      await appendWhatsAppBroadcastLog({
        id: `wpatt_${Date.now()}`,
        timestamp: new Date().toISOString(),
        target: "guardians",
        recipient_count: alerts.length,
        message_preview: `Daily Attendance Alerts (${newLateIds.length} Late, ${newAbsentIds.length} Absent) for ${formattedDate}`,
        status: "sent",
        delivered_by: "Daily Attendance Trigger",
      });
    }

    return {
      success: true,
      date: targetDate,
      formatted_date: formattedDate,
      day_of_week: dayOfWeek,
      skipped: false,
      is_holiday: false,
      stats,
      messages: dryRun ? alerts : undefined,
    };
  } catch (err: any) {
    console.error("runDailyAttendanceNotificationCheck error:", err);
    return {
      success: false,
      date: targetDate,
      formatted_date: formattedDate,
      day_of_week: dayOfWeek,
      skipped: false,
      is_holiday: false,
      error: err.message || "Daily attendance check failed.",
      stats: emptyStats,
    };
  }
}

/**
 * Admin UI action to preview or send today's Late & Absent WhatsApp alerts immediately.
 */
export async function triggerDailyAttendanceAlertsAction(
  dryRun: boolean = false,
  force: boolean = false
): Promise<DailyAttendanceNotifyResult> {
  await requireRole(["admin"]);
  const result = await runDailyAttendanceNotificationCheck({
    dryRun,
    force,
    prepareOnly: false,
  });
  revalidatePath("/admin/communication/whatsapp");
  return result;
}
