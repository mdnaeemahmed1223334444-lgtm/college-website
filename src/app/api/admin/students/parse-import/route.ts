import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import mammoth from "mammoth";
import { requireRole } from "@/lib/auth/current-user";
import {
  normalizeRowObject,
  parseStudentsFromDocxHtml,
  parseStudentsFromJsonText,
} from "@/lib/students/bulk-import";
import type { BulkStudentInput } from "@/features/students/actions";

export async function POST(request: Request) {
  try {
    await requireRole(["admin"]);

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Please select a file to upload." }, { status: 400 });
    }

    const name = file.name.toLowerCase();
    const buffer = Buffer.from(await file.arrayBuffer());
    let rows: BulkStudentInput[] = [];
    let detectedFormat = "unknown";

    if (name.endsWith(".xlsx") || name.endsWith(".xls") || name.endsWith(".csv")) {
      detectedFormat = name.endsWith(".csv") ? "CSV" : "Excel";
      const workbook = XLSX.read(buffer, { type: "buffer" });
      const firstSheet = workbook.SheetNames[0];
      if (!firstSheet) {
        return NextResponse.json({ error: "The uploaded spreadsheet has no sheets." }, { status: 400 });
      }
      const sheet = workbook.Sheets[firstSheet];
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: "",
        raw: false,
      });
      rows = rawRows
        .map(normalizeRowObject)
        .filter((r): r is BulkStudentInput => Boolean(r));
    } else if (name.endsWith(".docx")) {
      detectedFormat = "MS Word (.docx)";
      const result = await mammoth.convertToHtml({ buffer });
      rows = parseStudentsFromDocxHtml(result.value || "");
    } else if (name.endsWith(".json")) {
      detectedFormat = "JSON (.json)";
      const text = buffer.toString("utf8");
      rows = parseStudentsFromJsonText(text);
    } else {
      return NextResponse.json(
        {
          error:
            "Unsupported file type. Please upload an Excel (.xlsx, .xls, .csv), MS Word (.docx), or JSON (.json) file.",
        },
        { status: 400 }
      );
    }

    if (rows.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid student records were detected in this file. Please check the example format below and try again.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      format: detectedFormat,
      count: rows.length,
      rows,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to parse uploaded file";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
