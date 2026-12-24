"use client";

import { useState } from "react";
import Link from "next/link";
import type { BatchRecord, StudentRecord, StudyGroup } from "@/features/students/types";
import StudentIdCardInteractive from "@/components/student/StudentIdCardInteractive";
import { downloadStudentsDetailPdf } from "@/lib/pdf/student-pdf";

interface AdminIdCardsManagerProps {
  students: StudentRecord[];
  batches: BatchRecord[];
  branding: {
    collegeName: string;
    shortName: string;
    logoUrl?: string | null;
    eiin: string;
    collegeCode: string;
  };
}

const studyGroupLabel: Record<string, string> = {
  science: "Science",
  business_studies: "Business Studies",
  humanities: "Humanities",
};

export default function AdminIdCardsManager({
  students,
  batches,
  branding,
}: AdminIdCardsManagerProps) {
  const [selectedBatch, setSelectedBatch] = useState<string>("all");
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | "all">("all");
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string>(students[0]?.id || "");

  const filtered = students.filter((s) => {
    if (selectedBatch !== "all" && s.batch_id !== selectedBatch) return false;
    if (selectedGroup !== "all" && s.study_group !== selectedGroup) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hit =
        s.full_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        (s.roll != null && s.roll.toString().includes(q)) ||
        (s.ssc_roll && s.ssc_roll.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  const activeStudent = filtered.find((s) => s.id === activeId) || filtered[0] || null;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Student ID Cards &amp; Details</h2>
            <p className="text-xs text-gray-500">
              Preview Student ID cards with Main/Optional subjects &amp; SSC GPA/Roll/Registration, or download all details in PDF.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadStudentsDetailPdf(filtered)}
              disabled={filtered.length === 0}
              className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 shadow-xs cursor-pointer"
            >
              📄 Download All Details PDF ({filtered.length})
            </button>
            <Link
              href="/admin/students/list"
              className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 shadow-xs"
            >
              Edit in Directory
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-2 border-t border-gray-100">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student name, ID, roll, SSC roll..."
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900"
          />
          <select
            value={selectedBatch}
            onChange={(e) => setSelectedBatch(e.target.value)}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900"
          >
            <option value="all">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.exam_year})
              </option>
            ))}
          </select>
          <select
            value={selectedGroup}
            onChange={(e) => setSelectedGroup(e.target.value as StudyGroup | "all")}
            className="w-full rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs text-gray-900"
          >
            <option value="all">All Groups</option>
            <option value="science">Science</option>
            <option value="business_studies">Business Studies</option>
            <option value="humanities">Humanities</option>
          </select>
        </div>
      </div>

      {/* Split Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Student Picker List */}
        <div className="lg:col-span-5 rounded-xl border border-gray-200 bg-white shadow-xs overflow-hidden">
          <div className="bg-gray-50 border-b px-4 py-2.5 text-xs font-bold text-gray-700">
            Select Student ({filtered.length})
          </div>
          <div className="max-h-[520px] overflow-y-auto divide-y divide-gray-100">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-400">No matching students found.</div>
            ) : (
              filtered.map((s) => {
                const isSelected = activeStudent?.id === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setActiveId(s.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition cursor-pointer ${
                      isSelected ? "bg-blue-50 border-l-4 border-l-blue-600" : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-gray-900 truncate">{s.full_name}</div>
                      <div className="text-[11px] text-gray-500 font-mono">
                        {s.student_code} • {s.roll != null ? `Roll #${s.roll}` : "Roll Pending"}
                      </div>
                      {(s.main_subject || s.optional_subject || s.ssc_gpa) && (
                        <div className="text-[10px] text-blue-700 truncate mt-0.5">
                          {s.main_subject ? `Main: ${s.main_subject}` : ""}
                          {s.main_subject && s.optional_subject ? " | " : ""}
                          {s.optional_subject ? `Opt: ${s.optional_subject}` : ""}
                          {s.ssc_gpa ? ` • SSC GPA: ${s.ssc_gpa}` : ""}
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] font-bold text-gray-400 shrink-0">View →</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Interactive ID Card Preview */}
        <div className="lg:col-span-7 space-y-4">
          {activeStudent ? (
            <>
              <StudentIdCardInteractive
                collegeName={branding.collegeName}
                shortName={branding.shortName}
                logoUrl={branding.logoUrl}
                eiin={branding.eiin}
                collegeCode={branding.collegeCode}
                student={{
                  fullName: activeStudent.full_name,
                  banglaName: activeStudent.bangla_name,
                  studentCode: activeStudent.student_code,
                  roll: activeStudent.roll,
                  batchName: activeStudent.batch_name,
                  studyGroupLabel:
                    studyGroupLabel[activeStudent.study_group] || activeStudent.study_group,
                  bloodGroup: activeStudent.blood_group,
                  phone: activeStudent.phone,
                  photoUrl: activeStudent.photo_url,
                  status: activeStudent.status,
                  academicSession: activeStudent.academic_session,
                  mainSubject: activeStudent.main_subject,
                  optionalSubject: activeStudent.optional_subject,
                  sscGpa: activeStudent.ssc_gpa,
                  sscRoll: activeStudent.ssc_roll,
                  sscRegistration: activeStudent.ssc_registration,
                }}
              />
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => downloadStudentsDetailPdf([activeStudent])}
                  className="rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  📄 Download This Student PDF
                </button>
                <Link
                  href={`/admin/students/${activeStudent.id}`}
                  className="rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-800 hover:bg-blue-100"
                >
                  ✏️ Edit Profile &amp; Photo
                </Link>
              </div>
            </>
          ) : (
            <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center text-xs text-gray-500">
              Select a student on the left to preview their Digital ID Card.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
