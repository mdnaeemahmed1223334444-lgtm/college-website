"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import * as XLSX from "xlsx";
import type { BatchRecord, StudentRecord, StudyGroup } from "@/features/students/types";
import {
  bulkCreateStudentsAction,
  type BulkStudentInput,
} from "@/features/students/actions";
import {
  normalizeBulkGenderValue,
  SAMPLE_STUDENT_ROWS,
  STUDENT_FIXED_COLUMNS,
  WORD_TABLE_KEYS,
} from "@/lib/students/bulk-import";
import { downloadStudentsDetailPdf } from "@/lib/pdf/student-pdf";

interface BulkImportExportManagerProps {
  batches: BatchRecord[];
  existingStudents: StudentRecord[];
}

type FormatTab = "excel" | "word" | "json";

export default function BulkImportExportManager({
  batches,
  existingStudents,
}: BulkImportExportManagerProps) {
  const [defaultBatchId, setDefaultBatchId] = useState<string>(batches[0]?.id || "");
  const [defaultGroup, setDefaultGroup] = useState<StudyGroup>("science");
  const [defaultSession, setDefaultSession] = useState<string>("2025-2026");
  const [defaultGender, setDefaultGender] = useState<"male" | "female" | "other">("male");

  const [parsing, setParsing] = useState(false);
  const [detectedFormat, setDetectedFormat] = useState<string | null>(null);
  const [parsedRows, setParsedRows] = useState<BulkStudentInput[]>([]);
  const [fileName, setFileName] = useState<string>("");

  const [formatTab, setFormatTab] = useState<FormatTab>("excel");
  const [copiedJson, setCopiedJson] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
    warnings?: string[];
  } | null>(null);
  const [isImporting, startImport] = useTransition();

  // Export filter state
  const [exportBatch, setExportBatch] = useState<string>("all");
  const [exportGroup, setExportGroup] = useState<string>("all");

  const filteredExportStudents = existingStudents.filter((s) => {
    if (exportBatch !== "all" && s.batch_id !== exportBatch) return false;
    if (exportGroup !== "all" && s.study_group !== exportGroup) return false;
    return true;
  });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFeedback(null);
    setParsing(true);
    setFileName(file.name);
    setParsedRows([]);

    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/students/parse-import", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({
          type: "error",
          text: json.error || "Could not read student rows from this file.",
        });
      } else {
        setDetectedFormat(json.format);
        setParsedRows(json.rows || []);
      }
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to upload and parse file.",
      });
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = () => {
    if (parsedRows.length === 0) return;
    setFeedback(null);
    startImport(async () => {
      const res = await bulkCreateStudentsAction(parsedRows, {
        batch_id: defaultBatchId,
        study_group: defaultGroup,
        academic_session: defaultSession,
        gender: defaultGender,
      });

      if (res.success) {
        setFeedback({
          type: "success",
          text: res.message || `Created ${res.createdCount} student profiles.`,
          warnings: res.warnings,
        });
        setParsedRows([]);
        setFileName("");
      } else {
        setFeedback({
          type: "error",
          text: res.error || "Failed to import students.",
        });
      }
    });
  };

  const handleExportExcel = () => {
    const exportRows = filteredExportStudents.map((s) => ({
      student_code: s.student_code,
      full_name: s.full_name,
      bangla_name: s.bangla_name || "",
      batch: s.batch_name || "",
      study_group: s.study_group,
      roll: s.roll ?? "",
      section: s.section || "",
      academic_session: s.academic_session || "",
      main_subject: s.main_subject || "",
      optional_subject: s.optional_subject || "",
      ssc_gpa: s.ssc_gpa || "",
      ssc_roll: s.ssc_roll || "",
      ssc_registration: s.ssc_registration || "",
      previous_institution: s.previous_institution || "",
      gender: s.gender || "",
      blood_group: s.blood_group || "",
      religion: s.religion || "",
      date_of_birth: s.date_of_birth || "",
      phone: s.phone || "",
      email: s.email || "",
      notification_email: s.notification_email || "",
      notification_whatsapp: s.notification_whatsapp || "",
      father_name: s.father_name || "",
      father_phone: s.father_phone || "",
      mother_name: s.mother_name || "",
      mother_phone: s.mother_phone || "",
      guardian_name: s.guardian_name || "",
      guardian_phone: s.guardian_phone || "",
      guardian_relation: s.guardian_relation || "",
      address: s.address || "",
      permanent_address: s.permanent_address || "",
      status: s.status,
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students");
    XLSX.writeFile(wb, `students_export_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(filteredExportStudents, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `students_export_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const jsonExample = JSON.stringify(SAMPLE_STUDENT_ROWS, null, 2);

  return (
    <div className="space-y-6">
      {/* Feedback */}
      {feedback && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-bold">{feedback.text}</p>
              {feedback.warnings && feedback.warnings.length > 0 && (
                <ul className="mt-2 list-disc list-inside text-xs space-y-0.5 text-amber-900">
                  {feedback.warnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              )}
              {feedback.type === "success" && (
                <div className="mt-3">
                  <Link
                    href="/admin/students/list"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    Open Student Directory to Edit / Add Photos →
                  </Link>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-bold hover:underline shrink-0"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 1. Export All Students PDF & Spreadsheets */}
      <div className="rounded-xl border border-emerald-200 bg-gradient-to-r from-emerald-50/80 via-white to-blue-50/60 p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-gray-900 flex items-center gap-2">
              <span>📄</span> Download All Students Details (PDF / Excel / JSON)
            </h2>
            <p className="text-xs text-gray-600 mt-0.5">
              Export every student&apos;s full profile (Academic, Main &amp; Optional Subjects, SSC GPA/Roll/Reg, Personal &amp; Guardian details) in one PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                downloadStudentsDetailPdf(filteredExportStudents, {
                  subtitle: `Filtered Records: ${filteredExportStudents.length} Students • Generated ${new Date().toLocaleDateString("en-GB")}`,
                })
              }
              disabled={filteredExportStudents.length === 0}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              Download All Details PDF ({filteredExportStudents.length})
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredExportStudents.length === 0}
              className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              Export Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={filteredExportStudents.length === 0}
              className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              Export JSON (.json)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-100 max-w-xl">
          <div>
            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
              Filter Export by Batch
            </label>
            <select
              value={exportBatch}
              onChange={(e) => setExportBatch(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900"
            >
              <option value="all">All Batches ({existingStudents.length})</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.exam_year})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-gray-500 mb-1">
              Filter Export by Group
            </label>
            <select
              value={exportGroup}
              onChange={(e) => setExportGroup(e.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900"
            >
              <option value="all">All Groups</option>
              <option value="science">Science</option>
              <option value="business_studies">Business Studies</option>
              <option value="humanities">Humanities</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. Upload Bulk Student File */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-5">
        <div className="border-b pb-3">
          <h2 className="text-base font-bold text-gray-900">
            📥 Bulk Create Students from File (Excel, MS Word, or JSON Code)
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Upload a file containing multiple student records. Missing fields (Roll, Phone, Guardian, SSC details, Photo, etc.) will never cause errors — you can fill or upload photos later anytime.
          </p>
        </div>

        {/* Default fallback selectors for missing batch/group/session/gender */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 rounded-xl bg-gray-50 border border-gray-200 p-4">
          <div>
            <label className="block text-xs font-bold text-gray-800">
              Default Batch (if blank in file)
            </label>
            <select
              value={defaultBatchId}
              onChange={(e) => setDefaultBatchId(e.target.value)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.exam_year})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Default Study Group (if blank in file)
            </label>
            <select
              value={defaultGroup}
              onChange={(e) => setDefaultGroup(e.target.value as StudyGroup)}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900"
            >
              <option value="science">Science</option>
              <option value="business_studies">Business Studies</option>
              <option value="humanities">Humanities</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Default Gender (if blank in file)
            </label>
            <select
              value={defaultGender}
              onChange={(e) => setDefaultGender(e.target.value as "male" | "female" | "other")}
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-800">
              Default Academic Session
            </label>
            <input
              value={defaultSession}
              onChange={(e) => setDefaultSession(e.target.value)}
              placeholder="2025-2026"
              className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-xs text-gray-900 font-mono"
            />
          </div>
        </div>

        {/* File Input Dropzone */}
        <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-7 text-center hover:bg-blue-50/70 transition cursor-pointer">
          <div className="text-3xl mb-2">📂</div>
          <div className="text-sm font-bold text-blue-950">
            {parsing
              ? "Reading file..."
              : fileName
              ? `Selected: ${fileName} (${parsedRows.length} students detected)`
              : "Click to choose Excel (.xlsx, .xls, .csv), MS Word (.docx), or JSON (.json) file"}
          </div>
          <p className="text-xs text-blue-700 mt-1">
            Supports missing cells without errors • Automatic Student ID generation if student_code is blank
          </p>
          <input
            type="file"
            accept=".xlsx,.xls,.csv,.docx,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {/* Preview Parsed Students Table */}
        {parsedRows.length > 0 && (
          <div className="space-y-3 rounded-xl border border-blue-200 bg-blue-50/30 p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Preview: {parsedRows.length} Student{parsedRows.length === 1 ? "" : "s"} Ready ({detectedFormat})
                </h3>
                <p className="text-xs text-gray-500">
                  Empty cells shown as &ldquo;—&rdquo; are completely fine and can be filled later.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setParsedRows([]);
                    setFileName("");
                  }}
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={isImporting}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60 shadow-xs cursor-pointer"
                >
                  {isImporting
                    ? "Creating Profiles..."
                    : `Create ${parsedRows.length} Student Profile${parsedRows.length === 1 ? "" : "s"}`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
              <table className="min-w-full divide-y divide-gray-200 text-left text-xs">
                <thead className="bg-gray-50 text-[11px] font-bold uppercase text-gray-600">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Full Name</th>
                    <th className="px-3 py-2">Gender</th>
                    <th className="px-3 py-2">Group</th>
                    <th className="px-3 py-2">Roll</th>
                    <th className="px-3 py-2">Main Subject</th>
                    <th className="px-3 py-2">Optional Subject</th>
                    <th className="px-3 py-2">SSC GPA</th>
                    <th className="px-3 py-2">SSC Roll</th>
                    <th className="px-3 py-2">SSC Reg.</th>
                    <th className="px-3 py-2">Phone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {parsedRows.map((r, i) => {
                    const effectiveGender = normalizeBulkGenderValue(r.gender, defaultGender);
                    return (
                    <tr key={i} className="hover:bg-gray-50">
                      <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                      <td className="px-3 py-2 font-bold text-gray-900">{r.full_name || "Auto-named"}</td>
                      <td className="px-3 py-2">
                        <select
                          value={effectiveGender}
                          onChange={(e) => {
                            const val = e.target.value as "male" | "female" | "other";
                            setParsedRows((prev) =>
                              prev.map((row, idx) => (idx === i ? { ...row, gender: val } : row))
                            );
                          }}
                          className={`rounded border px-2 py-1 text-[11px] font-bold capitalize ${
                            effectiveGender === "female"
                              ? "border-pink-200 bg-pink-50 text-pink-800"
                              : effectiveGender === "other"
                              ? "border-purple-200 bg-purple-50 text-purple-800"
                              : "border-blue-200 bg-blue-50 text-blue-800"
                          }`}
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </td>
                      <td className="px-3 py-2 text-gray-700">{r.study_group || defaultGroup}</td>
                      <td className="px-3 py-2 font-mono">{r.roll || "—"}</td>
                      <td className="px-3 py-2 text-gray-700">{r.main_subject || "—"}</td>
                      <td className="px-3 py-2 text-gray-700">{r.optional_subject || "—"}</td>
                      <td className="px-3 py-2 font-mono">{r.ssc_gpa || "—"}</td>
                      <td className="px-3 py-2 font-mono">{r.ssc_roll || "—"}</td>
                      <td className="px-3 py-2 font-mono">{r.ssc_registration || "—"}</td>
                      <td className="px-3 py-2 font-mono">{r.phone || "—"}</td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* 3. Fixed Format Examples & Downloadable Templates */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b pb-3">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              📋 Fixed File Format Examples &amp; Sample Downloads
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Download a ready-made template or copy the exact structure for Excel, MS Word, or JSON code files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/admin/students/sample-template?format=xlsx"
              className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
            >
              ⬇ Excel (.xlsx)
            </a>
            <a
              href="/api/admin/students/sample-template?format=docx"
              className="rounded-lg border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-100"
            >
              ⬇ MS Word (.docx)
            </a>
            <a
              href="/api/admin/students/sample-template?format=json"
              className="rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-bold text-purple-800 hover:bg-purple-100"
            >
              ⬇ JSON Code (.json)
            </a>
            <a
              href="/api/admin/students/sample-template?format=csv"
              className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100"
            >
              ⬇ CSV (.csv)
            </a>
          </div>
        </div>

        {/* Format Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          <button
            type="button"
            onClick={() => setFormatTab("excel")}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              formatTab === "excel"
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            Excel / CSV Format
          </button>
          <button
            type="button"
            onClick={() => setFormatTab("word")}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              formatTab === "word"
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            MS Word (.docx) Format
          </button>
          <button
            type="button"
            onClick={() => setFormatTab("json")}
            className={`px-4 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
              formatTab === "json"
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-500 hover:text-gray-800"
            }`}
          >
            JSON Code (.json) Format
          </button>
        </div>

        {formatTab === "excel" && (
          <div className="space-y-3">
            <p className="text-xs text-gray-600">
              Put column headers in <strong>Row 1</strong> and one student per row starting from <strong>Row 2</strong>. You can include only the columns you have right now and leave any cells empty.
            </p>
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="min-w-full divide-y divide-gray-200 text-left text-[11px]">
                <thead className="bg-gray-50 font-mono text-gray-700">
                  <tr>
                    {WORD_TABLE_KEYS.map((k) => (
                      <th key={k} className="px-2.5 py-2 whitespace-nowrap">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {SAMPLE_STUDENT_ROWS.map((row, idx) => (
                    <tr key={idx}>
                      {WORD_TABLE_KEYS.map((k) => (
                        <td key={k} className="px-2.5 py-2 whitespace-nowrap text-gray-700">
                          {row[k] ? String(row[k]) : <span className="text-gray-300">(empty)</span>}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {formatTab === "word" && (
          <div className="space-y-4">
            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
              <strong>Two ways to format your MS Word (.docx) file:</strong>
              <ul className="list-disc list-inside mt-1 space-y-0.5">
                <li><strong>Option A (Recommended — Word Table):</strong> Insert a table in Word where row 1 has column keys (e.g. <code>full_name</code>, <code>study_group</code>, <code>main_subject</code>, <code>optional_subject</code>, <code>ssc_gpa</code>, <code>ssc_roll</code>, <code>ssc_registration</code>) and each row is a student.</li>
                <li><strong>Option B (Key: Value Blocks):</strong> Write <code>field: value</code> lines for each student separated by <code>---</code> on its own line.</li>
              </ul>
            </div>

            <pre className="rounded-lg bg-slate-900 p-4 text-xs text-slate-100 overflow-x-auto font-mono leading-relaxed">
{`full_name: Tanvir Ahmed
study_group: science
roll: 101
main_subject: Higher Mathematics
optional_subject: Biology
ssc_gpa: 5.00
ssc_roll: 104582
ssc_registration: 1715489210
phone: 01712345678
---
full_name: Nusrat Jahan Mim
study_group: science
main_subject: Biology
optional_subject: Higher Mathematics
ssc_gpa: 4.94
ssc_roll: 208914
ssc_registration: 1715998821`}
            </pre>
          </div>
        )}

        {formatTab === "json" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">
                Save a <code>.json</code> file containing an array of student objects (omit or leave empty any missing field).
              </p>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(jsonExample);
                  setCopiedJson(true);
                  setTimeout(() => setCopiedJson(false), 2000);
                }}
                className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
              >
                {copiedJson ? "✓ Copied!" : "Copy JSON Example"}
              </button>
            </div>
            <pre className="max-h-80 rounded-lg bg-slate-900 p-4 text-xs text-emerald-300 overflow-auto font-mono leading-relaxed">
              {jsonExample}
            </pre>
          </div>
        )}

        {/* Complete Supported Fields Reference */}
        <details className="rounded-lg border border-gray-200 bg-gray-50/70 p-3">
          <summary className="cursor-pointer text-xs font-bold text-gray-800">
            View All {STUDENT_FIXED_COLUMNS.length} Supported Fixed Column Keys (all optional!)
          </summary>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
            {STUDENT_FIXED_COLUMNS.map((col) => (
              <div key={col.key} className="rounded-md border border-gray-200 bg-white p-2">
                <div className="font-mono font-bold text-blue-700">{col.key}</div>
                <div className="text-[11px] font-semibold text-gray-800">{col.label}</div>
                <div className="text-[10px] text-gray-500 mt-0.5">{col.description}</div>
              </div>
            ))}
          </div>
        </details>
      </div>
    </div>
  );
}
