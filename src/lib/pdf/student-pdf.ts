import jsPDF from "jspdf";
import type { StudentRecord } from "@/features/students/types";

interface StudentPdfOptions {
  institutionName?: string;
  title?: string;
  subtitle?: string;
}

const GROUP_LABELS: Record<string, string> = {
  science: "Science",
  business_studies: "Business Studies",
  humanities: "Humanities",
};

/**
 * Standard jsPDF Helvetica font only renders Latin-1 glyphs cleanly.
 * Strip non-Latin-1 characters (e.g. Bengali script) with a clean fallback so PDFs never show corrupted glyphs.
 */
function pdfSafe(value?: string | number | null, fallback = "—"): string {
  if (value === null || value === undefined) return fallback;
  const raw = String(value).trim();
  if (!raw) return fallback;
  const ascii = raw.replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();
  return ascii || fallback;
}

function drawHeader(
  doc: jsPDF,
  institutionName: string,
  title: string,
  subtitle?: string
) {
  const pageWidth = 210;
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  doc.setFillColor(16, 31, 50);
  doc.rect(margin, 10, contentWidth, 20, "F");

  doc.setFillColor(197, 164, 109);
  doc.rect(margin, 30, contentWidth, 1.3, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(pdfSafe(institutionName).toUpperCase(), pageWidth / 2, 17, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(223, 200, 159);
  doc.text(pdfSafe(title), pageWidth / 2, 22.5, { align: "center" });

  if (subtitle) {
    doc.setFontSize(7.5);
    doc.setTextColor(220, 226, 234);
    doc.text(pdfSafe(subtitle), pageWidth / 2, 27.5, { align: "center" });
  }
}

function drawStudentCard(doc: jsPDF, s: StudentRecord, startY: number, indexNum: number): number {
  const margin = 12;
  const width = 186;
  const cardHeight = 76;

  // Card background & border
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, startY, width, cardHeight, 2, 2, "FD");

  // Top strip inside student card
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, startY, width, 10, "F");
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, startY + 10, margin + width, startY + 10);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`${indexNum}. ${pdfSafe(s.full_name, "Unnamed Student")}`, margin + 3, startY + 6.6);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(30, 64, 175);
  const rightMeta = `ID: ${pdfSafe(s.student_code)}  |  Roll: ${s.roll != null ? `#${s.roll}` : "N/A"}  |  ${pdfSafe(s.status).toUpperCase()}`;
  doc.text(rightMeta, margin + width - 3, startY + 6.6, { align: "right" });

  // Two-column structured details grid
  const col1X = margin + 3;
  const col2X = margin + 96;
  const lineH = 5.1;
  let y1 = startY + 15.5;
  let y2 = startY + 15.5;

  const drawKV = (x: number, y: number, label: string, val: string) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(100, 116, 139);
    doc.text(`${label}:`, x, y);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    const maxW = 87 - doc.getTextWidth(`${label}: `) - 2;
    const trimmed = doc.splitTextToSize(val, Math.max(25, maxW))[0] || "—";
    doc.text(trimmed, x + doc.getTextWidth(`${label}: `) + 1.5, y);
  };

  // Column 1: Academic & SSC Details
  drawKV(col1X, y1, "Batch / Session", `${pdfSafe(s.batch_name)} (${pdfSafe(s.academic_session)})`);
  y1 += lineH;
  drawKV(col1X, y1, "Group / Section", `${GROUP_LABELS[s.study_group] || pdfSafe(s.study_group)} / Sec: ${pdfSafe(s.section)}`);
  y1 += lineH;
  drawKV(col1X, y1, "Main Subject", pdfSafe(s.main_subject));
  y1 += lineH;
  drawKV(col1X, y1, "Optional (4th) Sub", pdfSafe(s.optional_subject));
  y1 += lineH;
  drawKV(col1X, y1, "SSC GPA", pdfSafe(s.ssc_gpa));
  y1 += lineH;
  drawKV(col1X, y1, "SSC Roll", pdfSafe(s.ssc_roll));
  y1 += lineH;
  drawKV(col1X, y1, "SSC Reg. No", pdfSafe(s.ssc_registration));
  y1 += lineH;
  drawKV(col1X, y1, "Previous School", pdfSafe(s.previous_institution));
  y1 += lineH;
  drawKV(col1X, y1, "Admission Date", pdfSafe(s.admission_date ? s.admission_date.slice(0, 10) : null));
  y1 += lineH;
  drawKV(col1X, y1, "Photo Status", s.photo_url ? "Uploaded" : "Pending upload");

  // Column 2: Personal, Contact & Family Details
  drawKV(col2X, y2, "Gender / Blood / Rel", `${pdfSafe(s.gender)} | ${pdfSafe(s.blood_group)} | ${pdfSafe(s.religion)}`);
  y2 += lineH;
  drawKV(col2X, y2, "Date of Birth", pdfSafe(s.date_of_birth));
  y2 += lineH;
  drawKV(col2X, y2, "Student Phone", pdfSafe(s.phone));
  y2 += lineH;
  drawKV(col2X, y2, "Student Email", pdfSafe(s.email));
  y2 += lineH;
  drawKV(col2X, y2, "Alert Email / WA", `${pdfSafe(s.notification_email)} | ${pdfSafe(s.notification_whatsapp)}`);
  y2 += lineH;
  drawKV(col2X, y2, "Father", `${pdfSafe(s.father_name)} (${pdfSafe(s.father_phone)})`);
  y2 += lineH;
  drawKV(col2X, y2, "Mother", `${pdfSafe(s.mother_name)} (${pdfSafe(s.mother_phone)})`);
  y2 += lineH;
  drawKV(col2X, y2, "Guardian", `${pdfSafe(s.guardian_name)} [${pdfSafe(s.guardian_relation)}] (${pdfSafe(s.guardian_phone)})`);
  y2 += lineH;
  drawKV(col2X, y2, "Present Address", pdfSafe(s.address));
  y2 += lineH;
  drawKV(col2X, y2, "Permanent Address", pdfSafe(s.permanent_address));

  // Bottom subtle note line
  doc.setFont("helvetica", "italic");
  doc.setFontSize(6.8);
  doc.setTextColor(100, 116, 139);
  const noteText = s.notes && !String(s.notes).startsWith("{") ? pdfSafe(s.notes, "") : "";
  if (noteText) {
    doc.text(`Notes: ${doc.splitTextToSize(noteText, width - 10)[0]}`, col1X, startY + cardHeight - 2.5);
  }

  return startY + cardHeight + 5;
}

export function downloadStudentsDetailPdf(
  students: StudentRecord[],
  options: StudentPdfOptions = {}
) {
  const {
    institutionName = "Hedayet Rashida Memorial Degree College (HRMDC)",
    title = "Official Student Directory & Detailed Profiles",
    subtitle = `Total Students: ${students.length} • Generated on ${new Date().toLocaleDateString("en-GB")}`,
  } = options;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  drawHeader(doc, institutionName, title, subtitle);

  let y = 36;
  const pageBottomLimit = 282;

  if (students.length === 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text("No student records matched the selected filters.", 105, 60, { align: "center" });
  } else {
    students.forEach((student, idx) => {
      if (y + 76 > pageBottomLimit) {
        doc.addPage();
        drawHeader(doc, institutionName, title, subtitle);
        y = 36;
      }
      y = drawStudentCard(doc, student, y, idx + 1);
    });
  }

  // Page numbering footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Page ${p} of ${totalPages} • Official Administrative Record`,
      105,
      291,
      { align: "center" }
    );
  }

  const filename =
    students.length === 1
      ? `student_${pdfSafe(students[0].student_code, "profile").replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`
      : `all_students_details_${new Date().toISOString().slice(0, 10)}.pdf`;

  doc.save(filename);
}
