import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  HeadingLevel,
} from "docx";
import { requireRole } from "@/lib/auth/current-user";
import {
  SAMPLE_STUDENT_ROWS,
  STUDENT_FIXED_COLUMNS,
  WORD_TABLE_KEYS,
} from "@/lib/students/bulk-import";

export async function GET(request: Request) {
  try {
    await requireRole(["admin"]);

    const { searchParams } = new URL(request.url);
    const format = (searchParams.get("format") || "xlsx").toLowerCase();

    if (format === "json") {
      const jsonBody = JSON.stringify(SAMPLE_STUDENT_ROWS, null, 2);
      return new NextResponse(jsonBody, {
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="student_import_template.json"',
        },
      });
    }

    if (format === "csv") {
      const headers = STUDENT_FIXED_COLUMNS.map((c) => c.key);
      const ws = XLSX.utils.json_to_sheet(SAMPLE_STUDENT_ROWS, { header: headers });
      const csv = XLSX.utils.sheet_to_csv(ws);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="student_import_template.csv"',
        },
      });
    }

    if (format === "docx") {
      const headerRow = new TableRow({
        children: WORD_TABLE_KEYS.map(
          (k) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: [new TextRun({ text: String(k), bold: true, size: 18 })],
                }),
              ],
            })
        ),
      });

      const dataRows = SAMPLE_STUDENT_ROWS.map(
        (row) =>
          new TableRow({
            children: WORD_TABLE_KEYS.map(
              (k) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      children: [
                        new TextRun({
                          text: row[k] !== undefined && row[k] !== null ? String(row[k]) : "",
                          size: 18,
                        }),
                      ],
                    }),
                  ],
                })
            ),
          })
      );

      const doc = new Document({
        sections: [
          {
            children: [
              new Paragraph({
                text: "HRMDC Bulk Student Import Template (MS Word Table Format)",
                heading: HeadingLevel.HEADING_2,
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: "Instructions: Keep the first row headers unchanged. You may add more columns from the fixed format list (e.g. bangla_name, section, father_name, mother_name, address). Leave any unknown cell blank — missing information and photos can be updated later.",
                    size: 20,
                  }),
                ],
                spacing: { after: 200 },
              }),
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [headerRow, ...dataRows],
              }),
            ],
          },
        ],
      });

      const buf = await Packer.toBuffer(doc);
      return new NextResponse(new Uint8Array(buf), {
        headers: {
          "Content-Type":
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          "Content-Disposition": 'attachment; filename="student_import_template.docx"',
        },
      });
    }

    // Default: Excel (.xlsx)
    const headers = STUDENT_FIXED_COLUMNS.map((c) => c.key);
    const ws = XLSX.utils.json_to_sheet(SAMPLE_STUDENT_ROWS, { header: headers });
    ws["!cols"] = headers.map(() => ({ wch: 22 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");

    const guideRows = STUDENT_FIXED_COLUMNS.map((c) => ({
      Column_Key: c.key,
      Display_Name: c.label,
      Example: c.example,
      Notes: c.description,
    }));
    const guideWs = XLSX.utils.json_to_sheet(guideRows);
    guideWs["!cols"] = [{ wch: 24 }, { wch: 24 }, { wch: 30 }, { wch: 48 }];
    XLSX.utils.book_append_sheet(wb, guideWs, "Format Guide");

    const outBuf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
    return new NextResponse(new Uint8Array(outBuf), {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="student_import_template.xlsx"',
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to generate sample template";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
