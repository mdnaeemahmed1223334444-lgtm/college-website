import "server-only";
import { sendBrevoEmail } from "@/lib/email/brevo";
import { getEmailSettingsAction } from "@/features/communication/email-actions";
import { getBrandingSettings } from "@/features/website/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { mainAdmin } from "@/lib/supabase/main-server";
import { privateAdmin } from "@/lib/supabase/private-server";
import { defaultHolidays } from "@/features/content/queries";
import {
  getDhakaDate,
  formatDhakaDate,
  formatDhakaDayOfWeek,
  formatDhakaTime,
} from "@/lib/utils/datetime";

const DAILY_EMAIL_TRACKER_KEY = "daily_attendance_email_notified_tracker";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AttendanceEmailStudent {
  id?: string;
  full_name: string;
  student_code: string;
  roll?: number | string | null;
  email?: string | null;
  notification_email?: string | null;
  notes?: string | null;
}

/**
 * Resolves the student's target email address for attendance notifications.
 * Priority: dedicated Notification Email -> student's primary Email.
 */
export function resolveStudentAttendanceEmail(student: AttendanceEmailStudent): string | null {
  let candidate = student.notification_email?.trim() || "";

  if (!candidate && student.notes && student.notes.startsWith("{")) {
    try {
      const ext = JSON.parse(student.notes);
      if (typeof ext.notification_email === "string" && ext.notification_email.trim()) {
        candidate = ext.notification_email.trim();
      }
    } catch {
      // ignore invalid JSON in notes
    }
  }

  if (!candidate && student.email?.trim()) {
    candidate = student.email.trim();
  }

  if (!candidate || !EMAIL_REGEX.test(candidate)) {
    return null;
  }

  return candidate;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildAttendanceEmailHtml(params: {
  collegeName: string;
  badgeText: string;
  badgeBg: string;
  badgeColor: string;
  headline: string;
  summaryLine: string;
  studentName: string;
  studentCode: string;
  roll?: number | string | null;
  dateFormatted: string;
  timeFormatted?: string;
  statusLabel: string;
  extraNote?: string;
}): string {
  const safeCollege = escapeHtml(params.collegeName);
  const safeStudent = escapeHtml(params.studentName);
  const safeCode = escapeHtml(params.studentCode);
  const safeRoll =
    params.roll !== undefined && params.roll !== null && String(params.roll).trim() !== ""
      ? `#${escapeHtml(String(params.roll))}`
      : "—";

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f4f6f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 24px rgba(15,23,42,0.06);">
          <tr>
            <td style="background:#101f32;padding:22px 26px;border-bottom:3px solid #c5a46d;">
              <div style="font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#dfc89f;">
                Attendance Notification
              </div>
              <div style="font-size:18px;font-weight:800;color:#ffffff;margin-top:4px;">
                ${safeCollege}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:26px;">
              <span style="display:inline-block;padding:5px 12px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:0.6px;text-transform:uppercase;background:${params.badgeBg};color:${params.badgeColor};">
                ${escapeHtml(params.badgeText)}
              </span>
              <h1 style="margin:14px 0 8px;font-size:20px;line-height:1.3;color:#0f172a;">
                ${escapeHtml(params.headline)}
              </h1>
              <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                ${escapeHtml(params.summaryLine)}
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;">
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:700;width:40%;">Student Name</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:700;">${safeStudent}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:700;">Student ID Code</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#1d4ed8;font-family:monospace;font-weight:700;">${safeCode}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:700;">Roll Number</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${safeRoll}</td>
                </tr>
                <tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:700;">Date</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-weight:600;">${escapeHtml(params.dateFormatted)}</td>
                </tr>
                ${
                  params.timeFormatted
                    ? `<tr>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;font-weight:700;">Time (BST)</td>
                  <td style="padding:12px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;font-family:monospace;font-weight:700;">${escapeHtml(params.timeFormatted)}</td>
                </tr>`
                    : ""
                }
                <tr>
                  <td style="padding:12px 16px;font-size:12px;color:#64748b;font-weight:700;">Attendance Status</td>
                  <td style="padding:12px 16px;font-size:13px;color:${params.badgeColor};font-weight:800;">${escapeHtml(params.statusLabel)}</td>
                </tr>
              </table>

              ${
                params.extraNote
                  ? `<p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#64748b;background:#fefce8;border:1px solid #fde68a;border-radius:10px;padding:10px 14px;">${escapeHtml(params.extraNote)}</p>`
                  : ""
              }
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:14px 26px;border-top:1px solid #e2e8f0;font-size:11px;color:#94a3b8;text-align:center;">
              This is an automated attendance email from ${safeCollege}. Please do not reply directly to this message.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Sends an attendance confirmation / departure email to the student via Brevo.
 * Runs cleanly in background via Next.js after() so gate scans stay instant.
 */
export async function sendAttendanceScanEmail(
  student: AttendanceEmailStudent,
  event: "checkin" | "checkout" | "manual",
  timeFormatted: string,
  dateFormatted: string,
  options?: {
    isLate?: boolean;
    isLeftEarly?: boolean;
    manualStatus?: "present" | "late" | "absent" | "leave";
    isTestMode?: boolean;
  }
): Promise<{ success: boolean; error?: string; skipped?: boolean }> {
  try {
    const [emailSettings, branding] = await Promise.all([
      getEmailSettingsAction(),
      getBrandingSettings(),
    ]);

    if (!emailSettings.enabled) {
      return { success: false, skipped: true, error: "Email notifications are disabled in settings." };
    }

    const recipientEmail = resolveStudentAttendanceEmail(student);
    if (!recipientEmail) {
      return { success: false, skipped: true, error: "No valid student email address configured." };
    }

    const collegeName =
      branding.collegeName || "Hedayet Rashida Memorial Degree College (HRMDC)";
    const testPrefix = options?.isTestMode ? "[TEST] " : "";

    let badgeText = "PRESENT";
    let badgeBg = "#dcfce7";
    let badgeColor = "#166534";
    let headline = "Attendance Recorded — Present";
    let summaryLine = `Dear ${student.full_name}, your campus gate check-in was recorded successfully on ${dateFormatted} at ${timeFormatted}.`;
    let statusLabel = "PRESENT";
    let subject = `${testPrefix}Attendance Confirmed: PRESENT (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
    let extraNote: string | undefined;

    if (event === "checkout") {
      if (options?.isLeftEarly) {
        badgeText = "LEFT EARLY";
        badgeBg = "#fef3c7";
        badgeColor = "#92400e";
        headline = "Early Campus Departure Recorded";
        summaryLine = `Dear ${student.full_name}, your departure from campus was logged at ${timeFormatted} on ${dateFormatted} before regular dismissal time.`;
        statusLabel = "LEFT EARLY";
        subject = `${testPrefix}Early Departure Notice (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
      } else {
        badgeText = "DEPARTED";
        badgeBg = "#dbeafe";
        badgeColor = "#1e40af";
        headline = "Campus Departure Recorded";
        summaryLine = `Dear ${student.full_name}, your campus check-out was recorded on ${dateFormatted} at ${timeFormatted}.`;
        statusLabel = "DEPARTED";
        subject = `${testPrefix}Campus Departure Recorded (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
      }
    } else if (event === "manual" && options?.manualStatus === "absent") {
      badgeText = "ABSENT";
      badgeBg = "#fee2e2";
      badgeColor = "#991b1b";
      headline = "Attendance Marked — Absent";
      summaryLine = `Dear ${student.full_name}, your attendance for ${dateFormatted} has been marked as Absent.`;
      statusLabel = "ABSENT";
      subject = `${testPrefix}Absence Notice (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
    } else if (event === "manual" && options?.manualStatus === "leave") {
      badgeText = "ON LEAVE";
      badgeBg = "#e0e7ff";
      badgeColor = "#3730a3";
      headline = "Attendance Marked — Approved Leave";
      summaryLine = `Dear ${student.full_name}, your attendance for ${dateFormatted} has been recorded as Leave.`;
      statusLabel = "LEAVE";
      subject = `${testPrefix}Leave Attendance Recorded (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
    } else if (options?.isLate || options?.manualStatus === "late") {
      badgeText = "LATE ARRIVAL";
      badgeBg = "#fef3c7";
      badgeColor = "#92400e";
      headline = "Attendance Recorded — Late Arrival";
      summaryLine = `Dear ${student.full_name}, your arrival was recorded as Late on ${dateFormatted} at ${timeFormatted}. Please try to arrive on time for upcoming classes.`;
      statusLabel = "LATE";
      subject = `${testPrefix}Late Attendance Notice (${dateFormatted}) — ${branding.shortName || "HRMDC"}`;
    }

    if (options?.isTestMode) {
      extraNote = "Note: Attendance Test Mode is currently ON. This email was generated during a live attendance test.";
    }

    const htmlContent = buildAttendanceEmailHtml({
      collegeName,
      badgeText,
      badgeBg,
      badgeColor,
      headline,
      summaryLine,
      studentName: student.full_name,
      studentCode: student.student_code,
      roll: student.roll,
      dateFormatted,
      timeFormatted: event === "manual" && options?.manualStatus === "absent" ? undefined : timeFormatted,
      statusLabel,
      extraNote,
    });

    const result = await sendBrevoEmail({
      to: [{ email: recipientEmail, name: student.full_name }],
      subject,
      htmlContent,
      senderName: emailSettings.sender_name || branding.shortName || "HRMDC",
      senderEmail: emailSettings.sender_email || undefined,
    });

    if (result.success && event === "checkin" && options?.isLate && student.id && !options?.isTestMode) {
      await markDailyEmailNotified(getDhakaDate(), [student.id], []);
    }

    return result;
  } catch (err: any) {
    console.error("sendAttendanceScanEmail error:", err);
    return { success: false, error: err?.message || "Failed to send attendance email" };
  }
}

interface DailyEmailTracker {
  date: string;
  late: string[];
  absent: string[];
}

async function getDailyEmailNotifiedTracker(targetDate: string): Promise<DailyEmailTracker> {
  const supabase = mainAdmin();
  if (supabase) {
    try {
      const { data } = await supabase
        .from("site_settings")
        .select("value")
        .eq("key", DAILY_EMAIL_TRACKER_KEY)
        .maybeSingle();

      if (data?.value && data.value.date === targetDate) {
        return {
          date: targetDate,
          late: Array.isArray(data.value.late) ? data.value.late : [],
          absent: Array.isArray(data.value.absent) ? data.value.absent : [],
        };
      }
    } catch {
      // ignore
    }
  }
  return { date: targetDate, late: [], absent: [] };
}

async function markDailyEmailNotified(
  targetDate: string,
  newLateIds: string[],
  newAbsentIds: string[]
) {
  const supabase = mainAdmin();
  if (!supabase || (newLateIds.length === 0 && newAbsentIds.length === 0)) return;
  try {
    const current = await getDailyEmailNotifiedTracker(targetDate);
    await supabase.from("site_settings").upsert({
      key: DAILY_EMAIL_TRACKER_KEY,
      value: {
        date: targetDate,
        late: Array.from(new Set([...current.late, ...newLateIds])),
        absent: Array.from(new Set([...current.absent, ...newAbsentIds])),
      },
      updated_at: new Date().toISOString(),
    });
  } catch {
    // ignore
  }
}

export interface DailyAttendanceEmailResult {
  success: boolean;
  channel: "email";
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
    late_emails_sent: number;
    absent_emails_sent: number;
    already_notified_skipped: number;
    missing_email_skipped: number;
    failed_count: number;
  };
  error?: string;
}

/**
 * Daily attendance check (Late & Absent) delivered via Email (Brevo) instead of WhatsApp.
 * Automatically skips weekly off-days and college holidays.
 */
export async function runDailyAttendanceEmailCheck(options?: {
  date?: string;
  dryRun?: boolean;
  force?: boolean;
  ignoreHoliday?: boolean;
}): Promise<DailyAttendanceEmailResult> {
  const targetDate = options?.date || getDhakaDate();
  const formattedDate = formatDhakaDate(targetDate);
  const dayOfWeek = formatDhakaDayOfWeek(targetDate);
  const dryRun = Boolean(options?.dryRun);
  const force = Boolean(options?.force);
  const ignoreHoliday = Boolean(options?.ignoreHoliday);

  const emptyStats = {
    total_active_students: 0,
    present_count: 0,
    late_count: 0,
    absent_count: 0,
    late_emails_sent: 0,
    absent_emails_sent: 0,
    already_notified_skipped: 0,
    missing_email_skipped: 0,
    failed_count: 0,
  };

  try {
    const [attSettings, emailSettings, branding] = await Promise.all([
      getAttendanceTimeSettings(),
      getEmailSettingsAction(),
      getBrandingSettings(),
    ]);

    if (!emailSettings.enabled) {
      return {
        success: false,
        channel: "email",
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: false,
        reason: "Email notifications are disabled in settings.",
        stats: emptyStats,
      };
    }

    if (!ignoreHoliday && attSettings.weekly_off_days.includes(dayOfWeek)) {
      return {
        success: true,
        channel: "email",
        date: targetDate,
        formatted_date: formattedDate,
        day_of_week: dayOfWeek,
        skipped: true,
        is_holiday: true,
        reason: `Skipped: Today (${dayOfWeek}) is a weekly off-day.`,
        stats: emptyStats,
      };
    }

    if (!ignoreHoliday) {
      const mainClient = mainAdmin();
      let holidayTitle: string | null = null;

      if (mainClient) {
        const { data: holData, error: holErr } = await mainClient
          .from("holidays")
          .select("id, title")
          .lte("start_date", targetDate)
          .gte("end_date", targetDate)
          .limit(1)
          .maybeSingle();

        if (!holErr && holData?.title) {
          holidayTitle = holData.title;
        } else if (holErr) {
          const fallbackHol = defaultHolidays.find(
            (h) => h.start_date <= targetDate && h.end_date >= targetDate
          );
          if (fallbackHol) holidayTitle = fallbackHol.title;
        }
      } else {
        const fallbackHol = defaultHolidays.find(
          (h) => h.start_date <= targetDate && h.end_date >= targetDate
        );
        if (fallbackHol) holidayTitle = fallbackHol.title;
      }

      if (holidayTitle) {
        return {
          success: true,
          channel: "email",
          date: targetDate,
          formatted_date: formattedDate,
          day_of_week: dayOfWeek,
          skipped: true,
          is_holiday: true,
          reason: `Skipped: Today (${formattedDate}) is a holiday — ${holidayTitle}.`,
          stats: emptyStats,
        };
      }
    }

    const privClient = privateAdmin();
    if (!privClient) {
      return {
        success: false,
        channel: "email",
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
          .select("id, student_code, full_name, roll, status, email, notes")
          .eq("status", "active"),
        privClient
          .from("student_attendance")
          .select("student_id, status, in_time")
          .eq("date", targetDate),
        getDailyEmailNotifiedTracker(targetDate),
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

    const alreadyLate = new Set(tracker.late);
    const alreadyAbsent = new Set(tracker.absent);
    const collegeName =
      branding.collegeName || "Hedayet Rashida Memorial Degree College (HRMDC)";
    const shortName = branding.shortName || "HRMDC";

    let presentCount = 0;
    let lateCount = 0;
    let absentCount = 0;
    let lateEmailsSent = 0;
    let absentEmailsSent = 0;
    let alreadyNotifiedSkipped = 0;
    let missingEmailSkipped = 0;
    let failedCount = 0;
    const newLateIds: string[] = [];
    const newAbsentIds: string[] = [];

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
        if (!force && alreadyLate.has(s.id)) {
          alreadyNotifiedSkipped++;
          continue;
        }
      } else {
        absentCount++;
        if (!force && alreadyAbsent.has(s.id)) {
          alreadyNotifiedSkipped++;
          continue;
        }
      }

      const targetEmail = resolveStudentAttendanceEmail(s);
      if (!targetEmail) {
        missingEmailSkipped++;
        continue;
      }

      if (dryRun) {
        if (isLate) lateEmailsSent++;
        else absentEmailsSent++;
        continue;
      }

      const inTime12 = isLate && rec?.in_time ? formatDhakaTime(rec.in_time) : undefined;
      const htmlContent = buildAttendanceEmailHtml({
        collegeName,
        badgeText: isLate ? "LATE ARRIVAL" : "ABSENT",
        badgeBg: isLate ? "#fef3c7" : "#fee2e2",
        badgeColor: isLate ? "#92400e" : "#991b1b",
        headline: isLate ? "Late Attendance Notice" : "Absence Notice",
        summaryLine: isLate
          ? `Dear ${s.full_name}, you were marked Late on ${formattedDate}${inTime12 ? ` (arrived at ${inTime12})` : ""}. Please arrive on time for classes.`
          : `Dear ${s.full_name}, no campus attendance was recorded for you on ${formattedDate}. If you are on approved leave, please inform the college office.`,
        studentName: s.full_name,
        studentCode: s.student_code,
        roll: s.roll,
        dateFormatted: formattedDate,
        timeFormatted: inTime12,
        statusLabel: isLate ? "LATE" : "ABSENT",
      });

      const sendRes = await sendBrevoEmail({
        to: [{ email: targetEmail, name: s.full_name }],
        subject: isLate
          ? `Late Attendance Notice (${formattedDate}) — ${shortName}`
          : `Absence Notice (${formattedDate}) — ${shortName}`,
        htmlContent,
        senderName: emailSettings.sender_name || shortName,
        senderEmail: emailSettings.sender_email || undefined,
      });

      if (sendRes.success) {
        if (isLate) {
          lateEmailsSent++;
          newLateIds.push(s.id);
        } else {
          absentEmailsSent++;
          newAbsentIds.push(s.id);
        }
      } else {
        failedCount++;
      }
    }

    if (!dryRun && (newLateIds.length > 0 || newAbsentIds.length > 0)) {
      await markDailyEmailNotified(targetDate, newLateIds, newAbsentIds);
    }

    return {
      success: true,
      channel: "email",
      date: targetDate,
      formatted_date: formattedDate,
      day_of_week: dayOfWeek,
      skipped: false,
      is_holiday: false,
      stats: {
        total_active_students: students.length,
        present_count: presentCount,
        late_count: lateCount,
        absent_count: absentCount,
        late_emails_sent: lateEmailsSent,
        absent_emails_sent: absentEmailsSent,
        already_notified_skipped: alreadyNotifiedSkipped,
        missing_email_skipped: missingEmailSkipped,
        failed_count: failedCount,
      },
    };
  } catch (err: any) {
    console.error("runDailyAttendanceEmailCheck error:", err);
    return {
      success: false,
      channel: "email",
      date: targetDate,
      formatted_date: formattedDate,
      day_of_week: dayOfWeek,
      skipped: false,
      is_holiday: false,
      error: err?.message || "Failed to execute daily attendance email check.",
      stats: emptyStats,
    };
  }
}
