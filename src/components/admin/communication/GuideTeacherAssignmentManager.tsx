"use client";

import { useState, useMemo, useTransition } from "react";
import type { StaffProfileRecord } from "@/features/staff/types";
import type { BatchRecord, StudentRecord } from "@/features/students/types";
import {
  type GuideTeacherAssignment,
  type WhatsAppSessionRecord,
  makeTeacherSessionId,
} from "@/features/communication/whatsapp-types";
import {
  saveGuideTeacherAssignmentAction,
  syncAllWhatsAppSessionsAction,
} from "@/features/communication/whatsapp-service";
import WhatsAppQrScannerCard from "@/components/shared/WhatsAppQrScannerCard";

interface Props {
  teachers: StaffProfileRecord[];
  students: StudentRecord[];
  batches: BatchRecord[];
  initialAssignments: GuideTeacherAssignment[];
  initialSessions: WhatsAppSessionRecord[];
  onNotify?: (type: "success" | "error", text: string) => void;
  onAssignmentsUpdated?: (updated: GuideTeacherAssignment[]) => void;
  onSessionsUpdated?: (updated: WhatsAppSessionRecord[]) => void;
}

export default function GuideTeacherAssignmentManager({
  teachers,
  students,
  batches,
  initialAssignments,
  initialSessions,
  onNotify,
  onAssignmentsUpdated,
  onSessionsUpdated,
}: Props) {
  const [assignments, setAssignments] = useState<GuideTeacherAssignment[]>(initialAssignments);
  const [sessions, setSessions] = useState<WhatsAppSessionRecord[]>(initialSessions);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(teachers[0]?.id || "");
  const [showQrPanel, setShowQrPanel] = useState(false);

  // Student filters for assignment editor
  const [batchFilter, setBatchFilter] = useState("all");
  const [groupFilter, setGroupFilter] = useState("all");
  const [onlyUnassigned, setOnlyUnassigned] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  // Draft student IDs for the currently selected teacher
  const currentSavedStudentIds = useMemo(() => {
    const found = assignments.find((a) => a.teacher_id === selectedTeacherId);
    return found?.student_ids || [];
  }, [assignments, selectedTeacherId]);

  const [draftStudentIds, setDraftStudentIds] = useState<Set<string>>(
    () => new Set(currentSavedStudentIds)
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isSyncing, setIsSyncing] = useState(false);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  // Map studentId -> { teacher_id, teacher_name } across ALL teachers
  const studentOwnerMap = useMemo(() => {
    const map = new Map<string, { teacher_id: string; teacher_name: string }>();
    for (const a of assignments) {
      for (const sid of a.student_ids || []) {
        map.set(sid, { teacher_id: a.teacher_id, teacher_name: a.teacher_name });
      }
    }
    return map;
  }, [assignments]);

  // Map sessionId -> WhatsAppSessionRecord
  const sessionMap = useMemo(() => {
    const map = new Map<string, WhatsAppSessionRecord>();
    for (const s of sessions) {
      map.set(s.session_id, s);
    }
    return map;
  }, [sessions]);

  const activeStudents = useMemo(
    () => students.filter((s) => s.status === "active"),
    [students]
  );

  const filteredStudents = useMemo(() => {
    return activeStudents.filter((s) => {
      if (batchFilter !== "all" && s.batch_id !== batchFilter) return false;
      if (groupFilter !== "all" && s.study_group !== groupFilter) return false;
      if (onlyUnassigned) {
        const owner = studentOwnerMap.get(s.id);
        if (owner && owner.teacher_id !== selectedTeacherId) return false;
        if (draftStudentIds.has(s.id)) return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          s.full_name.toLowerCase().includes(q) ||
          s.student_code.toLowerCase().includes(q) ||
          String(s.roll).includes(q) ||
          (s.notification_whatsapp || "").includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [activeStudents, batchFilter, groupFilter, onlyUnassigned, searchQuery, studentOwnerMap, selectedTeacherId, draftStudentIds]);

  const handleSelectTeacher = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    const found = assignments.find((a) => a.teacher_id === teacherId);
    setDraftStudentIds(new Set(found?.student_ids || []));
    setIsDirty(false);
    setShowQrPanel(false);
  };

  const handleToggleStudent = (studentId: string) => {
    setDraftStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) next.delete(studentId);
      else next.add(studentId);
      return next;
    });
    setIsDirty(true);
  };

  const handleSelectAllFiltered = () => {
    setDraftStudentIds((prev) => {
      const next = new Set(prev);
      for (const s of filteredStudents) next.add(s.id);
      return next;
    });
    setIsDirty(true);
  };

  const handleClearFiltered = () => {
    setDraftStudentIds((prev) => {
      const next = new Set(prev);
      for (const s of filteredStudents) next.delete(s.id);
      return next;
    });
    setIsDirty(true);
  };

  const handleSave = () => {
    if (!selectedTeacher) return;
    startTransition(async () => {
      const res = await saveGuideTeacherAssignmentAction({
        teacherId: selectedTeacher.id,
        teacherName: selectedTeacher.full_name,
        employeeId: selectedTeacher.employee_id,
        department: selectedTeacher.department,
        studentIds: Array.from(draftStudentIds),
      });

      if (res.success && res.assignments) {
        setAssignments(res.assignments);
        onAssignmentsUpdated?.(res.assignments);
        setIsDirty(false);
        onNotify?.("success", res.message || "Guide teacher assignments saved!");
      } else {
        onNotify?.("error", res.error || "Failed to save guide assignments.");
      }
    });
  };

  const handleSyncSessions = async () => {
    setIsSyncing(true);
    try {
      const res = await syncAllWhatsAppSessionsAction();
      setSessions(res.sessions);
      onSessionsUpdated?.(res.sessions);
      if (res.success) {
        onNotify?.("success", `Synced ${res.sessions.length} WhatsApp session(s) from Render.`);
      } else {
        onNotify?.("error", res.error || "Failed to sync WhatsApp sessions.");
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const totalAssignedCount = useMemo(
    () => assignments.reduce((acc, a) => acc + (a.student_ids?.length || 0), 0),
    [assignments]
  );

  const selectedSessionId = selectedTeacher ? makeTeacherSessionId(selectedTeacher.id) : "";
  const selectedSessionInfo = selectedSessionId ? sessionMap.get(selectedSessionId) : undefined;

  return (
    <div className="space-y-6">
      {/* Top Explanation & Sync Bar */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-extrabold text-gray-900 flex items-center gap-2">
            <span>👨‍🏫</span> Guide Teacher WhatsApp Assignments
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Assign students to Guide Teachers. Attendance alerts &amp; broadcasts for each student automatically send from <strong>their assigned Guide Teacher&apos;s WhatsApp number</strong> (all session IDs are saved in Supabase).
          </p>
          <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              ✅ {totalAssignedCount} / {activeStudents.length} Students Assigned
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
              👨‍🏫 {assignments.length} Active Guide Teacher(s)
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSyncSessions}
          disabled={isSyncing}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-bold shadow-xs transition shrink-0 cursor-pointer"
        >
          {isSyncing ? "⏳ Syncing Sessions..." : "🔄 Sync All Live Sessions"}
        </button>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Teachers Roster (5 Cols) */}
        <div className="lg:col-span-5 bg-white p-4 rounded-2xl border border-gray-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-gray-700">
              1. Select Guide Teacher ({teachers.length})
            </h3>
            <span className="text-[10px] text-gray-400">Click to manage</span>
          </div>

          <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
            {teachers.map((t) => {
              const sid = makeTeacherSessionId(t.id);
              const sess = sessionMap.get(sid);
              const assigned = assignments.find((a) => a.teacher_id === t.id);
              const count = assigned?.student_ids?.length || 0;
              const isSelected = t.id === selectedTeacherId;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTeacher(t.id)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                    isSelected
                      ? "bg-emerald-50/80 border-emerald-400 ring-1 ring-emerald-300"
                      : "bg-gray-50/60 border-gray-200 hover:border-gray-300 hover:bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-gray-900 truncate">
                        {t.full_name}
                      </div>
                      <div className="text-[10px] text-gray-500 truncate">
                        {t.designation} • {t.department} ({t.employee_id})
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        count > 0
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {count} student{count === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px]">
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        sess?.connected ? "text-emerald-700" : "text-gray-500"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          sess?.connected ? "bg-emerald-500" : "bg-gray-400"
                        }`}
                      />
                      {sess?.connected
                        ? `WA Linked (${sess.phone ? `+${String(sess.phone).replace(/^\++/, "")}` : "Active"})`
                        : "WA Not Linked Yet"}
                    </span>
                    <span className="font-mono text-[9px] text-gray-400">{sid}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Teacher's Guided Students & In-Website QR (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedTeacher ? (
            <>
              {/* Selected Teacher Header + QR Toggle */}
              <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">
                      {selectedTeacher.full_name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {selectedTeacher.designation} • {selectedTeacher.department} • Session:{" "}
                      <code className="bg-gray-100 px-1 rounded text-[10px]">{selectedSessionId}</code>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowQrPanel((p) => !p)}
                      className="px-3 py-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition cursor-pointer"
                    >
                      {showQrPanel ? "Hide QR Panel" : "📷 Link / View Teacher QR"}
                    </button>

                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isPending || !isDirty}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                    >
                      {isPending
                        ? "Saving..."
                        : isDirty
                        ? `💾 Save (${draftStudentIds.size} Selected)`
                        : `✓ Saved (${draftStudentIds.size})`}
                    </button>
                  </div>
                </div>

                {/* Optional In-Website QR Scanner for this Guide Teacher */}
                {showQrPanel && (
                  <WhatsAppQrScannerCard
                    sessionId={selectedSessionId}
                    title={`${selectedTeacher.full_name}'s WhatsApp`}
                    subtitle="Teacher can also scan this same QR anytime from their own Teacher Portal (/teacher/whatsapp)."
                    defaultPhone={selectedTeacher.phone || ""}
                    ownerMeta={{
                      owner_type: "teacher",
                      teacher_id: selectedTeacher.id,
                      teacher_name: selectedTeacher.full_name,
                    }}
                    initialConnected={Boolean(selectedSessionInfo?.connected)}
                    initialPhone={selectedSessionInfo?.phone || null}
                    autoFetchOnMount={true}
                    onStatusChange={(info) => {
                      const next = sessions.filter((s) => s.session_id !== info.session_id);
                      next.push({
                        session_id: info.session_id,
                        owner_type: "teacher",
                        teacher_id: selectedTeacher.id,
                        teacher_name: selectedTeacher.full_name,
                        phone: info.phone || null,
                        connected: info.connected,
                        status: info.status,
                        last_synced_at: new Date().toISOString(),
                      });
                      setSessions(next);
                      onSessionsUpdated?.(next);
                    }}
                  />
                )}

                {/* Filters for assigning students */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={batchFilter}
                    onChange={(e) => setBatchFilter(e.target.value)}
                    className="rounded-xl border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-800 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="all">All Batches</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    value={groupFilter}
                    onChange={(e) => setGroupFilter(e.target.value)}
                    className="rounded-xl border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-800 focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="all">All Groups</option>
                    <option value="science">Science</option>
                    <option value="business_studies">Business Studies</option>
                    <option value="humanities">Humanities</option>
                  </select>

                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, roll, code..."
                    className="rounded-xl border border-gray-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Bulk Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-gray-50 p-2.5 rounded-xl border border-gray-200">
                  <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-gray-700">
                    <input
                      type="checkbox"
                      checked={onlyUnassigned}
                      onChange={(e) => setOnlyUnassigned(e.target.checked)}
                      className="rounded text-emerald-600 h-3.5 w-3.5"
                    />
                    <span>Show unassigned only</span>
                  </label>

                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:bg-emerald-50 hover:border-emerald-300 text-[11px] font-bold text-gray-700 cursor-pointer"
                    >
                      + Assign All Filtered ({filteredStudents.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleClearFiltered}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-300 hover:bg-red-50 hover:border-red-300 text-[11px] font-bold text-gray-700 cursor-pointer"
                    >
                      Remove Filtered
                    </button>
                  </div>
                </div>

                {/* Student Checklist */}
                <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
                  {filteredStudents.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-400 border border-dashed rounded-xl">
                      No active students match your current filter.
                    </div>
                  ) : (
                    filteredStudents.map((s) => {
                      const isChecked = draftStudentIds.has(s.id);
                      const owner = studentOwnerMap.get(s.id);
                      const ownedByOther = owner && owner.teacher_id !== selectedTeacher.id;
                      const notifPhone = s.notification_whatsapp?.trim() || "";

                      return (
                        <label
                          key={s.id}
                          className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs cursor-pointer transition ${
                            isChecked
                              ? "bg-emerald-50/70 border-emerald-300"
                              : "bg-white border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleStudent(s.id)}
                              className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="font-bold text-gray-900 truncate">
                                {s.full_name}
                                <span className="font-normal text-gray-500 ml-1.5">
                                  Roll {s.roll} • {s.student_code}
                                </span>
                              </div>
                              <div className="text-[10px] text-gray-500 flex flex-wrap gap-2">
                                <span>{s.batch_name || "Batch"}</span>
                                <span className="capitalize">
                                  {s.study_group.replace("_", " ")}
                                </span>
                                {ownedByOther && (
                                  <span className="text-amber-700 font-semibold">
                                    • Currently guided by {owner.teacher_name} (checking moves here)
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`font-mono text-[11px] shrink-0 ${
                              notifPhone ? "text-emerald-700" : "text-amber-700"
                            }`}
                          >
                            {notifPhone || "No Notification Contact"}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center text-xs text-gray-400">
              No teacher profiles found. Add teachers in Teacher &amp; Staff Management first.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
