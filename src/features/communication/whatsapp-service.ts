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
  type GuideTeacherAssignment,
  type WhatsAppSessionRecord,
  type WhatsAppSafetyStats,
  DEFAULT_COLLEGE_SESSION_ID,
  makeTeacherSessionId,
  defaultWhatsAppSettings,
  defaultWhatsAppTemplates,
  replaceWhatsAppVariables,
  normalizeWhatsAppNumber,
} from "./whatsapp-types";

const SETTINGS_KEY = "whatsapp_settings";
const TEMPLATES_KEY = "whatsapp_templates";
const LOGS_KEY = "whatsapp_broadcast_logs";
const DAILY_ATT_NOTIFIED_KEY = "whatsapp_daily_att_notified";
const GUIDE_ASSIGNMENTS_KEY = "whatsapp_guide_assignments";
const SESSIONS_REGISTRY_KEY = "whatsapp_sessions_registry";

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
  safety?: WhatsAppSafetyStats | null;
  error?: string;
}> {
  try {
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return { connected: false, status: "NOT_CONFIGURED", error: "Render service URL not configured yet." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(
      `${settings.service_url}/status?session=${encodeURIComponent(DEFAULT_COLLEGE_SESSION_ID)}`,
      {
        method: "GET",
        headers: {
          "x-api-key": settings.api_key,
        },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return { connected: false, status: `HTTP_${res.status}`, error: `Server returned status ${res.status}` };
    }

    const data = await res.json();
    await upsertWhatsAppSessionRegistryRecord({
      session_id: data.session_id || DEFAULT_COLLEGE_SESSION_ID,
      owner_type: "college",
      phone: data.phone || null,
      connected: Boolean(data.connected),
      status: data.status || (data.connected ? "connected" : "disconnected"),
      last_synced_at: new Date().toISOString(),
    });

    return {
      connected: Boolean(data.connected),
      status: data.status || (data.connected ? "connected" : "disconnected"),
      auth_storage: data.auth_storage || null,
      phone: data.phone || null,
      name: data.name || null,
      safety: data.safety || null,
    };
  } catch (err: any) {
    const isAbort = err?.name === "AbortError";
    return {
      connected: false,
      status: "OFFLINE",
      error: isAbort
        ? "WhatsApp server on Render is waking up — please wait a few seconds and try again."
        : err.message || "Could not reach Render WhatsApp service.",
    };
  }
}

export async function logoutWhatsAppAction(): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  await requireRole(["admin"]);
  return logoutWhatsAppSessionAction(DEFAULT_COLLEGE_SESSION_ID);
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

      // Strictly use Notification Contacts (notification_whatsapp) only — never fall back to parent/guardian/personal phone
      const rawPhone = s.notification_whatsapp?.trim() || null;
      const clean = normalizeWhatsAppNumber(rawPhone);
      if (clean && !seenNumbers.has(clean)) {
        seenNumbers.add(clean);
        recipients.push({
          phone: rawPhone || clean,
          cleanPhone: clean,
          name:
            target === "guardians"
              ? s.guardian_name || `Guardian of ${s.full_name}`
              : s.full_name,
          role: target === "guardians" ? "guardian" : "student",
          studentId: s.id,
          studentCode: s.student_code,
          roll: s.roll ?? undefined,
          batchName: s.batch_name,
          studyGroup: s.study_group,
        });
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

/**
 * Ensures bulk WhatsApp broadcasts are never byte-for-byte identical across recipients
 * (sending identical text to dozens of numbers is a top WhatsApp spam-filter trigger).
 * If the message doesn't already include the student's code or name, appends a clean official Ref footer.
 */
function ensureUniqueBroadcastMessage(
  renderedText: string,
  meta: {
    totalRecipients: number;
    index: number;
    name?: string;
    studentCode?: string;
    roll?: number | string;
    dateFormatted: string;
  }
): string {
  if (meta.totalRecipients <= 1) return renderedText;
  const lower = renderedText.toLowerCase();
  const hasCode = Boolean(meta.studentCode && lower.includes(meta.studentCode.toLowerCase()));
  const hasName = Boolean(meta.name && meta.name.length >= 4 && lower.includes(meta.name.toLowerCase()));
  if (hasCode || hasName) return renderedText;

  const refParts: string[] = [];
  if (meta.studentCode) refParts.push(meta.studentCode);
  if (meta.roll !== undefined && meta.roll !== null && String(meta.roll).trim() !== "") {
    refParts.push(`Roll ${meta.roll}`);
  }
  if (refParts.length === 0 && meta.name) {
    refParts.push(meta.name);
  }
  const refLabel =
    refParts.length > 0
      ? refParts.join(" • ")
      : `Notice #${meta.index + 1} (${meta.dateFormatted})`;

  return `${renderedText.trimEnd()}\n\n_Ref: HRMDC • ${refLabel}_`;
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
    const senderMode = ((formData.get("sender_mode") as string) || "auto_guide").trim();
    const specificSessionId = ((formData.get("specific_session_id") as string) || "").trim();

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
      return {
        success: false,
        error:
          target === "teachers" || target === "custom"
            ? "No eligible recipients with valid WhatsApp numbers found."
            : "No eligible recipients with a valid Notification WhatsApp contact found.",
      };
    }

    // Build student -> Guide Teacher session map when auto_guide routing is selected
    const studentSessionMap = new Map<string, string>();
    if (senderMode === "auto_guide") {
      const assignments = await getGuideTeacherAssignments();
      for (const a of assignments) {
        for (const sid of a.student_ids || []) {
          studentSessionMap.set(sid, a.session_id);
        }
      }
    }

    const todayFormatted = formatDhakaDate(getDhakaDate());
    let guideRoutedCount = 0;
    let mainRoutedCount = 0;

    const personalizedMessages = recipients.map((r, idx) => {
      let chosenSessionId = DEFAULT_COLLEGE_SESSION_ID;
      let isStrictSession = false;

      if (senderMode === "specific_session" && specificSessionId) {
        chosenSessionId = specificSessionId;
        isStrictSession = true;
      } else if (senderMode === "auto_guide" && r.studentId) {
        // Send from assigned Guide Teacher's WhatsApp; if no Guide Teacher is assigned,
        // send from the Main College WhatsApp (and also allow Render fallback if teacher is unlinked).
        const assignedSession = studentSessionMap.get(r.studentId);
        if (assignedSession) {
          chosenSessionId = assignedSession;
          guideRoutedCount++;
        } else {
          chosenSessionId = DEFAULT_COLLEGE_SESSION_ID;
          mainRoutedCount++;
        }
      } else {
        mainRoutedCount++;
      }

      const rawRendered = replaceWhatsAppVariables(message, {
        student_name: r.name,
        roll: r.roll,
        student_code: r.studentCode,
        date: todayFormatted,
        college_name: "Hedayet Rashida Memorial Degree College (HRMDC)",
      });

      const finalMsg = ensureUniqueBroadcastMessage(rawRendered, {
        totalRecipients: recipients.length,
        index: idx,
        name: r.name,
        studentCode: r.studentCode,
        roll: r.roll,
        dateFormatted: todayFormatted,
      });

      return {
        number: r.cleanPhone,
        message: finalMsg,
        session_id: chosenSessionId,
        strict_session: isStrictSession,
        student_name: r.name,
      };
    });

    // Call Render Baileys microservice (/send-personalized routes each student via their Guide Teacher's WA
    // or falls back to the Main College WhatsApp when no Guide Teacher is assigned or linked)
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    const res = await fetch(`${settings.service_url}/send-personalized`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({
        messages: personalizedMessages,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      return { success: false, error: errJson.error || "Failed to dispatch message to WhatsApp service." };
    }

    const usedSessions = new Set(personalizedMessages.map((m) => m.session_id));
    const routingSummary =
      senderMode === "auto_guide"
        ? guideRoutedCount > 0 && mainRoutedCount > 0
          ? `${guideRoutedCount} via Guide Teacher(s), ${mainRoutedCount} via Main College WhatsApp`
          : guideRoutedCount > 0
          ? `${guideRoutedCount} via Guide Teacher(s)`
          : `${mainRoutedCount} via Main College WhatsApp`
        : senderMode === "specific_session" && specificSessionId
        ? `Session: ${specificSessionId}`
        : "Main College WhatsApp";

    // Log broadcast
    await appendWhatsAppBroadcastLog({
      id: `wplog_${Date.now()}`,
      timestamp: new Date().toISOString(),
      target,
      recipient_count: personalizedMessages.length,
      message_preview: message.slice(0, 100),
      status: "sent",
      delivered_by:
        senderMode === "auto_guide"
          ? `Auto Routing (${routingSummary})`
          : routingSummary,
    });

    revalidatePath("/admin/communication/whatsapp");
    return {
      success: true,
      count: personalizedMessages.length,
      message: `Successfully dispatched WhatsApp broadcast to ${personalizedMessages.length} recipient(s) (${routingSummary} across ${usedSessions.size} session${usedSessions.size === 1 ? "" : "s"}).`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "An unexpected error occurred while sending." };
  }
}

/**
 * WhatsApp automated attendance alerts are temporarily paused in favor of Email alerts.
 * Flip this flag back to `false` whenever WhatsApp attendance alerts should resume.
 */
const WHATSAPP_ATTENDANCE_PAUSED = true;

/**
 * Sends an instant single WhatsApp notification (e.g. for RFID attendance scans).
 * Supports `sessionId` to deliver from the student's Guide Teacher's WhatsApp (with auto-fallback).
 */
export async function sendInstantWhatsAppNotification(
  phone: string,
  message: string,
  sessionId?: string,
  studentName?: string
): Promise<{ success: boolean; used_session_id?: string; error?: string }> {
  if (WHATSAPP_ATTENDANCE_PAUSED) {
    return { success: false, error: "WhatsApp notifications are currently turned off (Email mode active)." };
  }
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
    const timeout = setTimeout(() => controller.abort(), 25000);

    const res = await fetch(`${settings.service_url}/send-instant`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({
        number: clean,
        message,
        session_id: sessionId || DEFAULT_COLLEGE_SESSION_ID,
        strict_session: false,
        student_name: studentName,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      return { success: false, error: errJson.error };
    }

    const data = await res.json().catch(() => ({}));
    return { success: true, used_session_id: data.used_session_id };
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
  notification_whatsapp?: string | null;
  phone?: string | null;
  guardian_phone?: string | null;
  father_phone?: string | null;
  mother_phone?: string | null;
  notes?: string | null;
}): string | null {
  let notifPhone: string | null = student.notification_whatsapp?.trim() || null;
  if (!notifPhone && student.notes && student.notes.startsWith("{")) {
    try {
      const ext = JSON.parse(student.notes);
      if (typeof ext.notification_whatsapp === "string" && ext.notification_whatsapp.trim()) {
        notifPhone = ext.notification_whatsapp.trim();
      }
    } catch {}
  }

  // Strictly send ONLY to Notification Contacts — never fall back to parent/guardian/personal phone
  return normalizeWhatsAppNumber(notifPhone);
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
    notification_whatsapp?: string | null;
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
  if (WHATSAPP_ATTENDANCE_PAUSED) return;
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

    // Route through the student's assigned Guide Teacher WhatsApp if assigned;
    // if no Guide Teacher is assigned (or teacher isn't linked), send from Main College WhatsApp
    let targetSessionId = DEFAULT_COLLEGE_SESSION_ID;
    if (student.id) {
      const guide = await getGuideTeacherForStudent(student.id);
      if (guide?.session_id) {
        targetSessionId = guide.session_id;
      }
    }

    const result = await sendInstantWhatsAppNotification(
      cleanTarget,
      message,
      targetSessionId,
      student.full_name
    );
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
  session_id?: string;
  strict_session?: boolean;
  guide_teacher_name?: string;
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
    if (WHATSAPP_ATTENDANCE_PAUSED) {
      return {
        success: true,
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: false,
        reason: "WhatsApp attendance alerts are currently turned off (Email notifications are active instead).",
        stats: emptyStats,
      };
    }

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

    const [{ data: studentsData, error: stdErr }, { data: attData, error: attErr }, tracker, guideAssignments] =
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
        getGuideTeacherAssignments(),
      ]);

    if (stdErr) throw stdErr;
    if (attErr) throw attErr;

    const studentGuideMap = new Map<string, GuideTeacherAssignment>();
    for (const ga of guideAssignments) {
      for (const sid of ga.student_ids || []) {
        studentGuideMap.set(sid, ga);
      }
    }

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

      const assignedGuide = studentGuideMap.get(s.id);
      const hasAssignedGuide = Boolean(assignedGuide?.session_id);

      alerts.push({
        student_id: s.id,
        student_code: s.student_code,
        student_name: s.full_name,
        roll: s.roll,
        type: isLate ? "late" : "absent",
        number: targetNumber,
        message,
        session_id: hasAssignedGuide ? assignedGuide!.session_id : DEFAULT_COLLEGE_SESSION_ID,
        strict_session: false,
        guide_teacher_name: hasAssignedGuide
          ? assignedGuide!.teacher_name
          : "Main College WhatsApp",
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
      const timeout = setTimeout(() => controller.abort(), 25000);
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

// ============================================================================
// GUIDE TEACHER ASSIGNMENTS & MULTI-SESSION REGISTRY (SAVED IN SUPABASE)
// ============================================================================

export async function getGuideTeacherAssignments(): Promise<GuideTeacherAssignment[]> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", GUIDE_ASSIGNMENTS_KEY)
        .maybeSingle();

      if (data?.value && Array.isArray(data.value)) {
        return data.value as GuideTeacherAssignment[];
      }
    } catch {}
  }
  return [];
}

export async function getGuideTeacherForStudent(
  studentId: string
): Promise<GuideTeacherAssignment | null> {
  if (!studentId) return null;
  const all = await getGuideTeacherAssignments();
  return all.find((a) => Array.isArray(a.student_ids) && a.student_ids.includes(studentId)) || null;
}

export async function saveGuideTeacherAssignmentAction(input: {
  teacherId: string;
  teacherName: string;
  employeeId?: string;
  department?: string;
  studentIds: string[];
}): Promise<{ success: boolean; assignments?: GuideTeacherAssignment[]; message?: string; error?: string }> {
  try {
    await requireRole(["admin"]);
    const supabase = getSettingsClient();
    if (!supabase) return { success: false, error: "Database unavailable" };

    const cleanStudentIds = Array.from(new Set((input.studentIds || []).filter(Boolean)));
    const assignedSet = new Set(cleanStudentIds);
    const sessionId = makeTeacherSessionId(input.teacherId);

    const existing = await getGuideTeacherAssignments();

    // Remove newly assigned students from any OTHER guide teacher so each student has 1 guide teacher
    const cleanedOthers: GuideTeacherAssignment[] = [];
    for (const item of existing) {
      if (item.teacher_id === input.teacherId) continue;
      const remaining = (item.student_ids || []).filter((sid) => !assignedSet.has(sid));
      if (remaining.length > 0) {
        cleanedOthers.push({ ...item, student_ids: remaining });
      }
    }

    const updated: GuideTeacherAssignment[] = [...cleanedOthers];
    if (cleanStudentIds.length > 0) {
      updated.push({
        teacher_id: input.teacherId,
        teacher_name: input.teacherName,
        employee_id: input.employeeId,
        department: input.department,
        session_id: sessionId,
        student_ids: cleanStudentIds,
        updated_at: new Date().toISOString(),
      });
    }

    const { error } = await supabase.from("site_settings").upsert({
      key: GUIDE_ASSIGNMENTS_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    });

    if (error) throw error;

    // Also ensure this teacher's session_id is registered in whatsapp_sessions_registry
    await upsertWhatsAppSessionRegistryRecord({
      session_id: sessionId,
      owner_type: "teacher",
      teacher_id: input.teacherId,
      teacher_name: input.teacherName,
      connected: false,
      last_synced_at: new Date().toISOString(),
    }, true);

    revalidatePath("/admin/communication/whatsapp");
    revalidatePath("/teacher/whatsapp");
    return {
      success: true,
      assignments: updated,
      message: `Saved ${cleanStudentIds.length} guided student(s) under ${input.teacherName}.`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to save guide teacher assignment." };
  }
}

export async function getWhatsAppSessionsRegistry(): Promise<WhatsAppSessionRecord[]> {
  const supabase = getSettingsClient();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", SESSIONS_REGISTRY_KEY)
        .maybeSingle();

      if (data?.value && Array.isArray(data.value)) {
        return data.value as WhatsAppSessionRecord[];
      }
    } catch {}
  }
  return [];
}

async function upsertWhatsAppSessionRegistryRecord(
  record: WhatsAppSessionRecord,
  preserveExistingConnectionState: boolean = false
) {
  const supabase = getSettingsClient();
  if (!supabase) return;
  try {
    const current = await getWhatsAppSessionsRegistry();
    const idx = current.findIndex((r) => r.session_id === record.session_id);
    const updated = [...current];
    if (idx >= 0) {
      updated[idx] = preserveExistingConnectionState
        ? {
            ...current[idx],
            teacher_id: record.teacher_id || current[idx].teacher_id,
            teacher_name: record.teacher_name || current[idx].teacher_name,
            last_synced_at: record.last_synced_at,
          }
        : {
            ...current[idx],
            ...record,
          };
    } else {
      updated.push(record);
    }

    await supabase.from("site_settings").upsert({
      key: SESSIONS_REGISTRY_KEY,
      value: updated,
      updated_at: new Date().toISOString(),
    });
  } catch {}
}

/**
 * Syncs live session statuses from Render `GET /sessions` into Supabase `whatsapp_sessions_registry`.
 */
export async function syncAllWhatsAppSessionsAction(): Promise<{
  success: boolean;
  sessions: WhatsAppSessionRecord[];
  error?: string;
}> {
  try {
    await requireRole(["admin", "teacher"]);
    const settings = await getWhatsAppSettings();
    const existingRegistry = await getWhatsAppSessionsRegistry();
    if (!settings.service_url) {
      return { success: false, sessions: existingRegistry, error: "Render service URL not configured." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${settings.service_url}/sessions`, {
      method: "GET",
      headers: { "x-api-key": settings.api_key },
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return { success: false, sessions: existingRegistry, error: `Render returned HTTP ${res.status}` };
    }

    const data = await res.json();
    const liveList: any[] = Array.isArray(data?.sessions) ? data.sessions : [];
    const nowIso = new Date().toISOString();

    const byId = new Map<string, WhatsAppSessionRecord>();
    for (const r of existingRegistry) {
      byId.set(r.session_id, r);
    }

    for (const live of liveList) {
      const prev = byId.get(live.session_id);
      byId.set(live.session_id, {
        session_id: live.session_id,
        owner_type: live.is_default ? "college" : prev?.owner_type || "teacher",
        teacher_id: prev?.teacher_id,
        teacher_name: prev?.teacher_name,
        phone: live.phone || null,
        connected: Boolean(live.connected),
        status: live.status || (live.connected ? "connected" : "disconnected"),
        last_synced_at: nowIso,
      });
    }

    const merged = Array.from(byId.values());
    const supabase = getSettingsClient();
    if (supabase) {
      await supabase.from("site_settings").upsert({
        key: SESSIONS_REGISTRY_KEY,
        value: merged,
        updated_at: nowIso,
      });
    }

    return { success: true, sessions: merged };
  } catch (err: any) {
    const existing = await getWhatsAppSessionsRegistry();
    return { success: false, sessions: existing, error: err.message || "Could not reach Render." };
  }
}

/**
 * Read-only session status check (`GET /status?session=<id>`).
 * Safe to poll while Pairing Code is waiting — never restarts or disturbs the Baileys socket!
 */
export async function checkWhatsAppSessionStatusAction(
  sessionId: string,
  meta?: {
    owner_type?: "college" | "teacher";
    teacher_id?: string;
    teacher_name?: string;
  }
): Promise<{
  success: boolean;
  session_id: string;
  connected: boolean;
  status: string;
  phone?: string | null;
  name?: string | null;
  pairing_code?: string | null;
  auth_storage?: string | null;
  error?: string;
}> {
  const cleanSession = (sessionId || DEFAULT_COLLEGE_SESSION_ID).trim();
  try {
    await requireRole(["admin", "teacher"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: "NOT_CONFIGURED",
        error: "Render WhatsApp service URL is not configured yet.",
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(
      `${settings.service_url}/status?session=${encodeURIComponent(cleanSession)}`,
      {
        method: "GET",
        headers: { "x-api-key": settings.api_key },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: `HTTP_${res.status}`,
        error: `WhatsApp server returned HTTP ${res.status}`,
      };
    }

    const data = await res.json();

    if (data.connected) {
      await upsertWhatsAppSessionRegistryRecord({
        session_id: data.session_id || cleanSession,
        owner_type:
          meta?.owner_type || (cleanSession === DEFAULT_COLLEGE_SESSION_ID ? "college" : "teacher"),
        teacher_id: meta?.teacher_id,
        teacher_name: meta?.teacher_name,
        phone: data.phone || null,
        connected: true,
        status: data.status || "connected",
        last_synced_at: new Date().toISOString(),
      });
    }

    return {
      success: true,
      session_id: data.session_id || cleanSession,
      connected: Boolean(data.connected),
      status: data.status || "idle",
      phone: data.phone || null,
      name: data.name || null,
      pairing_code: data.pairing_code || null,
      auth_storage: data.auth_storage || null,
    };
  } catch (err: any) {
    const isAbort = err?.name === "AbortError";
    return {
      success: false,
      session_id: cleanSession,
      connected: false,
      status: "OFFLINE",
      error: isAbort
        ? "WhatsApp server on Render is waking up — please wait a few seconds and refresh."
        : err.message || "Could not reach WhatsApp server.",
    };
  }
}

/**
 * Fetches live QR code Data URL or connected status for a specific session (College or Guide Teacher).
 * Called directly from the Website UI (Teacher Portal & Admin Panel) so users scan QR in-site!
 */
export async function getWhatsAppSessionQrAction(
  sessionId: string,
  meta?: {
    owner_type?: "college" | "teacher";
    teacher_id?: string;
    teacher_name?: string;
  },
  forceQr: boolean = false
): Promise<{
  success: boolean;
  session_id: string;
  connected: boolean;
  status: string;
  phone?: string | null;
  name?: string | null;
  qr_data_url?: string | null;
  auth_storage?: string | null;
  error?: string;
}> {
  const cleanSession = (sessionId || DEFAULT_COLLEGE_SESSION_ID).trim();
  try {
    await requireRole(["admin", "teacher"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: "NOT_CONFIGURED",
        error: "Render WhatsApp service URL is not configured yet. Ask the admin to set it in WhatsApp Settings.",
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 22000);
    const forceParam = forceQr ? "&force=1" : "";
    const res = await fetch(
      `${settings.service_url}/qr-data?session=${encodeURIComponent(cleanSession)}${forceParam}`,
      {
        method: "GET",
        headers: { "x-api-key": settings.api_key },
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    if (!res.ok) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: `HTTP_${res.status}`,
        error: `WhatsApp server returned HTTP ${res.status}`,
      };
    }

    const data = await res.json();

    // Persist session ID & latest connection status in Supabase
    await upsertWhatsAppSessionRegistryRecord({
      session_id: data.session_id || cleanSession,
      owner_type: meta?.owner_type || (cleanSession === DEFAULT_COLLEGE_SESSION_ID ? "college" : "teacher"),
      teacher_id: meta?.teacher_id,
      teacher_name: meta?.teacher_name,
      phone: data.phone || null,
      connected: Boolean(data.connected),
      status: data.status || "idle",
      last_synced_at: new Date().toISOString(),
    });

    return {
      success: true,
      session_id: data.session_id || cleanSession,
      connected: Boolean(data.connected),
      status: data.status || "idle",
      phone: data.phone || null,
      name: data.name || null,
      qr_data_url: data.qr_data_url || null,
      auth_storage: data.auth_storage || null,
    };
  } catch (err: any) {
    const isAbort = err?.name === "AbortError";
    return {
      success: false,
      session_id: cleanSession,
      connected: false,
      status: "OFFLINE",
      error: isAbort
        ? "WhatsApp server on Render is waking up — please click Refresh QR in a few seconds."
        : err.message || "Could not reach WhatsApp server (it may be waking up, please retry in a few seconds).",
    };
  }
}

/**
 * Requests an 8-character WhatsApp "Link with Phone Number" pairing code so teachers or admins
 * who only have ONE phone can log into WhatsApp without scanning a QR code!
 */
export async function requestWhatsAppPairingCodeAction(
  sessionId: string,
  phoneNumber: string,
  meta?: {
    owner_type?: "college" | "teacher";
    teacher_id?: string;
    teacher_name?: string;
  }
): Promise<{
  success: boolean;
  session_id: string;
  connected: boolean;
  status: string;
  pairing_code?: string | null;
  raw_code?: string | null;
  phone?: string | null;
  auth_storage?: string | null;
  error?: string;
}> {
  const cleanSession = (sessionId || DEFAULT_COLLEGE_SESSION_ID).trim();
  const normalizedPhone = normalizeWhatsAppNumber(phoneNumber);

  if (!normalizedPhone || normalizedPhone.length < 10) {
    return {
      success: false,
      session_id: cleanSession,
      connected: false,
      status: "INVALID_PHONE",
      error: "Please enter a valid WhatsApp phone number (e.g. 01712345678 or 8801712345678).",
    };
  }

  try {
    await requireRole(["admin", "teacher"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: "NOT_CONFIGURED",
        error: "Render WhatsApp service URL is not configured yet. Ask the admin to set it in WhatsApp Settings.",
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 32000);
    const res = await fetch(`${settings.service_url}/pair-code`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({
        session_id: cleanSession,
        phone: normalizedPhone,
      }),
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timeout);

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return {
        success: false,
        session_id: cleanSession,
        connected: false,
        status: `HTTP_${res.status}`,
        error:
          data?.error ||
          `WhatsApp server returned HTTP ${res.status}. Make sure the latest Render WhatsApp server is deployed.`,
      };
    }

    await upsertWhatsAppSessionRegistryRecord({
      session_id: data?.session_id || cleanSession,
      owner_type:
        meta?.owner_type || (cleanSession === DEFAULT_COLLEGE_SESSION_ID ? "college" : "teacher"),
      teacher_id: meta?.teacher_id,
      teacher_name: meta?.teacher_name,
      phone: data?.phone || null,
      connected: Boolean(data?.connected),
      status: data?.status || (data?.pairing_code ? "pairing_code_ready" : "idle"),
      last_synced_at: new Date().toISOString(),
    });

    return {
      success: true,
      session_id: data?.session_id || cleanSession,
      connected: Boolean(data?.connected),
      status: data?.status || "pairing code ready",
      pairing_code: data?.pairing_code || null,
      raw_code: data?.raw_code || null,
      phone: data?.phone || null,
      auth_storage: data?.auth_storage || null,
    };
  } catch (err: any) {
    return {
      success: false,
      session_id: cleanSession,
      connected: false,
      status: "OFFLINE",
      error:
        err.message ||
        "Could not reach WhatsApp server (Render may be waking up — please retry in a few seconds).",
    };
  }
}

/**
 * Logs out a specific WhatsApp session (Main College or a Guide Teacher) and clears its Supabase session.
 */
export async function logoutWhatsAppSessionAction(sessionId: string): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  const cleanSession = (sessionId || DEFAULT_COLLEGE_SESSION_ID).trim();
  try {
    await requireRole(["admin", "teacher"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return { success: false, error: "Render service URL is not configured." };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(
      `${settings.service_url}/logout?session=${encodeURIComponent(cleanSession)}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": settings.api_key,
        },
        body: JSON.stringify({ session_id: cleanSession }),
        signal: controller.signal,
        cache: "no-store",
      }
    );
    clearTimeout(timeout);

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      return { success: false, error: data?.error || `Server returned HTTP ${res.status}` };
    }

    await upsertWhatsAppSessionRegistryRecord({
      session_id: cleanSession,
      owner_type: cleanSession === DEFAULT_COLLEGE_SESSION_ID ? "college" : "teacher",
      phone: null,
      connected: false,
      status: "logged_out",
      last_synced_at: new Date().toISOString(),
    });

    revalidatePath("/admin/communication/whatsapp");
    revalidatePath("/teacher/whatsapp");
    return {
      success: true,
      message: data?.message || "WhatsApp session logged out successfully.",
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to log out session." };
  }
}

/**
 * Allows a Guide Teacher to send WhatsApp messages directly to their own assigned guided students
 * strictly from their own linked WhatsApp number.
 */
export async function sendTeacherGuidedWhatsAppAction(input: {
  teacherId: string;
  teacherName: string;
  studentIds: string[];
  message: string;
  recipientType?: "guardians" | "students";
}): Promise<{ success: boolean; count?: number; message?: string; error?: string }> {
  try {
    await requireRole(["teacher", "admin"]);
    const settings = await getWhatsAppSettings();
    if (!settings.service_url) {
      return { success: false, error: "WhatsApp server URL is not configured." };
    }

    const text = (input.message || "").trim();
    if (!text) return { success: false, error: "Please enter a message." };
    if (!input.studentIds || input.studentIds.length === 0) {
      return { success: false, error: "Please select at least one guided student." };
    }

    const sessionId = makeTeacherSessionId(input.teacherId);
    const students = await getStudents();
    const idSet = new Set(input.studentIds);
    const todayFormatted = formatDhakaDate(getDhakaDate());

    const messagesToSend: Array<{
      number: string;
      message: string;
      session_id: string;
      strict_session: boolean;
      student_name: string;
    }> = [];

    const matchedStudents = students.filter((s) => idSet.has(s.id));
    matchedStudents.forEach((s, idx) => {
      // Strictly send ONLY to Notification Contacts (notification_whatsapp)
      const rawPhone = s.notification_whatsapp?.trim() || null;
      const clean = normalizeWhatsAppNumber(rawPhone);
      if (!clean) return;

      const rendered = replaceWhatsAppVariables(text, {
        student_name: s.full_name,
        roll: s.roll ?? undefined,
        student_code: s.student_code,
        date: todayFormatted,
        college_name: "Hedayet Rashida Memorial Degree College (HRMDC)",
      });

      const finalMsg = ensureUniqueBroadcastMessage(rendered, {
        totalRecipients: matchedStudents.length,
        index: idx,
        name: s.full_name,
        studentCode: s.student_code,
        roll: s.roll ?? undefined,
        dateFormatted: todayFormatted,
      });

      messagesToSend.push({
        number: clean,
        message: finalMsg,
        session_id: sessionId,
        strict_session: true,
        student_name: s.full_name,
      });
    });

    if (messagesToSend.length === 0) {
      return {
        success: false,
        error: "None of the selected students have a valid Notification WhatsApp contact configured.",
      };
    }

    // Verify teacher's own WhatsApp is connected first
    const statusCheck = await fetch(
      `${settings.service_url}/status?session=${encodeURIComponent(sessionId)}`,
      {
        headers: { "x-api-key": settings.api_key },
        cache: "no-store",
      }
    ).then((r) => r.json()).catch(() => null);

    if (!statusCheck?.connected) {
      return {
        success: false,
        error: "Your WhatsApp is not connected yet. Please scan the QR code on this page first.",
      };
    }

    const res = await fetch(`${settings.service_url}/send-personalized`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": settings.api_key,
      },
      body: JSON.stringify({ messages: messagesToSend }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      return { success: false, error: errJson.error || "Failed to dispatch WhatsApp messages." };
    }

    await appendWhatsAppBroadcastLog({
      id: `wptch_${Date.now()}`,
      timestamp: new Date().toISOString(),
      target: "guardians",
      recipient_count: messagesToSend.length,
      message_preview: text.slice(0, 100),
      status: "sent",
      delivered_by: `Guide Teacher: ${input.teacherName}`,
    });

    return {
      success: true,
      count: messagesToSend.length,
      message: `Sent WhatsApp message from your number to ${messagesToSend.length} guided student(s).`,
    };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to send WhatsApp message." };
  }
}
