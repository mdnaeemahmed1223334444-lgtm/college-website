export interface WhatsAppSettings {
  service_url: string; // e.g. https://college-whatsapp-api.onrender.com
  api_key: string;
  enabled: boolean;
  notify_checkin: boolean;
  notify_checkout: boolean;
  notify_late: boolean;
  notify_absent: boolean;
  checkin_template?: string;
  checkout_template?: string;
  late_template?: string;
  absent_template?: string;
  country_code_prefix?: string; // Default: "880"
}

export type WhatsAppTarget =
  | "all"
  | "students"
  | "guardians"
  | "teachers"
  | "batch"
  | "science"
  | "business_studies"
  | "humanities"
  | "custom";

/**
 * Normalizes phone numbers for WhatsApp.
 * Converts Bangladesh local 11-digit numbers (01xxxxxxxxx) into 8801xxxxxxxxx.
 * Strips all non-digits.
 */
export function normalizeWhatsAppNumber(raw?: string | null): string | null {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("0") && digits.length === 11) {
    digits = "88" + digits;
  } else if (digits.length === 10 && digits.startsWith("1")) {
    digits = "880" + digits;
  }
  return digits.length >= 10 ? digits : null;
}

export interface WhatsAppRecipient {
  phone: string;
  cleanPhone: string;
  name: string;
  role: "student" | "guardian" | "teacher" | "custom";
  studentId?: string;
  studentCode?: string;
  roll?: number;
  batchId?: string;
  batchName?: string;
  studyGroup?: string;
}

export interface WhatsAppTemplateItem {
  id: string;
  name: string;
  category:
    | "attendance_present"
    | "attendance_late"
    | "attendance_checkout"
    | "attendance_absent"
    | "announcement"
    | "exam_schedule"
    | "fee_reminder"
    | "emergency"
    | "custom";
  description: string;
  templateText: string;
  variables: string[];
  isBuiltIn: boolean;
}

export interface WhatsAppBroadcastLog {
  id: string;
  timestamp: string;
  target: WhatsAppTarget;
  recipient_count: number;
  message_preview: string;
  status: "sent" | "delivered" | "failed";
  delivered_by: string;
}

export const DEFAULT_COLLEGE_SESSION_ID = "college-whatsapp-session";

export function makeTeacherSessionId(teacherId: string): string {
  const clean = String(teacherId || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .slice(0, 64);
  return `teacher_${clean}`;
}

export interface GuideTeacherAssignment {
  teacher_id: string;
  teacher_name: string;
  employee_id?: string;
  department?: string;
  session_id: string;
  student_ids: string[];
  updated_at: string;
}

export interface WhatsAppSafetyStats {
  sent_today: number;
  daily_limit: number;
  sent_last_hour: number;
  hourly_limit: number;
  queue_length: number;
  cooldown_active: boolean;
  cooldown_remaining_sec: number;
  cooldown_reason?: string | null;
  skipped_invalid_numbers: number;
  skipped_duplicates: number;
  skipped_quota: number;
  pacing_seconds?: string;
  batch_rest_every?: number;
}

export interface WhatsAppSessionRecord {
  session_id: string;
  owner_type: "college" | "teacher";
  teacher_id?: string;
  teacher_name?: string;
  phone?: string | null;
  connected: boolean;
  status?: string;
  last_synced_at: string;
}

export const defaultWhatsAppSettings: WhatsAppSettings = {
  service_url: process.env.WHATSAPP_RENDER_URL || "",
  api_key: process.env.WHATSAPP_API_KEY || "college_whatsapp_secret_key_2026",
  enabled: true,
  notify_checkin: true,
  notify_checkout: true,
  notify_late: true,
  notify_absent: true,
  country_code_prefix: "880",
};

export const defaultWhatsAppTemplates: WhatsAppTemplateItem[] = [
  {
    id: "tpl_att_present",
    name: "Attendance: Entry (Present)",
    category: "attendance_present",
    description: "Sent automatically to guardians when student checks in on time via RFID scanner.",
    templateText: `📢 *Hedayet Rashida Memorial Degree College (HRMDC)*
*RFID Attendance Confirmation*

Dear Guardian,
Your student *{student_name}* (Roll: {roll}, Code: {student_code}) has safely entered the college campus at *{time}* on *{date}*.
Status: ✅ *PRESENT*

Office of Academic Administration`,
    variables: ["{student_name}", "{roll}", "{student_code}", "{time}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_att_late",
    name: "Attendance: Late Arrival",
    category: "attendance_late",
    description: "Sent automatically when student enters after the standard morning gate cutoff.",
    templateText: `⚠️ *Hedayet Rashida Memorial Degree College (HRMDC)*
*Late Arrival Alert*

Dear Guardian,
Your student *{student_name}* (Roll: {roll}, Code: {student_code}) entered the college campus at *{time}* on *{date}*.
Status: ⏰ *LATE ARRIVAL*

Please ensure regular on-time arrival for all academic classes.
Office of the Principal`,
    variables: ["{student_name}", "{roll}", "{student_code}", "{time}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_att_checkout",
    name: "Attendance: Campus Departure",
    category: "attendance_checkout",
    description: "Sent when student scans RFID card to exit the college at the end of class hours.",
    templateText: `🚪 *Hedayet Rashida Memorial Degree College (HRMDC)*
*Campus Departure Notice*

Dear Guardian,
Your student *{student_name}* (Roll: {roll}, Code: {student_code}) has departed from college premises at *{time}* on *{date}*.

Office of the Principal`,
    variables: ["{student_name}", "{roll}", "{student_code}", "{time}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_att_absent",
    name: "Attendance: Absent Alert",
    category: "attendance_absent",
    description: "Sent to guardians when student does not tap in by regular class hours.",
    templateText: `🚨 *Hedayet Rashida Memorial Degree College (HRMDC)*
*Student Absence Alert*

Dear Guardian,
Your student *{student_name}* (Roll: {roll}, Code: {student_code}) has not recorded attendance today ({date}).
Status: ❌ *ABSENT*

If this absence is due to illness or an emergency, kindly submit an application to the academic office.
Office of the Principal`,
    variables: ["{student_name}", "{roll}", "{student_code}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_announcement",
    name: "Official Notice / Circular",
    category: "announcement",
    description: "Standard college broadcast for general circulars, routines, and guidelines.",
    templateText: `📢 *Official Notice — Hedayet Rashida Memorial Degree College*

*Headline:* {title}
*Date:* {date}

{details}

For further details, visit the college website: https://hrmdc.vercel.app
Office of the Principal`,
    variables: ["{title}", "{details}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_exam_schedule",
    name: "Exam Schedule & Admit Card",
    category: "exam_schedule",
    description: "Exam instructions, admit card collection reminders, and room guidelines.",
    templateText: `📝 *Examination Circular — HRMDC*

Dear Student & Guardian,
The schedule for the upcoming *{title}* has been published on the student portal.

📌 *Key Instructions:*
- Collect and verify your Admit Card from the office counter.
- College Uniform & Identity Card are strictly mandatory in the exam hall.
- Reporting time: 09:30 AM sharp.

Controller of Examinations, HRMDC`,
    variables: ["{title}", "{details}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_fee_reminder",
    name: "Fee Due & Payment Reminder",
    category: "fee_reminder",
    description: "Notice to guardians regarding monthly or semester tuition and exam fee dues.",
    templateText: `💳 *Fee Payment Notice — Hedayet Rashida Memorial Degree College*

Dear Guardian of *{student_name}* (Roll: {roll}, Code: {student_code}),
This is a gentle reminder regarding the outstanding college fees for the current academic session.
Kindly clear the dues by *{date}* via the college bank account or office counter.

Finance & Accounts Department`,
    variables: ["{student_name}", "{roll}", "{student_code}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
  {
    id: "tpl_emergency",
    name: "Emergency / Weather Holiday",
    category: "emergency",
    description: "Urgent weather alerts, unplanned closures, or special holidays.",
    templateText: `🚨 *URGENT NOTICE — Hedayet Rashida Memorial Degree College*

Please be informed that all academic classes and college activities will remain suspended on *{date}* due to *{title}*.
Normal class routines will resume from the following working day.

Office of the Principal`,
    variables: ["{title}", "{date}", "{college_name}"],
    isBuiltIn: true,
  },
];

export function replaceWhatsAppVariables(
  template: string,
  params: {
    student_name?: string;
    roll?: number | string;
    student_code?: string;
    time?: string;
    date?: string;
    college_name?: string;
    title?: string;
    details?: string;
  }
): string {
  let text = template;
  text = text.replace(/\{student_name\}/g, params.student_name || "Student");
  text = text.replace(/\{roll\}/g, String(params.roll || ""));
  text = text.replace(/\{student_code\}/g, params.student_code || "");
  text = text.replace(/\{time\}/g, params.time || "");
  text = text.replace(/\{date\}/g, params.date || "");
  text = text.replace(/\{college_name\}/g, params.college_name || "Hedayet Rashida Memorial Degree College (HRMDC)");
  text = text.replace(/\{title\}/g, params.title || "");
  text = text.replace(/\{details\}/g, params.details || "");
  return text;
}
