"use client";

import { useState, useTransition, useMemo } from "react";
import type {
  WhatsAppSettings,
  WhatsAppTarget,
  WhatsAppTemplateItem,
  WhatsAppBroadcastLog,
  GuideTeacherAssignment,
  WhatsAppSessionRecord,
  WhatsAppSafetyStats,
} from "@/features/communication/whatsapp-types";
import {
  defaultWhatsAppTemplates,
  DEFAULT_COLLEGE_SESSION_ID,
  makeTeacherSessionId,
} from "@/features/communication/whatsapp-types";
import type { BatchRecord, StudentRecord } from "@/features/students/types";
import type { StaffProfileRecord } from "@/features/staff/types";
import {
  saveWhatsAppSettingsAction,
  sendWhatsAppBroadcastAction,
  checkWhatsAppConnectionStatusAction,
  logoutWhatsAppAction,
  saveWhatsAppTemplateAction,
  triggerDailyAttendanceAlertsAction,
  type DailyAttendanceNotifyResult,
} from "@/features/communication/whatsapp-service";
import GuideTeacherAssignmentManager from "./GuideTeacherAssignmentManager";
import WhatsAppQrScannerCard from "@/components/shared/WhatsAppQrScannerCard";

interface Props {
  initialSettings: WhatsAppSettings;
  templates: WhatsAppTemplateItem[];
  batches: BatchRecord[];
  students: StudentRecord[];
  teachers?: StaffProfileRecord[];
  initialGuideAssignments?: GuideTeacherAssignment[];
  initialSessions?: WhatsAppSessionRecord[];
  logs: WhatsAppBroadcastLog[];
  collegeName: string;
}

export default function WhatsAppManager({
  initialSettings,
  templates,
  batches,
  students,
  teachers = [],
  initialGuideAssignments = [],
  initialSessions = [],
  logs,
  collegeName,
}: Props) {
  const [settings, setSettings] = useState<WhatsAppSettings>(initialSettings);
  const [allTemplates, setAllTemplates] = useState<WhatsAppTemplateItem[]>(
    templates.length > 0 ? templates : defaultWhatsAppTemplates
  );
  const [activeTab, setActiveTab] = useState<
    "compose" | "guides" | "automation" | "templates" | "history"
  >("compose");
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [guideAssignments, setGuideAssignments] = useState<GuideTeacherAssignment[]>(
    initialGuideAssignments
  );
  const [sessionsRegistry, setSessionsRegistry] = useState<WhatsAppSessionRecord[]>(
    initialSessions
  );
  const [senderMode, setSenderMode] = useState<"auto_guide" | "college_default" | "specific_session">(
    "auto_guide"
  );
  const [specificSessionId, setSpecificSessionId] = useState<string>("");

  // Daily Attendance Cron / Manual Trigger Preview State
  const [attendanceCheckResult, setAttendanceCheckResult] = useState<DailyAttendanceNotifyResult | null>(null);
  const [isRunningAttCheck, setIsRunningAttCheck] = useState(false);

  // Connection status state (hydrate from Supabase sessions registry so header isn't stale on load)
  const initialCollegeSession = initialSessions.find(
    (s) => s.session_id === DEFAULT_COLLEGE_SESSION_ID
  );
  const [statusInfo, setStatusInfo] = useState<{
    connected: boolean;
    status: string;
    auth_storage?: string | null;
    phone?: string | null;
    safety?: WhatsAppSafetyStats | null;
  }>({
    connected: Boolean(initialCollegeSession?.connected),
    status: initialCollegeSession?.status || "UNKNOWN",
    phone: initialCollegeSession?.phone || null,
    safety: null,
  });

  const formatPhone = (p?: string | null) => {
    if (!p) return "";
    const cleaned = String(p).trim().replace(/^\++/, "");
    return cleaned ? `+${cleaned}` : "";
  };
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Form State
  const [target, setTarget] = useState<WhatsAppTarget>("guardians");
  const [batchId, setBatchId] = useState<string>("all");
  const [studyGroup, setStudyGroup] = useState<string>("all");
  const [customNumbers, setCustomNumbers] = useState("");
  const [messageText, setMessageText] = useState("");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Interactive Checklist: Deselected Student IDs
  const [deselectedIds, setDeselectedIds] = useState<Set<string>>(new Set());
  const [checklistSearch, setChecklistSearch] = useState("");
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);

  // Transitions
  const [isPending, startTransition] = useTransition();

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  // Run connection status check on click
  const handleCheckStatus = async () => {
    setIsCheckingStatus(true);
    try {
      const res = await checkWhatsAppConnectionStatusAction();
      setStatusInfo(res);
      if (res.connected) {
        showToast("success", `WhatsApp is connected (${formatPhone(res.phone) || "Active"})!`);
      } else {
        showToast("error", res.error || "WhatsApp is not connected. Please scan the QR code.");
      }
    } catch {
      showToast("error", "Failed to check WhatsApp status.");
    } finally {
      setIsCheckingStatus(false);
    }
  };

  const handleLogoutWhatsApp = async () => {
    if (
      !window.confirm(
        "Are you sure you want to log out the current WhatsApp number and clear its saved session so you can link a different number?"
      )
    ) {
      return;
    }

    setIsLoggingOut(true);
    try {
      const res = await logoutWhatsAppAction();
      if (res.success) {
        setStatusInfo((prev) => ({
          ...prev,
          connected: false,
          status: "logged_out",
          phone: null,
        }));
        showToast("success", res.message || "Logged out! Click 'Link Device (Scan QR)' to pair a new number.");
      } else {
        showToast("error", res.error || "Failed to log out WhatsApp.");
      }
    } catch {
      showToast("error", "Failed to contact Render WhatsApp service.");
    } finally {
      setIsLoggingOut(false);
    }
  };

  // Map studentId -> assigned GuideTeacherAssignment for live sender badges
  const studentGuideMap = useMemo(() => {
    const map = new Map<string, GuideTeacherAssignment>();
    for (const ga of guideAssignments) {
      for (const sid of ga.student_ids || []) {
        map.set(sid, ga);
      }
    }
    return map;
  }, [guideAssignments]);

  // Filter students based on chosen target & batch & study group
  const eligibleStudents = useMemo(() => {
    if (target === "teachers" || target === "custom") return [];

    return students.filter((s) => {
      if (s.status !== "active") return false;
      if (batchId !== "all" && s.batch_id !== batchId) return false;
      if (studyGroup !== "all" && s.study_group !== studyGroup) return false;
      if (target === "science" && s.study_group !== "science") return false;
      if (target === "business_studies" && s.study_group !== "business_studies") return false;
      if (target === "humanities" && s.study_group !== "humanities") return false;
      return true;
    });
  }, [students, target, batchId, studyGroup]);

  // Filtered list for the search box inside the checklist
  const searchFilteredStudents = useMemo(() => {
    if (!checklistSearch.trim()) return eligibleStudents;
    const q = checklistSearch.toLowerCase().trim();
    return eligibleStudents.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.student_code.toLowerCase().includes(q) ||
        String(s.roll).includes(q) ||
        (s.notification_whatsapp && s.notification_whatsapp.includes(q))
    );
  }, [eligibleStudents, checklistSearch]);

  const missingNotificationContactCount = useMemo(() => {
    if (target === "teachers" || target === "custom") return 0;
    return eligibleStudents.filter((s) => !s.notification_whatsapp?.trim()).length;
  }, [target, eligibleStudents]);

  const activeRecipientsCount = useMemo(() => {
    if (target === "custom") {
      return customNumbers
        .split(/[,\n;]+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 10).length;
    }
    if (target === "teachers") {
      return 15; // default faculty estimate
    }
    return eligibleStudents.filter(
      (s) => Boolean(s.notification_whatsapp?.trim()) && !deselectedIds.has(s.id)
    ).length;
  }, [target, customNumbers, eligibleStudents, deselectedIds]);

  const handleToggleStudent = (id: string) => {
    setDeselectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    setDeselectedIds(new Set());
  };

  const handleDeselectAll = () => {
    const all = new Set(eligibleStudents.map((s) => s.id));
    setDeselectedIds(all);
  };

  const handleInsertVariable = (varName: string) => {
    setMessageText((prev) => `${prev} ${varName} `);
  };

  const handleLoadTemplate = (tpl: WhatsAppTemplateItem) => {
    setMessageText(tpl.templateText);
    showToast("success", `Loaded template: ${tpl.name}`);
  };

  // Preview message text with sample data replaced
  const previewText = useMemo(() => {
    if (!messageText) {
      return "Type your WhatsApp broadcast message or select a pre-made template from the left...";
    }
    const sample = eligibleStudents[0] || {
      full_name: "Tanvir Ahmed",
      student_code: "STU-2026-1001",
      roll: 101,
    };
    let t = messageText;
    t = t.replace(/\{student_name\}/g, sample.full_name);
    t = t.replace(/\{roll\}/g, String(sample.roll));
    t = t.replace(/\{student_code\}/g, sample.student_code);
    t = t.replace(/\{time\}/g, "08:45 AM");
    t = t.replace(/\{date\}/g, new Date().toLocaleDateString("en-GB"));
    t = t.replace(/\{college_name\}/g, collegeName);
    t = t.replace(/\{title\}/g, "Important College Notice");
    t = t.replace(/\{details\}/g, "All regular classes will resume as per scheduled timetable.");
    return t;
  }, [messageText, eligibleStudents, collegeName]);

  const handleSendBroadcast = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!messageText.trim()) {
      showToast("error", "Message cannot be empty.");
      return;
    }
    if (activeRecipientsCount === 0) {
      showToast("error", "No recipients selected.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("target", target);
      formData.append("batch_id", batchId);
      formData.append("study_group", studyGroup);
      formData.append("custom_numbers", customNumbers);
      formData.append("message", messageText);
      formData.append("sender_mode", senderMode);
      formData.append("specific_session_id", specificSessionId);
      formData.append(
        "deselected_student_ids",
        JSON.stringify(Array.from(deselectedIds))
      );

      const res = await sendWhatsAppBroadcastAction(null, formData);
      if (res.success) {
        showToast("success", res.message || "WhatsApp broadcast sent successfully!");
        setMessageText("");
      } else {
        showToast("error", res.error || "Failed to send WhatsApp broadcast.");
      }
    });
  };

  const qrUrl = settings.service_url
    ? `${settings.service_url}/qr?key=${encodeURIComponent(settings.api_key)}`
    : "";

  const handleRunDailyAttendance = async (dryRun: boolean, force: boolean = false) => {
    setIsRunningAttCheck(true);
    try {
      const res = await triggerDailyAttendanceAlertsAction(dryRun, force);
      setAttendanceCheckResult(res);
      if (res.skipped) {
        showToast("success", res.reason || "Skipped (Holiday / Weekly Off-Day).");
      } else if (!res.success) {
        showToast("error", res.error || "Attendance notification check failed.");
      } else if (dryRun) {
        showToast(
          "success",
          `Preview ready: ${res.stats.late_alerts_queued} Late, ${res.stats.absent_alerts_queued} Absent alerts.`
        );
      } else {
        showToast(
          "success",
          `Dispatched ${res.stats.late_alerts_queued + res.stats.absent_alerts_queued} attendance alerts!`
        );
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to execute attendance alert check.");
    } finally {
      setIsRunningAttCheck(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast("success", `${label} copied to clipboard!`);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 rounded-xl px-5 py-3 shadow-2xl text-sm font-semibold transition-all duration-300 ${
            toast.type === "success"
              ? "bg-emerald-600 text-white"
              : "bg-red-600 text-white"
          }`}
        >
          {toast.type === "success" ? "✅ " : "❌ "}
          {toast.text}
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white text-xl shadow-sm">
              💬
            </span>
            <div>
              <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">
                WhatsApp Broadcast & Notification Center
              </h1>
              <p className="text-xs text-gray-500">
                Official Baileys WhatsApp microservice on Render • RFID Attendance Alerts & Custom Announcements
              </p>
            </div>
          </div>
        </div>

        {/* Live Status Pill & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckStatus}
            disabled={isCheckingStatus}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition ${
              statusInfo.connected
                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                : "bg-gray-50 text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                statusInfo.connected ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
              }`}
            />
            {isCheckingStatus
              ? "Checking..."
              : statusInfo.connected
              ? `Connected (${formatPhone(statusInfo.phone) || "Active"})`
              : "Check Connection"}
          </button>

          {statusInfo.auth_storage && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                statusInfo.auth_storage === "supabase"
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              }`}
              title={
                statusInfo.auth_storage === "supabase"
                  ? "Session is safely persisted in Supabase private storage"
                  : "Session is stored on local disk (resets on Render Free restarts)"
              }
            >
              {statusInfo.auth_storage === "supabase" ? "☁️ Supabase Session" : "⚠️ Local Disk"}
            </span>
          )}

          {qrUrl && (
            <>
              <button
                type="button"
                onClick={() => setShowQrModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
              >
                <span>📱</span> Link Device (Scan QR)
              </button>

              <button
                type="button"
                onClick={handleLogoutWhatsApp}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                title="Unlink current WhatsApp number & switch to a new phone"
              >
                <span>🔄</span> {isLoggingOut ? "Logging out..." : "Logout / Switch Number"}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold transition"
          >
            <span>⚙️</span> Settings
          </button>
        </div>
      </div>

      {/* Paused Status Banner */}
      <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5 shadow-2xs">
        <span className="text-base leading-none mt-0.5">✉️</span>
        <div>
          <span className="font-extrabold">WhatsApp Attendance Alerts Are Turned OFF:</span>{" "}
          Automated student attendance notifications (gate check-in, late arrival, departure, and daily alerts) are currently delivered via <strong>Email</strong> instead of WhatsApp.
        </div>
      </div>

      {/* Anti-Ban Safety Shield Strip */}
      <div
        className={`rounded-2xl border px-4 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
          statusInfo.safety?.cooldown_active
            ? "bg-amber-50 border-amber-300 text-amber-950"
            : "bg-emerald-50/60 border-emerald-200/90 text-emerald-950"
        }`}
      >
        <div className="space-y-0.5">
          <div className="font-extrabold flex flex-wrap items-center gap-2">
            <span>{statusInfo.safety?.cooldown_active ? "⏸️ Anti-Ban Cooldown Active" : "🛡️ Anti-Ban Protection Active"}</span>
            <span className="rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              {statusInfo.safety?.pacing_seconds || "5-12s"} Random Jitter
            </span>
            <span className="rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Typing Simulation
            </span>
            <span className="rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              WA Number Verify
            </span>
            <span className="rounded-full bg-white/90 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
              Rest Every {statusInfo.safety?.batch_rest_every || 15} Msgs
            </span>
          </div>
          <p className="text-[11px] opacity-85">
            {statusInfo.safety?.cooldown_active
              ? `Safety circuit breaker paused Main WhatsApp for ${Math.ceil(
                  statusInfo.safety.cooldown_remaining_sec / 60
                )} min (${statusInfo.safety.cooldown_reason || "rate limit"}) to protect your number.`
              : "Per-number caps (40/hr • 180/day), 30-min duplicate shield, unique official Ref footers, and priority RFID queuing are active on every WhatsApp session."}
          </p>
        </div>

        {statusInfo.safety && (
          <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px] font-mono font-bold">
            <span className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1 text-emerald-900">
              Hr: {statusInfo.safety.sent_last_hour}/{statusInfo.safety.hourly_limit}
            </span>
            <span className="rounded-lg bg-white border border-emerald-200 px-2.5 py-1 text-emerald-900">
              Day: {statusInfo.safety.sent_today}/{statusInfo.safety.daily_limit}
            </span>
            {statusInfo.safety.queue_length > 0 && (
              <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 text-indigo-800">
                Queue: {statusInfo.safety.queue_length}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-gray-200 gap-6 text-sm font-bold">
        <button
          onClick={() => setActiveTab("compose")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === "compose"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          ✉️ Compose &amp; Send Broadcast
        </button>
        <button
          onClick={() => setActiveTab("guides")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === "guides"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          👨‍🏫 Guide Teachers &amp; Sessions ({guideAssignments.length})
        </button>
        <button
          onClick={() => setActiveTab("automation")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === "automation"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          ⏰ Auto Attendance &amp; Cron URLs
        </button>
        <button
          onClick={() => setActiveTab("templates")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === "templates"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          📋 Message Templates ({allTemplates.length})
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 border-b-2 transition cursor-pointer ${
            activeTab === "history"
              ? "border-emerald-600 text-emerald-700"
              : "border-transparent text-gray-500 hover:text-gray-800"
          }`}
        >
          📜 Dispatch History ({logs.length})
        </button>
      </div>

      {/* TAB 1: COMPOSE & BROADCAST */}
      {activeTab === "compose" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Form & Controls (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            <form onSubmit={handleSendBroadcast} className="bg-white p-5 rounded-2xl border border-gray-200 space-y-5 shadow-xs">
              {/* Sender WhatsApp Routing Selector */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3.5 space-y-2">
                <label className="block text-xs font-extrabold text-indigo-950 uppercase tracking-wider">
                  📤 Sender WhatsApp Number Routing
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={senderMode}
                    onChange={(e) => setSenderMode(e.target.value as any)}
                    className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="auto_guide">👨‍🏫 Auto-Route via Guide Teacher (No Guide → Main WhatsApp)</option>
                    <option value="college_default">🏛️ Main College Official WhatsApp Only</option>
                    <option value="specific_session">👤 Specific Guide Teacher&apos;s WhatsApp</option>
                  </select>

                  {senderMode === "specific_session" && (
                    <select
                      value={specificSessionId}
                      onChange={(e) => setSpecificSessionId(e.target.value)}
                      className="w-full rounded-xl border border-indigo-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="">-- Choose Teacher WhatsApp --</option>
                      {teachers.map((t) => {
                        const sid = makeTeacherSessionId(t.id);
                        const sess = sessionsRegistry.find((s) => s.session_id === sid);
                        return (
                          <option key={t.id} value={sid}>
                            {t.full_name} {sess?.connected ? `(🟢 ${formatPhone(sess.phone) || "Linked"})` : "(Not Linked)"}
                          </option>
                        );
                      })}
                    </select>
                  )}
                </div>
                <p className="text-[10px] text-indigo-800">
                  {senderMode === "auto_guide"
                    ? "Each student receives messages from their assigned Guide Teacher's WhatsApp. If no Guide Teacher is assigned (or their WhatsApp isn't linked), messages automatically send from the Main College WhatsApp."
                    : senderMode === "specific_session"
                    ? "All selected recipients will receive the broadcast from this teacher's linked WhatsApp."
                    : "All messages will be delivered from the single main College Official WhatsApp number."}
                </p>
                {senderMode !== "auto_guide" && activeRecipientsCount > 35 && (
                  <p className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                    🛡️ Tip for lowest ban risk: Sending {activeRecipientsCount} messages from 1 number will be paced across batches (40/hr safe cap). Switch to <strong>Auto-Route via Guide Teacher</strong> to split load across multiple numbers!
                  </p>
                )}
              </div>

              {/* Section 1: Target Audience */}
              <div>
                <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider mb-2">
                  1. Target Audience
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <select
                      value={target}
                      onChange={(e) => {
                        setTarget(e.target.value as WhatsAppTarget);
                        setDeselectedIds(new Set());
                      }}
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="guardians">🔔 Notification Contacts (All Active Students)</option>
                      <option value="students">🎓 Students (Notification Contacts Only)</option>
                      <option value="all">🌐 All Notification Contacts &amp; Teachers</option>
                      <option value="teachers">👨‍🏫 Teachers &amp; Staff</option>
                      <option value="batch">🎯 Specific Batch (Notification Contacts)</option>
                      <option value="science">🔬 Science Group (Notification Contacts)</option>
                      <option value="business_studies">📊 Business Studies (Notification Contacts)</option>
                      <option value="humanities">📚 Humanities Group (Notification Contacts)</option>
                      <option value="custom">📞 Custom Phone Numbers</option>
                    </select>
                  </div>

                  {target === "batch" && (
                    <div>
                      <select
                        value={batchId}
                        onChange={(e) => {
                          setBatchId(e.target.value);
                          setDeselectedIds(new Set());
                        }}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="all">All Batches</option>
                        {batches.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} (Exam {b.exam_year})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {target !== "custom" && target !== "teachers" && (
                    <div>
                      <select
                        value={studyGroup}
                        onChange={(e) => {
                          setStudyGroup(e.target.value);
                          setDeselectedIds(new Set());
                        }}
                        className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-gray-800 focus:border-emerald-500 focus:outline-none"
                      >
                        <option value="all">All Study Groups</option>
                        <option value="science">Science</option>
                        <option value="business_studies">Business Studies</option>
                        <option value="humanities">Humanities</option>
                      </select>
                    </div>
                  )}
                </div>

                {target === "custom" && (
                  <div className="mt-3">
                    <label className="block text-xs font-bold text-gray-700 mb-1">
                      Enter Phone Numbers (comma or newline separated):
                    </label>
                    <textarea
                      rows={3}
                      value={customNumbers}
                      onChange={(e) => setCustomNumbers(e.target.value)}
                      placeholder="01712345678, 01812345678, 8801912345678..."
                      className="w-full rounded-xl border border-gray-300 p-2.5 text-xs font-mono focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* Recipient summary bar */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 p-2.5 bg-emerald-50/70 border border-emerald-200 rounded-xl text-xs">
                  <span className="font-bold text-emerald-900">
                    👥 Recipients: <span className="text-emerald-700">{activeRecipientsCount} active</span>
                    {target !== "teachers" && target !== "custom" && (
                      <span className="text-[11px] font-semibold text-emerald-800 ml-1">
                        (Notification Contacts only)
                      </span>
                    )}
                    {missingNotificationContactCount > 0 && (
                      <span className="text-amber-700 font-medium ml-1.5">
                        • {missingNotificationContactCount} missing contact (skipped)
                      </span>
                    )}
                    {deselectedIds.size > 0 && (
                      <span className="text-red-600 font-normal ml-1">
                        ({deselectedIds.size} deselected)
                      </span>
                    )}
                  </span>

                  {eligibleStudents.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setIsChecklistOpen(!isChecklistOpen)}
                      className="text-emerald-700 font-bold hover:underline text-[11px]"
                    >
                      {isChecklistOpen ? "Hide Checklist ▲" : "Review & Deselect ▼"}
                    </button>
                  )}
                </div>

                {/* Interactive Collapsible Checklist */}
                {isChecklistOpen && eligibleStudents.length > 0 && (
                  <div className="mt-3 border border-gray-200 rounded-xl p-3 bg-gray-50/70 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        placeholder="Search student by name, roll, code, phone..."
                        value={checklistSearch}
                        onChange={(e) => setChecklistSearch(e.target.value)}
                        className="w-full text-xs rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 focus:outline-none focus:border-emerald-500"
                      />
                      <div className="flex gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={handleSelectAll}
                          className="px-2 py-1 text-[10px] font-bold bg-white border border-gray-300 rounded hover:bg-gray-100"
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={handleDeselectAll}
                          className="px-2 py-1 text-[10px] font-bold bg-white border border-gray-300 rounded hover:bg-gray-100"
                        >
                          None
                        </button>
                      </div>
                    </div>

                    <div className="max-h-56 overflow-y-auto space-y-1 pr-1">
                      {searchFilteredStudents.map((s) => {
                        const isDeselected = deselectedIds.has(s.id);
                        const notifPhone = s.notification_whatsapp?.trim() || "";
                        const hasNotifContact = Boolean(notifPhone);
                        const assignedGuide = studentGuideMap.get(s.id);
                        return (
                          <label
                            key={s.id}
                            className={`flex items-center justify-between gap-2 p-2 rounded-lg text-xs border transition ${
                              !hasNotifContact
                                ? "bg-amber-50/50 text-gray-500 border-amber-200/80 cursor-not-allowed opacity-75"
                                : isDeselected
                                ? "bg-gray-100 text-gray-400 border-gray-200 opacity-60 cursor-pointer"
                                : "bg-white text-gray-800 border-gray-200 hover:border-emerald-300 cursor-pointer"
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <input
                                type="checkbox"
                                disabled={!hasNotifContact}
                                checked={hasNotifContact && !isDeselected}
                                onChange={() => handleToggleStudent(s.id)}
                                className="rounded text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="font-bold truncate">{s.full_name}</span>
                                  <span className="text-[10px] text-gray-500">
                                    Roll {s.roll} • {s.student_code}
                                  </span>
                                  {senderMode === "auto_guide" && hasNotifContact && (
                                    <span
                                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                        assignedGuide
                                          ? "bg-indigo-50 text-indigo-700 border border-indigo-200"
                                          : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                      }`}
                                    >
                                      {assignedGuide
                                        ? `👨‍🏫 ${assignedGuide.teacher_name}`
                                        : "🏛️ Main WhatsApp"}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`font-mono text-[11px] font-medium shrink-0 ${
                                hasNotifContact ? "text-emerald-700" : "text-amber-700"
                              }`}
                            >
                              {hasNotifContact ? notifPhone : "No Notification Contact"}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Template Picker & Placeholders */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                    2. Choose Pre-Made Template:
                  </label>
                  <span className="text-[11px] text-gray-500">Click to insert</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {allTemplates.slice(0, 8).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleLoadTemplate(tpl)}
                      className="p-2 rounded-xl border border-gray-200 bg-gray-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition group"
                    >
                      <div className="text-[11px] font-bold text-gray-800 group-hover:text-emerald-800 truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[9px] text-gray-500 truncate">{tpl.description}</div>
                    </button>
                  ))}
                </div>

                {/* Variable helper buttons */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-gray-500">Insert tag:</span>
                  {[
                    "{student_name}",
                    "{roll}",
                    "{student_code}",
                    "{date}",
                    "{time}",
                    "{title}",
                    "{details}",
                    "{college_name}",
                  ].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => handleInsertVariable(v)}
                      className="px-2 py-0.5 rounded bg-gray-100 hover:bg-emerald-100 text-gray-700 hover:text-emerald-800 font-mono text-[10px] border border-gray-300 transition"
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Section 3: Message Textarea */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-gray-800 uppercase tracking-wider">
                    3. WhatsApp Message Content:
                  </label>
                  <span className="text-[10px] text-gray-500 font-mono">
                    {messageText.length} characters
                  </span>
                </div>
                <textarea
                  rows={9}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Type your WhatsApp message here. Use *bold*, _italic_, or variables like {student_name}..."
                  className="w-full rounded-xl border border-gray-300 p-3.5 text-xs text-gray-900 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none font-sans leading-relaxed"
                />
                <p className="mt-1 text-[10px] text-gray-500">
                  Formatting tips: <code className="bg-gray-100 px-1 rounded">*bold*</code>, <code className="bg-gray-100 px-1 rounded">_italic_</code>, <code className="bg-gray-100 px-1 rounded">~strikethrough~</code>
                </p>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isPending || !messageText.trim() || activeRecipientsCount === 0}
                  className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-extrabold text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isPending ? (
                    <>
                      <span className="animate-spin text-lg">⏳</span> Dispatching WhatsApp Broadcast...
                    </>
                  ) : (
                    <>
                      <span>💬</span> Send WhatsApp Broadcast ({activeRecipientsCount} Recipients)
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>

          {/* Right Column: Live WhatsApp Smartphone Preview (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="sticky top-6">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gray-600">
                  📱 Live WhatsApp Chat Preview
                </span>
                <span className="text-[10px] text-gray-400">Mobile Mockup</span>
              </div>

              {/* Smartphone Frame */}
              <div className="w-full max-w-[360px] mx-auto rounded-[32px] border-[6px] border-gray-800 bg-[#efeae2] overflow-hidden shadow-2xl">
                {/* WhatsApp Chat Top Header */}
                <div className="bg-[#075e54] text-white p-3 flex items-center gap-2.5">
                  <div className="h-8 w-8 rounded-full bg-emerald-800 flex items-center justify-center font-bold text-xs border border-white/40">
                    🏛️
                  </div>
                  <div className="flex-1 truncate">
                    <div className="font-bold text-xs truncate leading-tight">
                      {collegeName}
                    </div>
                    <div className="text-[9px] text-emerald-200">Official Campus Bot • online</div>
                  </div>
                  <span className="text-xs text-white/70">⋮</span>
                </div>

                {/* Chat Body */}
                <div className="p-3.5 space-y-3 min-h-[360px] max-h-[460px] overflow-y-auto">
                  {/* System Date Pill */}
                  <div className="flex justify-center">
                    <span className="rounded-md bg-white/80 shadow-2xs px-2 py-0.5 text-[9px] font-bold text-gray-600 uppercase">
                      Today
                    </span>
                  </div>

                  {/* Outgoing WhatsApp Message Bubble */}
                  <div className="flex justify-end">
                    <div className="max-w-[88%] rounded-2xl rounded-tr-xs bg-[#d9fdd3] text-gray-900 p-3 shadow-xs text-xs whitespace-pre-wrap leading-relaxed relative">
                      {previewText}

                      {/* Message Timestamp & Blue Ticks */}
                      <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-gray-500">
                        <span>10:45 AM</span>
                        <span className="text-blue-500 font-bold">✓✓</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Bottom Input Bar Mockup */}
                <div className="bg-[#f0f2f5] p-2 flex items-center gap-2 border-t border-gray-200">
                  <div className="flex-1 bg-white rounded-full px-3 py-1.5 text-[10px] text-gray-400">
                    Message
                  </div>
                  <div className="h-7 w-7 rounded-full bg-[#00a884] flex items-center justify-center text-white text-xs">
                    🎤
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TEMPLATES MANAGEMENT */}
      {activeTab === "templates" && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                Customizable WhatsApp Templates
              </h3>
              <p className="text-xs text-gray-500">
                Used for automated RFID attendance scans, notices, and payment reminders.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {allTemplates.map((tpl) => (
              <div
                key={tpl.id}
                className="p-4 rounded-xl border border-gray-200 bg-gray-50/70 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-gray-900">{tpl.name}</span>
                  <span className="rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-bold px-2 py-0.5">
                    {tpl.category}
                  </span>
                </div>
                <p className="text-[11px] text-gray-600">{tpl.description}</p>
                <div className="bg-white p-3 rounded-lg border border-gray-200 font-mono text-xs whitespace-pre-wrap text-gray-800 max-h-40 overflow-y-auto">
                  {tpl.templateText}
                </div>
                <div className="flex justify-between items-center pt-1">
                  <span className="text-[10px] text-gray-400">
                    Tags: {tpl.variables.join(", ")}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      handleLoadTemplate(tpl);
                      setActiveTab("compose");
                    }}
                    className="text-xs font-bold text-emerald-700 hover:text-emerald-900"
                  >
                    Use in Broadcast &rarr;
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BROADCAST HISTORY */}
      {activeTab === "history" && (
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                WhatsApp Dispatch Logs
              </h3>
              <p className="text-xs text-gray-500">
                Log of broadcasts delivered via the Baileys Render microservice.
              </p>
            </div>
          </div>

          {logs.length === 0 ? (
            <div className="p-8 text-center text-gray-400 border border-dashed rounded-xl bg-gray-50 text-xs">
              No WhatsApp broadcasts dispatched yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-gray-200 text-gray-500 font-bold">
                    <th className="pb-2">Date / Time</th>
                    <th className="pb-2">Target</th>
                    <th className="pb-2">Recipients</th>
                    <th className="pb-2">Message Preview</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="py-2.5 font-mono text-[11px]">
                        {new Date(log.timestamp).toLocaleString("en-GB")}
                      </td>
                      <td className="py-2.5 font-bold uppercase text-gray-700">
                        {log.target}
                      </td>
                      <td className="py-2.5 font-semibold text-emerald-700">
                        {log.recipient_count} numbers
                      </td>
                      <td className="py-2.5 text-gray-600 max-w-xs truncate">
                        {log.message_preview}
                      </td>
                      <td className="py-2.5">
                        <span className="rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5">
                          ✓ Sent
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB: GUIDE TEACHERS & SESSIONS */}
      {activeTab === "guides" && (
        <GuideTeacherAssignmentManager
          teachers={teachers}
          students={students}
          batches={batches}
          initialAssignments={guideAssignments}
          initialSessions={sessionsRegistry}
          onNotify={showToast}
          onAssignmentsUpdated={setGuideAssignments}
          onSessionsUpdated={setSessionsRegistry}
        />
      )}

      {/* TAB 4: AUTOMATION & CRON-JOB SETUP */}
      {activeTab === "automation" && (
        <div className="space-y-6">
          {/* Manual Trigger & Preview Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-extrabold text-base text-gray-900">
                  🏫 Daily Late & Absent Attendance Check (Auto-Skips Holidays)
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Checks today&apos;s attendance in Asia/Dhaka time. Automatically skips weekly off-days (e.g. Friday/Saturday) and published college holidays, and queues personalized WhatsApp alerts for late and absent students.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  disabled={isRunningAttCheck}
                  onClick={() => handleRunDailyAttendance(true)}
                  className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-xs font-bold text-gray-800 transition cursor-pointer"
                >
                  {isRunningAttCheck ? "⏳ Checking..." : "👁️ Preview Today's Alerts"}
                </button>
                <button
                  type="button"
                  disabled={isRunningAttCheck}
                  onClick={() => handleRunDailyAttendance(false)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  {isRunningAttCheck ? "⏳ Dispatching..." : "🚀 Send Late & Absent Alerts Now"}
                </button>
              </div>
            </div>

            {attendanceCheckResult && (
              <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-gray-900">
                    📅 Date: {attendanceCheckResult.formatted_date} ({attendanceCheckResult.day_of_week})
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      attendanceCheckResult.skipped
                        ? "bg-amber-100 text-amber-800"
                        : attendanceCheckResult.success
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {attendanceCheckResult.skipped
                      ? attendanceCheckResult.reason
                      : attendanceCheckResult.success
                      ? "Check Completed"
                      : attendanceCheckResult.error}
                  </span>
                </div>

                {!attendanceCheckResult.skipped && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div className="bg-white p-2.5 rounded-lg border border-gray-200">
                      <div className="text-lg font-extrabold text-gray-900">
                        {attendanceCheckResult.stats.total_active_students}
                      </div>
                      <div className="text-[10px] text-gray-500">Active Students</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-emerald-200">
                      <div className="text-lg font-extrabold text-emerald-700">
                        {attendanceCheckResult.stats.present_count}
                      </div>
                      <div className="text-[10px] text-emerald-700">Present</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-amber-200">
                      <div className="text-lg font-extrabold text-amber-600">
                        {attendanceCheckResult.stats.late_alerts_queued}
                      </div>
                      <div className="text-[10px] text-amber-700">Late Alerts</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-red-200">
                      <div className="text-lg font-extrabold text-red-600">
                        {attendanceCheckResult.stats.absent_alerts_queued}
                      </div>
                      <div className="text-[10px] text-red-700">Absent Alerts</div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-gray-200">
                      <div className="text-lg font-extrabold text-gray-500">
                        {attendanceCheckResult.stats.already_notified_skipped}
                      </div>
                      <div className="text-[10px] text-gray-500">Already Notified</div>
                    </div>
                  </div>
                )}

                {attendanceCheckResult.messages && attendanceCheckResult.messages.length > 0 && (
                  <div className="max-h-56 overflow-y-auto bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
                    {attendanceCheckResult.messages.map((m) => (
                      <div key={`${m.student_id}-${m.type}`} className="flex items-center justify-between px-3 py-2">
                        <div>
                          <span className="font-bold text-gray-800">{m.student_name}</span>
                          <span className="text-gray-400 ml-1.5">
                            (Roll {m.roll} • {m.student_code})
                          </span>
                          {m.guide_teacher_name && (
                            <span
                              className={`ml-2 inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                m.session_id === DEFAULT_COLLEGE_SESSION_ID ||
                                m.guide_teacher_name === "Main College WhatsApp" ||
                                m.guide_teacher_name === "College Official"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-indigo-50 text-indigo-700 border border-indigo-200"
                              }`}
                            >
                              {m.session_id === DEFAULT_COLLEGE_SESSION_ID ||
                              m.guide_teacher_name === "Main College WhatsApp" ||
                              m.guide_teacher_name === "College Official"
                                ? "🏛️ Main College WhatsApp"
                                : `👨‍🏫 ${m.guide_teacher_name}`}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-600">{m.number}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              m.type === "late"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-800"
                            }`}
                          >
                            {m.type}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cron-Job.org Endpoint URLs Card */}
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-xs space-y-4">
            <div>
              <h3 className="font-extrabold text-base text-gray-900">
                ⏰ Scheduled Cron Endpoints (for console.cron-job.org)
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Configure these URLs in <strong>cron-job.org</strong> so Render automatically wakes up and logs in from Supabase each morning, and automatically sends Late/Absent attendance alerts at your chosen school hour.
              </p>
            </div>

            {!settings.service_url ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-semibold">
                ⚠️ Enter your Render Web Service URL in <strong>⚙️ Settings</strong> first to generate your live copy-paste Cron URLs.
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                {[
                  {
                    title: "1. Morning Auto-Login / Warmup (Run daily at 7:45 AM / 8:00 AM)",
                    desc: "Wakes Render after overnight reset, downloads your WhatsApp session from Supabase, and logs in automatically so gate scans & messages send with zero delay.",
                    url: `${settings.service_url}/login`,
                    method: "GET",
                  },
                  {
                    title: "2. Daily Late & Absent Attendance Alerts (Run daily at 10:00 AM / 10:30 AM)",
                    desc: "Checks today's attendance, automatically skips holidays & weekly off-days, and sends WhatsApp messages for Late and Absent students.",
                    url: `${settings.service_url}/check-attendance?key=${encodeURIComponent(settings.api_key)}`,
                    method: "GET",
                  },
                  {
                    title: "3. 24/7 Keep-Alive Ping (Optional: Every 10 minutes)",
                    desc: "Prevents Render Free tier from going to sleep during college hours.",
                    url: `${settings.service_url}/cron`,
                    method: "GET",
                  },
                ].map((item) => (
                  <div key={item.title} className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-gray-900">{item.title}</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-bold">
                        {item.method}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600">{item.desc}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <code className="flex-1 bg-white border border-gray-300 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-gray-800 overflow-x-auto">
                        {item.url}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(item.url, item.title)}
                        className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        Copy
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* IN-WEBSITE QR SCANNER MODAL (MAIN COLLEGE SESSION) */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-5 shadow-2xl border border-gray-200 space-y-3">
            <div className="flex items-center justify-between border-b pb-2.5">
              <h3 className="font-extrabold text-sm text-gray-900">
                📱 Link College Official WhatsApp (In-Website Scanner)
              </h3>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <WhatsAppQrScannerCard
              sessionId={DEFAULT_COLLEGE_SESSION_ID}
              title="Main College Official WhatsApp"
              subtitle="Used as fallback for unassigned students & college-wide broadcasts."
              ownerMeta={{ owner_type: "college" }}
              initialConnected={statusInfo.connected}
              initialPhone={statusInfo.phone || null}
              autoFetchOnMount={true}
              onStatusChange={(info) => {
                setStatusInfo((prev) => ({
                  ...prev,
                  connected: info.connected,
                  phone: info.phone || null,
                  status: info.status,
                }));
              }}
            />
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 shadow-2xl border border-gray-200 space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-extrabold text-base text-gray-900">
                ⚙️ WhatsApp & Render Microservice Settings
              </h3>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                startTransition(async () => {
                  const fd = new FormData(e.currentTarget);
                  const res = await saveWhatsAppSettingsAction(fd);
                  if (res.success) {
                    setSettings({
                      service_url: ((fd.get("service_url") as string) || "").trim().replace(/\/+$/, ""),
                      api_key: ((fd.get("api_key") as string) || "").trim(),
                      enabled: fd.get("enabled") === "on" || fd.get("enabled") === "true",
                      notify_checkin: fd.get("notify_checkin") === "on" || fd.get("notify_checkin") === "true",
                      notify_checkout: fd.get("notify_checkout") === "on" || fd.get("notify_checkout") === "true",
                      notify_late: fd.get("notify_late") === "on" || fd.get("notify_late") === "true",
                      notify_absent: fd.get("notify_absent") === "on" || fd.get("notify_absent") === "true",
                      country_code_prefix: "880",
                    });
                    showToast("success", "Settings saved successfully.");
                    setShowSettingsModal(false);
                  } else {
                    showToast("error", res.error || "Failed to save settings.");
                  }
                });
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  Render Web Service URL:
                </label>
                <input
                  type="url"
                  name="service_url"
                  defaultValue={settings.service_url}
                  placeholder="https://your-app.onrender.com"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
                  required
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  The URL of your deployed Baileys service from the <code>wp test</code> folder.
                </p>
              </div>

              <div>
                <label className="block font-bold text-gray-800 mb-1">
                  API Key (Secret Token):
                </label>
                <input
                  type="password"
                  name="api_key"
                  defaultValue={settings.api_key}
                  placeholder="Enter secret API key"
                  className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none font-mono"
                  required
                />
              </div>

              {/* Automated Attendance Notification Toggles */}
              <div className="border-t pt-3 space-y-2">
                <span className="font-bold text-gray-900 block">
                  Automated RFID Attendance Alerts:
                </span>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="enabled"
                    defaultChecked={settings.enabled}
                    className="rounded text-emerald-600 focus:ring-emerald-500 h-4 w-4"
                  />
                  <span className="font-semibold text-gray-800">
                    Enable WhatsApp notifications globally
                  </span>
                </label>

                <div className="pl-6 space-y-1.5 text-gray-600">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="notify_checkin"
                      defaultChecked={settings.notify_checkin}
                      className="rounded text-emerald-600 h-3.5 w-3.5"
                    />
                    <span>Alert on Check-in / Gate Entry (Present)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="notify_late"
                      defaultChecked={settings.notify_late}
                      className="rounded text-emerald-600 h-3.5 w-3.5"
                    />
                    <span>Alert on Late Arrival</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="notify_absent"
                      defaultChecked={settings.notify_absent}
                      className="rounded text-emerald-600 h-3.5 w-3.5"
                    />
                    <span>Alert on Student Absence (Daily Check)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      name="notify_checkout"
                      defaultChecked={settings.notify_checkout}
                      className="rounded text-emerald-600 h-3.5 w-3.5"
                    />
                    <span>Alert on Campus Departure / Check-out</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-300 text-gray-700 font-bold hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs cursor-pointer"
                >
                  {isPending ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
