import { NextRequest, NextResponse, after } from "next/server";
import { getAttendanceRecords, getAttendanceStats, getGateDevices } from "@/features/attendance/queries";
import { getAttendanceTimeSettings } from "@/features/academic/attendance-settings-queries";
import { requireRole } from "@/lib/auth/current-user";
import { privateAdmin } from "@/lib/supabase/private-server";
import { formatDhakaDate, formatDhakaTime, getDhakaDate } from "@/lib/utils/datetime";
import { sendAttendanceScanEmail } from "@/features/communication/attendance-email-service";
import type { AttendanceStatus } from "@/features/attendance/types";

export const dynamic = "force-dynamic";

const VALID_STATUSES = new Set<AttendanceStatus>(["present", "late", "absent", "leave"]);

function normalizeTimeValue(raw?: string | null, fallback?: string): string | null {
  const trimmed = (raw || "").trim();
  if (!trimmed) return fallback ?? null;
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return trimmed;
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00`;
  return fallback ?? null;
}

export async function GET(req: NextRequest) {
  try {
    const searchParams = req.nextUrl.searchParams;
    const date = searchParams.get("date") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;
    const month = searchParams.get("month") || undefined;
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;
    const studentId = searchParams.get("studentId") || undefined;
    const studentCode = searchParams.get("studentCode") || undefined;
    const batchId = searchParams.get("batchId") || undefined;
    const studyGroup = searchParams.get("studyGroup") || undefined;

    const [records, stats, devices, attSettings] = await Promise.all([
      getAttendanceRecords({
        date,
        startDate,
        endDate,
        month,
        status,
        search,
        studentId,
        studentCode,
        batchId,
        studyGroup,
      }),
      getAttendanceStats(date),
      getGateDevices(),
      getAttendanceTimeSettings(),
    ]);

    // Never expose private RFID codes in attendance API responses
    const safeRecords = records.map((r) => ({ ...r, rfid_card_id: "" }));

    return NextResponse.json({
      success: true,
      records: safeRecords,
      stats,
      devices,
      testMode: Boolean(attSettings.test_mode),
    });
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: err?.message || "Failed to fetch attendance data",
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/attendance/records — Admin manually adds an attendance record.
 */
export async function POST(req: NextRequest) {
  try {
    await requireRole(["admin"]);
  } catch (authErr: any) {
    return NextResponse.json(
      { success: false, error: authErr?.message || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const studentId = typeof body.student_id === "string" ? body.student_id.trim() : "";
    const date = typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date.trim())
      ? body.date.trim()
      : getDhakaDate();
    const rawStatus = typeof body.status === "string" ? body.status.trim().toLowerCase() : "present";
    const status: AttendanceStatus = VALID_STATUSES.has(rawStatus as AttendanceStatus)
      ? (rawStatus as AttendanceStatus)
      : "present";
    const defaultInTime = status === "absent" || status === "leave" ? "00:00:00" : "09:00:00";
    const inTime = normalizeTimeValue(body.in_time, defaultInTime) || defaultInTime;
    const outTime = normalizeTimeValue(body.out_time);
    const remarks =
      typeof body.remarks === "string" && body.remarks.trim()
        ? body.remarks.trim()
        : "Manual entry by Admin";
    const sendEmail = Boolean(body.send_email);

    if (!studentId) {
      return NextResponse.json(
        { success: false, error: "Please select a student." },
        { status: 400 }
      );
    }

    const privClient = privateAdmin();
    if (!privClient) {
      return NextResponse.json(
        { success: false, error: "Private attendance database is not configured." },
        { status: 500 }
      );
    }

    const { data: student, error: stuErr } = await privClient
      .from("students")
      .select("id, student_code, full_name, roll, email, notes")
      .eq("id", studentId)
      .maybeSingle();

    if (stuErr || !student) {
      return NextResponse.json(
        { success: false, error: "Selected student not found." },
        { status: 404 }
      );
    }

    const nowIso = new Date().toISOString();
    const { data: inserted, error: insertErr } = await privClient
      .from("student_attendance")
      .insert({
        student_id: student.id,
        date,
        in_time: inTime,
        out_time: outTime,
        status,
        rfid_card_id: "MANUAL",
        device_id: "ADMIN-MANUAL",
        scan_timestamp: nowIso,
        remarks,
        updated_at: nowIso,
      })
      .select("id")
      .single();

    if (insertErr) {
      return NextResponse.json(
        { success: false, error: insertErr.message },
        { status: 500 }
      );
    }

    if (sendEmail) {
      const formattedDate = formatDhakaDate(date);
      const formattedTime = formatDhakaTime(inTime);
      after(async () => {
        await sendAttendanceScanEmail(student, "manual", formattedTime, formattedDate, {
          isLate: status === "late",
          manualStatus: status,
        }).catch((err) => console.error("Manual attendance email failed:", err));
      });
    }

    return NextResponse.json({
      success: true,
      id: inserted?.id,
      message: `Attendance added for ${student.full_name} (${status.toUpperCase()} on ${formatDhakaDate(date)}).`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to add attendance record" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/attendance/records — Admin edits an existing attendance record.
 */
export async function PATCH(req: NextRequest) {
  try {
    await requireRole(["admin"]);
  } catch (authErr: any) {
    return NextResponse.json(
      { success: false, error: authErr?.message || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json(
        { success: false, error: "Attendance record ID is required." },
        { status: 400 }
      );
    }

    const rawStatus = typeof body.status === "string" ? body.status.trim().toLowerCase() : "";
    if (!VALID_STATUSES.has(rawStatus as AttendanceStatus)) {
      return NextResponse.json(
        { success: false, error: "Valid status (present, late, absent, leave) is required." },
        { status: 400 }
      );
    }

    const privClient = privateAdmin();
    if (!privClient) {
      return NextResponse.json(
        { success: false, error: "Private attendance database is not configured." },
        { status: 500 }
      );
    }

    const updatePayload: Record<string, any> = {
      status: rawStatus,
      updated_at: new Date().toISOString(),
    };

    if (typeof body.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.date.trim())) {
      updatePayload.date = body.date.trim();
    }

    const normalizedIn = normalizeTimeValue(body.in_time);
    if (normalizedIn) {
      updatePayload.in_time = normalizedIn;
    }

    if (body.out_time !== undefined) {
      updatePayload.out_time = normalizeTimeValue(body.out_time);
    }

    if (typeof body.remarks === "string") {
      updatePayload.remarks = body.remarks.trim();
    }

    const { error } = await privClient
      .from("student_attendance")
      .update(updatePayload)
      .eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Attendance record updated successfully.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to update attendance record" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/attendance/records?id=<uuid> — Admin deletes an attendance record.
 */
export async function DELETE(req: NextRequest) {
  try {
    await requireRole(["admin"]);
  } catch (authErr: any) {
    return NextResponse.json(
      { success: false, error: authErr?.message || "Unauthorized" },
      { status: 401 }
    );
  }

  try {
    let id = (req.nextUrl.searchParams.get("id") || "").trim();
    if (!id) {
      const body = await req.json().catch(() => ({}));
      id = typeof body.id === "string" ? body.id.trim() : "";
    }

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Attendance record ID is required." },
        { status: 400 }
      );
    }

    const privClient = privateAdmin();
    if (!privClient) {
      return NextResponse.json(
        { success: false, error: "Private attendance database is not configured." },
        { status: 500 }
      );
    }

    const { error } = await privClient
      .from("student_attendance")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: "Attendance record deleted successfully.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to delete attendance record" },
      { status: 500 }
    );
  }
}
