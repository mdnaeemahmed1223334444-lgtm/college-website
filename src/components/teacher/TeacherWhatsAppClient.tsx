"use client";

import { useState, useMemo, useTransition } from "react";
import type { StaffProfileRecord } from "@/features/staff/types";
import type { StudentRecord } from "@/features/students/types";
import {
  type GuideTeacherAssignment,
  type WhatsAppSessionRecord,
  type WhatsAppTemplateItem,
  makeTeacherSessionId,
  defaultWhatsAppTemplates,
} from "@/features/communication/whatsapp-types";
import { sendTeacherGuidedWhatsAppAction } from "@/features/communication/whatsapp-service";
import WhatsAppQrScannerCard from "@/components/shared/WhatsAppQrScannerCard";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface Props {
  activeTeacher: StaffProfileRecord;
  allTeachers: StaffProfileRecord[];
  allStudents: StudentRecord[];
  assignments: GuideTeacherAssignment[];
  sessions: WhatsAppSessionRecord[];
  templates: WhatsAppTemplateItem[];
  allowTeacherSwitch?: boolean;
}

export default function TeacherWhatsAppClient({
  activeTeacher: initialTeacher,
  allTeachers,
  allStudents,
  assignments,
  sessions,
  templates,
  allowTeacherSwitch = false,
}: Props) {
  const [selectedTeacherId, setSelectedTeacherId] = useState(initialTeacher.id);
  const activeTeacher = useMemo(
    () => allTeachers.find((t) => t.id === selectedTeacherId) || initialTeacher,
    [allTeachers, selectedTeacherId, initialTeacher]
  );

  const sessionId = makeTeacherSessionId(activeTeacher.id);
  const existingSession = useMemo(
    () => sessions.find((s) => s.session_id === sessionId),
    [sessions, sessionId]
  );

  const [isConnected, setIsConnected] = useState(Boolean(existingSession?.connected));
  const [messageText, setMessageText] = useState("");
  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const { pick } = useLanguage();

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Resolve students assigned to this Guide Teacher by Admin
  const guidedStudents = useMemo(() => {
    const myAssignment = assignments.find((a) => a.teacher_id === activeTeacher.id);
    const idSet = new Set(myAssignment?.student_ids || []);
    return allStudents.filter((s) => idSet.has(s.id) && s.status === "active");
  }, [assignments, activeTeacher.id, allStudents]);

  const filteredGuidedStudents = useMemo(() => {
    if (!searchQuery.trim()) return guidedStudents;
    const q = searchQuery.toLowerCase().trim();
    return guidedStudents.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        String(s.roll).includes(q) ||
        (s.notification_whatsapp && s.notification_whatsapp.includes(q))
    );
  }, [guidedStudents, searchQuery]);

  const selectedStudentIds = useMemo(
    () =>
      guidedStudents
        .filter((s) => Boolean(s.notification_whatsapp?.trim()) && !deselectedIds.has(s.id))
        .map((s) => s.id),
    [guidedStudents, deselectedIds]
  );

  const availableTemplates =
    templates.length > 0 ? templates : defaultWhatsAppTemplates;

  const handleToggleStudent = (id: string) => {
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageText.trim()) {
      showToast("error", "Please write a message first.");
      return;
    }
    if (selectedStudentIds.length === 0) {
      showToast("error", "Please select at least one guided student with a Notification Contact.");
      return;
    }

    startTransition(async () => {
      const res = await sendTeacherGuidedWhatsAppAction({
        teacherId: activeTeacher.id,
        teacherName: activeTeacher.full_name,
        studentIds: selectedStudentIds,
        message: messageText,
        recipientType: "guardians",
      });

      if (res.success) {
        showToast("success", res.message || "WhatsApp message dispatched!");
        setMessageText("");
      } else {
        showToast("error", res.error || "Failed to send WhatsApp message.");
      }
    });
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-5 py-3 shadow-2xl text-sm font-semibold ${
            toast.type === "success" ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
          }`}
        >
          {toast.type === "success" ? "✅ " : "❌ "}
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white text-xl shadow-sm">
            💬
          </span>
          <div>
            <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
              {pick("Guide Teacher WhatsApp & Students", "গাইড শিক্ষক হোয়াটসঅ্যাপ ও শিক্ষার্থী")}
            </h1>
            <p className="text-xs text-gray-500">
              {pick(
                "Link your WhatsApp right here by scanning the QR code or using an 8-digit phone code. Automated attendance alerts & notices for students under your guidance will send from your linked WhatsApp.",
                "এখান থেকেই QR কোড স্ক্যান করে বা ৮ সংখ্যার ফোন কোডের মাধ্যমে আপনার হোয়াটসঅ্যাপ যুক্ত করুন। আপনার তত্ত্বাবধানে থাকা শিক্ষার্থীদের উপস্থিতির অ্যালার্ট ও নোটিশ আপনার হোয়াটসঅ্যাপ থেকেই যাবে।"
              )}
            </p>
          </div>
        </div>

        {allowTeacherSwitch && allTeachers.length > 1 && (
          <div className="shrink-0">
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">
              Active Teacher Profile
            </label>
            <select
              value={selectedTeacherId}
              onChange={(e) => {
                setSelectedTeacherId(e.target.value);
                setDeselectedIds(new Set());
              }}
              className="rounded-xl border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-800 focus:border-emerald-500 focus:outline-none"
            >
              {allTeachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.full_name} ({t.employee_id})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1. In-Website QR & Single-Phone Pairing Code Card */}
      <WhatsAppQrScannerCard
        sessionId={sessionId}
        title={`Link WhatsApp for ${activeTeacher.full_name}`}
        subtitle="Use the 8-character Phone Code (works on a single phone!) or scan the QR code — your session is saved securely in Supabase."
        defaultPhone={activeTeacher.phone || ""}
        ownerMeta={{
          owner_type: "teacher",
          teacher_id: activeTeacher.id,
          teacher_name: activeTeacher.full_name,
        }}
        initialConnected={Boolean(existingSession?.connected)}
        initialPhone={existingSession?.phone || null}
        autoFetchOnMount={true}
        onStatusChange={(info) => {
          setIsConnected(info.connected);
        }}
      />

      {/* 2. Guided Students & Direct Messaging */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: My Guided Students (6 Cols) */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-gray-900">
                🎓 {pick(`Students Under My Guidance (${guidedStudents.length})`, `আমার তত্ত্বাবধানে শিক্ষার্থী (${guidedStudents.length})`)}
              </h2>
              <p className="text-[11px] text-gray-500">
                {pick(
                  "Assigned by College Admin. Checked students will receive your message below.",
                  "কলেজ অ্যাডমিন কর্তৃক নির্ধারিত। টিক দেওয়া শিক্ষার্থীদের নোটিফিকেশন কন্টাক্টে বার্তা যাবে।"
                )}
              </p>
            </div>
            {guidedStudents.length > 0 && (
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeselectedIds(new Set())}
                  className="px-2 py-1 rounded-lg bg-gray-100 hover:bg-emerald-50 text-[10px] font-bold text-gray-700 cursor-pointer"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setDeselectedIds(new Set(guidedStudents.map((s) => s.id)))}
                  className="px-2 py-1 rounded-lg bg-gray-100 hover:bg-red-50 text-[10px] font-bold text-gray-700 cursor-pointer"
                >
                  Clear
                </button>
              </div>
            )}
          </div>

          {guidedStudents.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-gray-300 bg-gray-50 text-xs text-gray-500 space-y-1">
              <div className="text-2xl">📋</div>
              <div className="font-bold text-gray-700">No Students Assigned Yet</div>
              <p>
                Ask the College Admin to assign guided students to <strong>{activeTeacher.full_name}</strong> under{" "}
                <em>Communication Center → WhatsApp → Guide Teachers &amp; Sessions</em>.
              </p>
            </div>
          ) : (
            <>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search guided students by name, roll, or code..."
                className="w-full rounded-xl border border-gray-300 px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
              />

              <div className="max-h-[420px] overflow-y-auto space-y-1.5 pr-1">
                {filteredGuidedStudents.map((s) => {
                  const notifPhone = s.notification_whatsapp?.trim() || "";
                  const hasNotifContact = Boolean(notifPhone);
                  const checked = hasNotifContact && !deselectedIds.has(s.id);

                  return (
                    <label
                      key={s.id}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border text-xs transition ${
                        !hasNotifContact
                          ? "bg-amber-50/50 border-amber-200/80 opacity-75 cursor-not-allowed"
                          : checked
                          ? "bg-emerald-50/70 border-emerald-300 cursor-pointer"
                          : "bg-gray-50 border-gray-200 opacity-60 cursor-pointer"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          disabled={!hasNotifContact}
                          checked={checked}
                          onChange={() => handleToggleStudent(s.id)}
                          className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-gray-900 truncate">
                            {s.full_name}
                          </div>
                          <div className="text-[10px] text-gray-500">
                            Roll {s.roll} • {s.student_code} • {s.batch_name || "Batch"}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono text-[11px] shrink-0 ${
                          hasNotifContact ? "text-emerald-700" : "text-amber-700"
                        }`}
                      >
                        {hasNotifContact ? notifPhone : "No Notification Contact"}
                      </span>
                    </label>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Right: Send WhatsApp to Guided Students (6 Cols) */}
        <div className="lg:col-span-6 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900">
              ✉️ {pick("Send Message From My WhatsApp", "আমার হোয়াটসঅ্যাপ থেকে বার্তা পাঠান")}
            </h2>
            <p className="text-[11px] text-gray-500">
              {pick(
                "Messages are sent directly from your own linked WhatsApp number to your selected guided students.",
                "আপনার যুক্ত হোয়াটসঅ্যাপ নম্বর থেকেই নির্বাচিত গাইড শিক্ষার্থীদের বার্তা পাঠানো হবে।"
              )}
            </p>
          </div>

          <form onSubmit={handleSend} className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900">
              <div className="font-bold">
                🔔 {pick("Delivery Target: Notification Contacts Only", "বার্তা প্রেরণ: শুধুমাত্র নোটিফিকেশন কন্টাক্টে")}
              </div>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                {pick(
                  "Messages are sent exclusively to each student's designated Notification WhatsApp contact. Students without one are skipped automatically.",
                  "শুধুমাত্র শিক্ষার্থীর নির্ধারিত Notification WhatsApp নম্বরেই বার্তা যাবে। নম্বর না থাকলে স্বয়ংক্রিয়ভাবে বাদ যাবে।"
                )}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Quick Templates:
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {availableTemplates.slice(0, 4).map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setMessageText(tpl.templateText)}
                    className="p-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-emerald-50 hover:border-emerald-300 text-left text-[11px] font-bold text-gray-800 truncate cursor-pointer"
                  >
                    {tpl.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-gray-700">
                  Message Content:
                </label>
                <span className="text-[10px] text-gray-400">
                  Supports {"{student_name}"}, {"{roll}"}, {"{date}"}
                </span>
              </div>
              <textarea
                rows={7}
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Write a personal guidance update, attendance follow-up, or reminder for your guided students..."
                className="w-full rounded-xl border border-gray-300 p-3 text-xs text-gray-900 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isPending || !messageText.trim() || selectedStudentIds.length === 0}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-extrabold text-xs shadow-sm transition cursor-pointer"
            >
              {isPending
                ? pick("⏳ Sending from your WhatsApp...", "⏳ আপনার হোয়াটসঅ্যাপ থেকে পাঠানো হচ্ছে...")
                : pick(
                    `💬 Send to ${selectedStudentIds.length} Guided Student(s) ${
                      isConnected ? "(Ready)" : "(Link QR First)"
                    }`,
                    `💬 ${selectedStudentIds.length} জন গাইড শিক্ষার্থীকে পাঠান ${
                      isConnected ? "(প্রস্তুত)" : "(প্রথমে হোয়াটসঅ্যাপ যুক্ত করুন)"
                    }`
                  )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
