import type { BulkStudentInput } from "@/features/students/actions";

export interface StudentFormatColumn {
  key: keyof BulkStudentInput;
  label: string;
  required?: boolean;
  example: string;
  description: string;
}

export const STUDENT_FIXED_COLUMNS: StudentFormatColumn[] = [
  { key: "full_name", label: "Full Name", example: "Tanvir Ahmed", description: "Student full name in English (auto-named if blank)" },
  { key: "bangla_name", label: "Bangla Name", example: "তানভীর আহমেদ", description: "Optional full name in Bangla" },
  { key: "student_code", label: "Student ID Code", example: "STU-2026-1001", description: "Leave blank to auto-generate unique ID" },
  { key: "batch", label: "Batch", example: "HSC Batch 26", description: "Batch name or exam year (e.g. 2026)" },
  { key: "study_group", label: "Study Group", example: "science", description: "science, business_studies, or humanities" },
  { key: "roll", label: "Roll Number", example: "101", description: "Optional class roll (leave blank if unassigned)" },
  { key: "section", label: "Section", example: "A", description: "Optional section or shift" },
  { key: "academic_session", label: "Academic Session", example: "2025-2026", description: "Defaults to 2025-2026 if blank" },
  { key: "main_subject", label: "Main Subject", example: "Higher Mathematics", description: "e.g. Higher Mathematics or Biology (Science)" },
  { key: "optional_subject", label: "Optional (4th) Subject", example: "Biology", description: "e.g. Biology or Higher Mathematics (4th subject)" },
  { key: "ssc_gpa", label: "SSC GPA", example: "5.00", description: "Previous SSC exam GPA (e.g. 5.00)" },
  { key: "ssc_roll", label: "SSC Roll", example: "104582", description: "SSC Board Roll Number" },
  { key: "ssc_registration", label: "SSC Registration", example: "1715489210", description: "SSC Board Registration Number" },
  { key: "previous_institution", label: "Previous School", example: "Motijheel Govt. Boys' High School", description: "Previous school / institution" },
  { key: "gender", label: "Gender", example: "male", description: "male, female, or other" },
  { key: "blood_group", label: "Blood Group", example: "B+", description: "e.g. A+, B+, O+, AB+" },
  { key: "religion", label: "Religion", example: "Islam", description: "Optional religion" },
  { key: "date_of_birth", label: "Date of Birth", example: "2008-04-15", description: "YYYY-MM-DD" },
  { key: "phone", label: "Student Phone", example: "01712345678", description: "Optional mobile number" },
  { key: "email", label: "Student Email", example: "tanvir@student.college.edu", description: "Optional email" },
  { key: "notification_email", label: "Notification Email", example: "parent@gmail.com", description: "Email for attendance alerts" },
  { key: "notification_whatsapp", label: "Notification WhatsApp", example: "01819223344", description: "WhatsApp number for alerts" },
  { key: "father_name", label: "Father Name", example: "Khandaker M. Rahman", description: "Optional father's name" },
  { key: "father_phone", label: "Father Phone", example: "01819223344", description: "Optional father's phone" },
  { key: "mother_name", label: "Mother Name", example: "Nasima Akter", description: "Optional mother's name" },
  { key: "mother_phone", label: "Mother Phone", example: "01911556677", description: "Optional mother's phone" },
  { key: "guardian_name", label: "Guardian Name", example: "Khandaker M. Rahman", description: "Optional emergency guardian name" },
  { key: "guardian_phone", label: "Guardian Phone", example: "01819223344", description: "Optional emergency guardian phone" },
  { key: "guardian_relation", label: "Guardian Relation", example: "Father", description: "Father, Mother, Uncle, etc." },
  { key: "address", label: "Present Address", example: "Uttara Sector 4, Dhaka", description: "Optional present address" },
  { key: "permanent_address", label: "Permanent Address", example: "Gazipur, Dhaka", description: "Optional permanent address" },
  { key: "notes", label: "Notes", example: "Science Olympiad finalist", description: "Optional administrative notes" },
];

export const SAMPLE_STUDENT_ROWS: BulkStudentInput[] = [
  {
    full_name: "Tanvir Ahmed",
    bangla_name: "তানভীর আহমেদ",
    student_code: "",
    batch: "HSC Batch 26",
    study_group: "science",
    roll: 101,
    section: "A",
    academic_session: "2025-2026",
    main_subject: "Higher Mathematics",
    optional_subject: "Biology",
    ssc_gpa: "5.00",
    ssc_roll: "104582",
    ssc_registration: "1715489210",
    previous_institution: "Motijheel Govt. Boys' High School",
    gender: "male",
    blood_group: "B+",
    religion: "Islam",
    date_of_birth: "2008-04-15",
    phone: "01712345678",
    email: "tanvir@student.college.edu",
    notification_email: "tanvir.parent@gmail.com",
    notification_whatsapp: "01819223344",
    father_name: "Khandaker Mustafizur Rahman",
    father_phone: "01819223344",
    mother_name: "Nasima Akter",
    mother_phone: "01911556677",
    guardian_name: "Khandaker Mustafizur Rahman",
    guardian_phone: "01819223344",
    guardian_relation: "Father",
    address: "Uttara Sector 4, Dhaka",
    permanent_address: "Kaliganj, Gazipur",
    notes: "Higher Math main, Biology optional",
  },
  {
    full_name: "Nusrat Jahan Mim",
    bangla_name: "",
    student_code: "",
    batch: "HSC Batch 26",
    study_group: "science",
    roll: "",
    section: "",
    academic_session: "2025-2026",
    main_subject: "Biology",
    optional_subject: "Higher Mathematics",
    ssc_gpa: "4.94",
    ssc_roll: "208914",
    ssc_registration: "1715998821",
    previous_institution: "Viqarunnisa Noon School",
    gender: "female",
    blood_group: "",
    religion: "Islam",
    date_of_birth: "",
    phone: "01798765432",
    email: "",
    notification_email: "",
    notification_whatsapp: "",
    father_name: "",
    father_phone: "",
    mother_name: "",
    mother_phone: "",
    guardian_name: "",
    guardian_phone: "",
    guardian_relation: "",
    address: "",
    permanent_address: "",
    notes: "Missing photo & guardian details will be added later",
  },
];

// Compact columns used in Word table & downloadable example previews so Word tables stay clean and readable
export const WORD_TABLE_KEYS: (keyof BulkStudentInput)[] = [
  "full_name",
  "study_group",
  "gender",
  "roll",
  "main_subject",
  "optional_subject",
  "ssc_gpa",
  "ssc_roll",
  "ssc_registration",
  "phone",
  "guardian_name",
  "guardian_phone",
];

const HEADER_ALIASES: Record<string, keyof BulkStudentInput> = {
  full_name: "full_name",
  fullname: "full_name",
  name: "full_name",
  student_name: "full_name",
  studentname: "full_name",

  bangla_name: "bangla_name",
  banglaname: "bangla_name",
  name_bn: "bangla_name",

  student_code: "student_code",
  studentcode: "student_code",
  student_id: "student_code",
  studentid: "student_code",
  id_code: "student_code",
  code: "student_code",

  batch: "batch",
  batch_name: "batch",
  hsc_batch: "batch",
  batch_id: "batch_id",

  study_group: "study_group",
  studygroup: "study_group",
  group: "study_group",
  stream: "study_group",
  department: "study_group",

  roll: "roll",
  roll_no: "roll",
  roll_number: "roll",
  class_roll: "roll",

  section: "section",
  shift: "section",

  academic_session: "academic_session",
  session: "academic_session",

  admission_date: "admission_date",

  main_subject: "main_subject",
  mainsubject: "main_subject",
  compulsory_subject: "main_subject",
  major_subject: "main_subject",

  optional_subject: "optional_subject",
  optionalsubject: "optional_subject",
  fourth_subject: "optional_subject",
  "4th_subject": "optional_subject",
  elective_subject: "optional_subject",

  ssc_gpa: "ssc_gpa",
  sscgpa: "ssc_gpa",
  previous_gpa: "ssc_gpa",
  gpa: "ssc_gpa",
  gpa_ssc: "ssc_gpa",

  ssc_roll: "ssc_roll",
  sscroll: "ssc_roll",
  ssc_roll_no: "ssc_roll",
  ssc_roll_number: "ssc_roll",

  ssc_registration: "ssc_registration",
  sscregistration: "ssc_registration",
  ssc_reg: "ssc_registration",
  ssc_reg_no: "ssc_registration",
  ssc_registration_no: "ssc_registration",
  ssc_registration_number: "ssc_registration",
  registration_number: "ssc_registration",

  previous_institution: "previous_institution",
  previous_school: "previous_institution",
  school: "previous_institution",

  status: "status",
  gender: "gender",
  sex: "gender",
  student_gender: "gender",
  gendar: "gender",
  gender_mf: "gender",
  gender_m_f: "gender",
  m_f: "gender",
  male_female: "gender",
  লিঙ্গ: "gender",
  blood_group: "blood_group",
  blood: "blood_group",
  religion: "religion",
  date_of_birth: "date_of_birth",
  dob: "date_of_birth",
  birth_date: "date_of_birth",

  phone: "phone",
  mobile: "phone",
  student_phone: "phone",
  contact: "phone",

  email: "email",
  student_email: "email",

  notification_email: "notification_email",
  alert_email: "notification_email",
  notification_whatsapp: "notification_whatsapp",
  whatsapp: "notification_whatsapp",

  father_name: "father_name",
  fathers_name: "father_name",
  father: "father_name",
  father_phone: "father_phone",
  fathers_phone: "father_phone",

  mother_name: "mother_name",
  mothers_name: "mother_name",
  mother: "mother_name",
  mother_phone: "mother_phone",
  mothers_phone: "mother_phone",

  guardian_name: "guardian_name",
  guardian: "guardian_name",
  guardian_phone: "guardian_phone",
  guardian_mobile: "guardian_phone",
  guardian_relation: "guardian_relation",
  relation: "guardian_relation",

  address: "address",
  present_address: "address",
  permanent_address: "permanent_address",
  photo_url: "photo_url",
  notes: "notes",
  remarks: "notes",
};

export function normalizeHeaderKey(rawKey: string): keyof BulkStudentInput | null {
  const cleaned = String(rawKey || "")
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/['’()]/g, "")
    .replace(/[\s\-/]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return HEADER_ALIASES[cleaned] || null;
}

export function normalizeBulkGenderValue(
  raw?: string | number | null,
  fallback: "male" | "female" | "other" = "male"
): "male" | "female" | "other" {
  if (raw === null || raw === undefined) return fallback;
  const s = String(raw).trim().toLowerCase();
  if (!s) return fallback;
  if (
    s === "f" ||
    s.startsWith("fem") ||
    s === "girl" ||
    s === "girls" ||
    s === "woman" ||
    s === "women" ||
    s === "lady" ||
    s === "ছাত্রী" ||
    s === "মহিলা" ||
    s === "নারী" ||
    s === "মেয়ে" ||
    s === "মেয়ে"
  ) {
    return "female";
  }
  if (
    s === "o" ||
    s === "other" ||
    s === "others" ||
    s.startsWith("third") ||
    s.startsWith("trans") ||
    s === "অন্যান্য"
  ) {
    return "other";
  }
  if (
    s === "m" ||
    s === "male" ||
    s === "boy" ||
    s === "boys" ||
    s === "man" ||
    s === "men" ||
    s === "ছাত্র" ||
    s === "পুরুষ" ||
    s === "ছেলে"
  ) {
    return "male";
  }
  return fallback;
}

export function normalizeRowObject(rawObj: Record<string, unknown>): BulkStudentInput | null {
  const out: BulkStudentInput = {};
  let hasAnyValue = false;

  for (const [k, v] of Object.entries(rawObj)) {
    const mapped = normalizeHeaderKey(k);
    if (!mapped) continue;
    const str = v === null || v === undefined ? "" : String(v).trim();
    if (str.length > 0) {
      hasAnyValue = true;
      if (mapped === "gender") {
        // Normalize recognized values right away, preserving raw if ambiguous
        const low = str.toLowerCase();
        const isExplicitFemale =
          low === "f" || low.startsWith("fem") || low === "girl" || low === "girls" ||
          low === "woman" || low === "women" || low === "lady" ||
          low === "ছাত্রী" || low === "মহিলা" || low === "নারী" || low === "মেয়ে" || low === "মেয়ে";
        const isExplicitOther =
          low === "o" || low === "other" || low === "others" ||
          low.startsWith("third") || low.startsWith("trans") || low === "অন্যান্য";
        const isExplicitMale =
          low === "m" || low.startsWith("mal") || low === "boy" || low === "boys" ||
          low === "man" || low === "men" || low === "ছাত্র" || low === "পুরুষ" || low === "ছেলে";
        out.gender = isExplicitFemale ? "female" : isExplicitOther ? "other" : isExplicitMale ? "male" : str;
      } else {
        (out as Record<string, unknown>)[mapped] = str;
      }
    }
  }

  return hasAnyValue ? out : null;
}

/**
 * Parse a JSON string (array of student objects, { students: [...] }, or single object).
 */
export function parseStudentsFromJsonText(text: string): BulkStudentInput[] {
  const parsed = JSON.parse(text);
  const arr = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.students)
    ? parsed.students
    : parsed && typeof parsed === "object"
    ? [parsed]
    : [];

  return arr
    .filter((item: unknown): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .map(normalizeRowObject)
    .filter((r: BulkStudentInput | null): r is BulkStudentInput => Boolean(r));
}

/**
 * Parse HTML extracted from a .docx file (via mammoth).
 * Supports both HTML <table> (first row = headers) and Key: Value text blocks separated by blank lines or ---.
 */
export function parseStudentsFromDocxHtml(html: string): BulkStudentInput[] {
  const rows: BulkStudentInput[] = [];

  // 1. Try parsing HTML tables first
  const tableMatches = html.match(/<table[\s\S]*?<\/table>/gi) || [];
  for (const tableHtml of tableMatches) {
    const trMatches = tableHtml.match(/<tr[\s\S]*?<\/tr>/gi) || [];
    if (trMatches.length < 2) continue;

    const matrix: string[][] = trMatches.map((tr) => {
      const cells = tr.match(/<t[hd][^>]*>[\s\S]*?<\/t[hd]>/gi) || [];
      return cells.map((cell) =>
        cell
          .replace(/<[^>]+>/g, " ")
          .replace(/&nbsp;/gi, " ")
          .replace(/&amp;/gi, "&")
          .replace(/&lt;/gi, "<")
          .replace(/&gt;/gi, ">")
          .replace(/\s+/g, " ")
          .trim()
      );
    });

    const headers = matrix[0] || [];
    if (headers.some((h) => normalizeHeaderKey(h) !== null)) {
      for (let i = 1; i < matrix.length; i++) {
        const line = matrix[i];
        const rawObj: Record<string, string> = {};
        headers.forEach((h, idx) => {
          if (h && line[idx] !== undefined) rawObj[h] = line[idx];
        });
        const norm = normalizeRowObject(rawObj);
        if (norm) rows.push(norm);
      }
    }
  }

  if (rows.length > 0) return rows;

  // 2. Fallback: Key: Value blocks inside paragraphs
  const plain = html
    .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&");

  const blocks = plain.split(/\n\s*(?:---+|\n)\s*\n|\n-{3,}\n/);
  for (const block of blocks) {
    const rawObj: Record<string, string> = {};
    for (const line of block.split(/\r?\n/)) {
      const colonIdx = line.indexOf(":");
      if (colonIdx <= 0) continue;
      const k = line.slice(0, colonIdx).trim();
      const v = line.slice(colonIdx + 1).trim();
      if (k && v) rawObj[k] = v;
    }
    const norm = normalizeRowObject(rawObj);
    if (norm) rows.push(norm);
  }

  return rows;
}
