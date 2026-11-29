import jsPDF from "jspdf";
import type { PeriodSlot, BreakSlot } from "@/features/academic/routine-defaults";
import type { RoutineCellData } from "@/components/routine/UnifiedRoutineTable";

interface GenerateRoutinePdfOptions {
  institutionName?: string;
  title?: string;
  subtitle?: string;
  periods: PeriodSlot[];
  tiffinBreak: BreakSlot;
  collegeDays: string[];
  gridByDay: Record<string, RoutineCellData[]>;
  showTeacherName?: boolean;
}

export function downloadRoutineAsPdf({
  institutionName = "Hedayet Rashida Memorial Degree College (HRMDC)",
  title = "7-Period Academic Class Routine",
  subtitle,
  periods,
  tiffinBreak,
  collegeDays,
  gridByDay,
  showTeacherName = true,
}: GenerateRoutinePdfOptions) {
  // A4 Landscape: 297mm x 210mm
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;
  const margin = 10;
  const contentWidth = pageWidth - margin * 2; // 277mm

  // Header background
  doc.setFillColor(16, 31, 50); // Navy #101f32
  doc.rect(margin, margin, contentWidth, 22, "F");

  // Gold accent strip below header
  doc.setFillColor(197, 164, 109); // Gold #c5a46d
  doc.rect(margin, margin + 22, contentWidth, 1.5, "F");

  // Institution title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(institutionName.toUpperCase(), pageWidth / 2, margin + 7, { align: "center" });

  // Subtitle / Routine Title
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(223, 200, 159); // Gold light
  doc.text(title, pageWidth / 2, margin + 13, { align: "center" });

  if (subtitle) {
    doc.setFontSize(8);
    doc.setTextColor(220, 225, 230);
    doc.text(subtitle, pageWidth / 2, margin + 18, { align: "center" });
  }

  // Table Coordinates
  const tableStartY = margin + 27;
  const morningPeriods = periods.filter((p) => p.number <= tiffinBreak.afterPeriod);
  const afternoonPeriods = periods.filter((p) => p.number > tiffinBreak.afterPeriod);

  // Column widths: Day (22mm), 3 Morning periods (31mm each = 93mm), Tiffin (18mm), 4 Afternoon periods (36mm each = 144mm)
  // Total: 22 + 93 + 18 + 144 = 277mm exactly
  const colWidths: { id: string; label: string; time: string; width: number; isBreak?: boolean }[] = [
    { id: "day", label: "DAY", time: "", width: 22 },
    ...morningPeriods.map((p) => ({
      id: `p${p.number}`,
      label: `Period ${p.number}`,
      time: `${p.defaultStart}–${p.defaultEnd}`,
      width: 31,
    })),
    {
      id: "tiffin",
      label: "TIFFIN",
      time: `${tiffinBreak.defaultStart}–${tiffinBreak.defaultEnd}`,
      width: 18,
      isBreak: true,
    },
    ...afternoonPeriods.map((p) => ({
      id: `p${p.number}`,
      label: `Period ${p.number}`,
      time: `${p.defaultStart}–${p.defaultEnd}`,
      width: 36,
    })),
  ];

  // Draw Table Header
  const headerHeight = 11;
  let currentX = margin;

  colWidths.forEach((col) => {
    if (col.isBreak) {
      doc.setFillColor(245, 158, 11); // Amber
      doc.rect(currentX, tableStartY, col.width, headerHeight, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(20, 20, 20);
      doc.text("TIFFIN", currentX + col.width / 2, tableStartY + 4.5, { align: "center" });
      doc.setFontSize(6.5);
      doc.text(col.time, currentX + col.width / 2, tableStartY + 8.5, { align: "center" });
    } else {
      doc.setFillColor(30, 41, 59); // Slate-800
      doc.rect(currentX, tableStartY, col.width, headerHeight, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(col.label, currentX + col.width / 2, tableStartY + 4.5, { align: "center" });
      if (col.time) {
        doc.setFontSize(6.5);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(191, 219, 254); // Blue-200
        doc.text(col.time, currentX + col.width / 2, tableStartY + 8.5, { align: "center" });
      }
    }
    // Border
    doc.setDrawColor(200, 200, 200);
    doc.rect(currentX, tableStartY, col.width, headerHeight, "S");
    currentX += col.width;
  });

  // Draw Days and Classes
  const rowHeight = 22;
  let currentY = tableStartY + headerHeight;

  collegeDays.forEach((day, index) => {
    currentX = margin;
    const isEven = index % 2 === 0;
    const daySlots = gridByDay[day] || [];

    colWidths.forEach((col) => {
      if (col.id === "day") {
        doc.setFillColor(isEven ? 248 : 241, isEven ? 250 : 245, isEven ? 252 : 249);
        doc.rect(currentX, currentY, col.width, rowHeight, "F");
        doc.setDrawColor(200, 200, 200);
        doc.rect(currentX, currentY, col.width, rowHeight, "S");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(16, 31, 50);
        doc.text(day.toUpperCase(), currentX + col.width / 2, currentY + rowHeight / 2 + 1.5, {
          align: "center",
        });
      } else if (col.isBreak) {
        doc.setFillColor(254, 243, 199); // Amber-100
        doc.rect(currentX, currentY, col.width, rowHeight, "F");
        doc.setDrawColor(200, 200, 200);
        doc.rect(currentX, currentY, col.width, rowHeight, "S");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.setTextColor(146, 64, 14); // Amber-800
        doc.text("RECESS", currentX + col.width / 2, currentY + rowHeight / 2 - 1, { align: "center" });
        doc.setFontSize(6);
        doc.setFont("helvetica", "normal");
        doc.text("(Break)", currentX + col.width / 2, currentY + rowHeight / 2 + 3, { align: "center" });
      } else {
        const pNum = parseInt(col.id.replace("p", ""), 10);
        const cell = daySlots.find((c) => c.periodNumber === pNum);
        const subject = cell?.subject || "—";
        const teacher = cell?.teacherName || "";
        const isPT = cell?.isPT;
        const isPractical = cell?.isPractical;

        if (isPT) {
          doc.setFillColor(255, 237, 213); // Orange-100
        } else if (isPractical) {
          doc.setFillColor(243, 232, 255); // Purple-100
        } else {
          doc.setFillColor(isEven ? 255 : 250, isEven ? 255 : 250, isEven ? 255 : 250);
        }
        doc.rect(currentX, currentY, col.width, rowHeight, "F");
        doc.setDrawColor(200, 200, 200);
        doc.rect(currentX, currentY, col.width, rowHeight, "S");

        // Subject text (wrapped to fit column width)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(17, 24, 39);
        const maxTextWidth = col.width - 4;
        const wrappedSubject = doc.splitTextToSize(subject, maxTextWidth);
        doc.text(wrappedSubject, currentX + 2, currentY + 5);

        // Teacher Name / Badge
        let badgeY = currentY + 11;
        if (showTeacherName && teacher) {
          doc.setFont("helvetica", "normal");
          doc.setFontSize(6.5);
          doc.setTextColor(75, 85, 99);
          const wrappedTeacher = doc.splitTextToSize(teacher, maxTextWidth);
          doc.text(wrappedTeacher, currentX + 2, badgeY);
          badgeY += 4;
        }

        if (isPT) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(6);
          doc.setTextColor(154, 52, 18);
          doc.text("[ PT / SPORTS ]", currentX + 2, currentY + rowHeight - 2.5);
        } else if (isPractical) {
          doc.setFont("helvetica", "bold");
          doc.setFontSize(6);
          doc.setTextColor(107, 33, 168);
          doc.text("[ LAB / PRACTICAL ]", currentX + 2, currentY + rowHeight - 2.5);
        }
      }

      currentX += col.width;
    });

    currentY += rowHeight;
  });

  // Footer notes & RFID gate rules
  const footerY = currentY + 5;
  doc.setFillColor(248, 250, 252);
  doc.rect(margin, footerY, contentWidth, 18, "F");
  doc.setDrawColor(226, 232, 240);
  doc.rect(margin, footerY, contentWidth, 18, "S");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7);
  doc.setTextColor(30, 41, 59);
  doc.text("Official Academic Timetable & Campus Gate Attendance Rules:", margin + 3, footerY + 4);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    "• Morning Entry Gate: Scan card before 09:00 AM (Period 1). Arrivals after 09:15 AM are registered as Late.",
    margin + 3,
    footerY + 8
  );
  doc.text(
    "• Departure / Dismissal Gates: Normal departure scans occur at 01:30 PM (after Period 6) or 02:10 PM (after Period 7).",
    margin + 3,
    footerY + 12
  );
  doc.text(
    `• Generated on ${new Date().toLocaleDateString("en-GB")} from official college administration records. Valid for academic semester.`,
    margin + 3,
    footerY + 16
  );

  // Directly save / download the PDF to user's device
  const safeFilename = `${title.replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
  doc.save(safeFilename);
}
