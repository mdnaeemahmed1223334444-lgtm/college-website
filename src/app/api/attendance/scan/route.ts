import { NextRequest, NextResponse, after } from "next/server";
import { privateAdmin } from "@/lib/supabase/private-server";
import {
  formatDhakaTime,
  formatDhakaDate,
  formatDhakaDayOfWeek,
  DHAKA_TIMEZONE,
} from "@/lib/utils/datetime";
import {
  getAttendanceTimeSettings,
  DEFAULT_ATTENDANCE_TIME_SETTINGS,
} from "@/features/academic/attendance-settings-queries";
import type { AttendanceTimeSettings } from "@/features/academic/types";
import { sendAttendanceScanEmail } from "@/features/communication/attendance-email-service";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

// Re-used formatter avoids per-request Intl instantiation overhead
const DHAKA_PARTS_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: DHAKA_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

// Short-TTL in-memory caches for warm serverless instances (eliminates redundant RTTs during rush hour)
// Keep attendance settings TTL short (5s) so toggling Attendance Test Mode takes effect right away
const ATT_SETTINGS_TTL_MS = 5_000;
const DEVICE_STATUS_TTL_MS = 30_000;
const ROUTINE_CACHE_TTL_MS = 60_000;
const DUPLICATE_LOCK_TTL_MS = 3_500;

let cachedAttSettings: { value: AttendanceTimeSettings; expiresAt: number } | null = null;
const cachedDeviceActive = new Map<string, { isActive: boolean; expiresAt: number }>();
const cachedRoutines = new Map<string, { data: any[]; expiresAt: number }>();
const inFlightScans = new Map<string, Promise<ScanOutcome>>();
const recentScanGuard = new Map<string, { expiresAt: number; payload: Record<string, any> }>();

interface ScanOutcome {
  status: number;
  body: Record<string, any>;
}

function getDhakaTimeParts() {
  const now = new Date();
  const parts = DHAKA_PARTS_FORMATTER.formatToParts(now);
  const partMap: Record<string, string> = {};
  for (const p of parts) {
    partMap[p.type] = p.value;
  }

  // Guard against environments that emit "24" at midnight
  const rawHour = partMap.hour === "24" ? "00" : partMap.hour;
  const dateStr = `${partMap.year}-${partMap.month}-${partMap.day}`;
  const timeStr = `${rawHour}:${partMap.minute}:${partMap.second}`;
  const hour = parseInt(rawHour, 10);
  const minute = parseInt(partMap.minute, 10);
  const formattedTime12 = formatDhakaTime(timeStr);

  return { now, dateStr, timeStr, hour, minute, formattedTime12 };
}

/**
 * Safely quotes a value for PostgREST `.or(...)` filter expressions so special
 * characters (commas, parentheses, spaces, quotes) cannot break query parsing.
 */
function quotePostgrestValue(val: string): string {
  const escaped = val.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `"${escaped}"`;
}

/**
 * Strips NUL bytes and ASCII control characters that can leak from noisy MIFARE block reads.
 */
function sanitizeCardData(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\x00-\x1F\x7F]/g, "").trim();
}

async function getCachedAttendanceTimeSettings(): Promise<AttendanceTimeSettings> {
  const now = Date.now();
  if (cachedAttSettings && cachedAttSettings.expiresAt > now) {
    return cachedAttSettings.value;
  }
  try {
    const settings = await getAttendanceTimeSettings();
    cachedAttSettings = { value: settings, expiresAt: now + ATT_SETTINGS_TTL_MS };
    return settings;
  } catch {
    return cachedAttSettings?.value ?? DEFAULT_ATTENDANCE_TIME_SETTINGS;
  }
}

async function isDeviceActiveCached(
  privClient: NonNullable<ReturnType<typeof privateAdmin>>,
  deviceId: string
): Promise<boolean> {
  const now = Date.now();
  const cached = cachedDeviceActive.get(deviceId);
  if (cached && cached.expiresAt > now) {
    return cached.isActive;
  }

  const { data: device } = await privClient
    .from("attendance_devices")
    .select("is_active")
    .eq("device_id", deviceId)
    .maybeSingle();

  // Unknown devices default to allowed (preserving existing behavior for new/unregistered device IDs)
  const isActive = device ? Boolean(device.is_active) : true;
  if (cachedDeviceActive.size > 100) cachedDeviceActive.clear();
  cachedDeviceActive.set(deviceId, { isActive, expiresAt: now + DEVICE_STATUS_TTL_MS });
  return isActive;
}

async function getCachedRoutinesForBatch(
  privClient: NonNullable<ReturnType<typeof privateAdmin>>,
  dayOfWeek: string,
  batchId: string | null | undefined
): Promise<any[]> {
  const cacheKey = `${dayOfWeek}:${batchId || "ALL"}`;
  const now = Date.now();
  const cached = cachedRoutines.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  try {
    let query = privClient
      .from("class_routines")
      .select("*")
      .eq("is_published", true)
      .eq("day_of_week", dayOfWeek);

    if (batchId) {
      query = query.or(`batch_id.is.null,batch_id.eq.${batchId}`);
    } else {
      query = query.is("batch_id", null);
    }

    const { data: routines, error } = await query;
    if (error) {
      console.error("Class routines query error:", error.message);
      return [];
    }

    const rows = routines ?? [];
    if (cachedRoutines.size > 100) cachedRoutines.clear();
    cachedRoutines.set(cacheKey, { data: rows, expiresAt: now + ROUTINE_CACHE_TTL_MS });
    return rows;
  } catch {
    return [];
  }
}

function isSpecialSession(r: any): boolean {
  const sub = (r.subject || "").toLowerCase();
  return Boolean(
    r.is_physical_training ||
      r.is_practical ||
      sub.includes("physical training") ||
      sub.includes("(pt)") ||
      sub.includes("practical")
  );
}

function schedulePostScanWork(
  privClient: NonNullable<ReturnType<typeof privateAdmin>>,
  deviceId: string,
  student: any,
  notification?: {
    event: "checkin" | "checkout";
    formattedTime12: string;
    formattedDate: string;
    isLate?: boolean;
    isLeftEarly?: boolean;
    isTestMode?: boolean;
  }
) {
  const tasks: Promise<unknown>[] = [
    Promise.resolve(
      privClient
        .from("attendance_devices")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("device_id", deviceId)
    ).catch((err) => console.error("Device last_seen_at update failed:", err)),
  ];

  if (notification) {
    tasks.push(
      sendAttendanceScanEmail(
        student,
        notification.event,
        notification.formattedTime12,
        notification.formattedDate,
        {
          isLate: notification.isLate ?? false,
          isLeftEarly: notification.isLeftEarly ?? false,
          isTestMode: notification.isTestMode ?? false,
        }
      ).catch((err) =>
        console.error(`Attendance email (${notification.event}) notification failed:`, err)
      )
    );
  }

  // Next.js 15 after(): executes reliably AFTER the HTTP response is flushed to the ESP8266
  after(async () => {
    await Promise.allSettled(tasks);
  });
}

/**
 * GET /api/attendance/scan
 * Handshake / Health-check endpoint for ESP8266 device initialization.
 */
export async function GET(req: NextRequest) {
  const deviceId =
    req.headers.get("x-device-id") || req.nextUrl.searchParams.get("device_id") || "GATE-01";
  const { dateStr, formattedTime12 } = getDhakaTimeParts();

  return NextResponse.json(
    {
      success: true,
      status: "CONNECTED",
      device_id: deviceId,
      server_time: formattedTime12,
      date: dateStr,
      formatted_date: formatDhakaDate(dateStr),
      timezone: DHAKA_TIMEZONE,
      message: "RFID Attendance backend online (Asia/Dhaka Standard Time)",
    },
    { headers: NO_STORE_HEADERS }
  );
}

/**
 * POST /api/attendance/scan
 * Main RFID scan processing endpoint.
 * Accepts:
 *   - card_data: Custom text burned into Card Block 4 (e.g. "HRMDC-26-8503" or student code)
 *   - card_uid: Hardware physical UID (e.g. "6B452254")
 */
export async function POST(req: NextRequest) {
  try {
    const deviceIdHeader = req.headers.get("x-device-id");
    const deviceTokenHeader =
      req.headers.get("x-device-token") ||
      req.headers.get("authorization")?.replace("Bearer ", "");

    const body = await req.json().catch(() => ({}));
    const deviceId = sanitizeCardData(body.device_id || deviceIdHeader || "GATE-01") || "GATE-01";
    const token = sanitizeCardData(body.token || deviceTokenHeader || "");

    // Primary: Custom data written on card (e.g. "HRMDC-26-8503")
    const normalizedData = sanitizeCardData(body.card_data || body.written_data || "");
    // Secondary: Physical hardware UID (e.g. "6B452254")
    const cardUidRaw = typeof (body.card_uid || body.uid) === "string" ? (body.card_uid || body.uid) : "";
    const normalizedUid = cardUidRaw.replace(/[^a-fA-F0-9]/g, "").toUpperCase();

    if (!normalizedData && !normalizedUid) {
      return NextResponse.json(
        {
          success: false,
          status: "INVALID_REQUEST",
          action: "rejected",
          message: "Card data or card UID is required",
        },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const { dateStr, timeStr, hour, minute, formattedTime12 } = getDhakaTimeParts();
    const formattedDate = formatDhakaDate(dateStr);
    const privClient = privateAdmin();

    if (!privClient) {
      // Local fallback when PRIVATE_SUPABASE env vars are not configured
      const displayId = normalizedData || normalizedUid || "STU-2026-1003";
      const isLate = hour > 9 || (hour === 9 && minute > 15);
      const displayStatus = isLate ? "LATE" : "PRESENT";

      return NextResponse.json(
        {
          success: true,
          status: displayStatus,
          action: "check_in",
          already_scanned: false,
          identifier: displayId,
          uid: normalizedUid || "6B452254",
          card_data: normalizedData || "HRMDC-26-8503",
          student_name: "Student",
          student_code: displayId,
          time: formattedTime12,
          date: formattedDate,
          message: `Attendance recorded successfully (${displayStatus} at ${formattedTime12})`,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Load attendance settings (5s warm cache) early so Test Mode bypasses duplicate locks immediately
    const attSettings = await getCachedAttendanceTimeSettings();
    const isTestMode = Boolean(attSettings.test_mode);

    // Coalesce concurrent / rapid double-taps for the same card on the same instance
    const lockKey = `${normalizedData.toLowerCase()}|${normalizedUid}|${dateStr}`;
    const existingInFlight = inFlightScans.get(lockKey);
    if (existingInFlight) {
      const outcome = await existingInFlight;
      return NextResponse.json(outcome.body, {
        status: outcome.status,
        headers: NO_STORE_HEADERS,
      });
    }

    if (!isTestMode) {
      const guardEntry = recentScanGuard.get(lockKey);
      if (guardEntry && guardEntry.expiresAt > Date.now()) {
        return NextResponse.json(
          {
            ...guardEntry.payload,
            action: "duplicate",
            already_scanned: true,
            duplicate_ignored: true,
          },
          { headers: NO_STORE_HEADERS }
        );
      }
    }

    const scanPromise = processScan(privClient, {
      deviceId,
      token,
      normalizedData,
      normalizedUid,
      dateStr,
      timeStr,
      hour,
      minute,
      formattedTime12,
      formattedDate,
      attSettings,
    });

    inFlightScans.set(lockKey, scanPromise);
    try {
      const outcome = await scanPromise;
      if (!isTestMode && outcome.status === 200 && outcome.body.success) {
        if (recentScanGuard.size > 500) recentScanGuard.clear();
        recentScanGuard.set(lockKey, {
          expiresAt: Date.now() + DUPLICATE_LOCK_TTL_MS,
          payload: outcome.body,
        });
      }
      return NextResponse.json(outcome.body, {
        status: outcome.status,
        headers: NO_STORE_HEADERS,
      });
    } finally {
      inFlightScans.delete(lockKey);
    }
  } catch (err: any) {
    console.error("Attendance scan API error:", err);
    return NextResponse.json(
      {
        success: false,
        status: "NETWORK_ERROR",
        action: "rejected",
        message: "Internal server error occurred while processing scan",
      },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

async function processScan(
  privClient: NonNullable<ReturnType<typeof privateAdmin>>,
  ctx: {
    deviceId: string;
    token: string;
    normalizedData: string;
    normalizedUid: string;
    dateStr: string;
    timeStr: string;
    hour: number;
    minute: number;
    formattedTime12: string;
    formattedDate: string;
    attSettings: AttendanceTimeSettings;
  }
): Promise<ScanOutcome> {
  const {
    deviceId,
    normalizedData,
    normalizedUid,
    dateStr,
    timeStr,
    hour,
    minute,
    formattedTime12,
    formattedDate,
    attSettings,
  } = ctx;
  const isTestMode = Boolean(attSettings.test_mode);

  // Step 1 (1 parallel RTT): Device active check + Student resolution (rfid_card_id / student_code combined)
  const studentFilters: string[] = [];
  if (normalizedData) {
    const qData = quotePostgrestValue(normalizedData);
    studentFilters.push(
      `rfid_card_id.ilike.${qData}`,
      `rfid_card_data.ilike.${qData}`,
      `student_code.ilike.${qData}`
    );
  }
  if (normalizedUid && normalizedUid.toLowerCase() !== normalizedData.toLowerCase()) {
    const qUid = quotePostgrestValue(normalizedUid);
    studentFilters.push(`rfid_card_id.ilike.${qUid}`);
  }

  const studentQuery = privClient
    .from("students")
    .select(
      "id, student_code, full_name, roll, status, email, rfid_card_id, rfid_card_data, batch_id, study_group, notes"
    )
    .or(studentFilters.join(","))
    .limit(5);

  const [deviceActive, studentRes] = await Promise.all([
    isDeviceActiveCached(privClient, deviceId),
    studentQuery,
  ]);

  if (!deviceActive) {
    return {
      status: 403,
      body: {
        success: false,
        status: "DEVICE_DISABLED",
        action: "rejected",
        message: "Gate scanner device is inactive",
      },
    };
  }

  if (studentRes.error) {
    console.error("Student lookup failed:", studentRes.error);
    throw studentRes.error;
  }

  const candidates = studentRes.data ?? [];
  let student: any = null;

  // Priority 1: Written card_data match — check dedicated RFID Code (rfid_card_id) first, then legacy rfid_card_data / student_code
  if (normalizedData) {
    const targetData = normalizedData.toLowerCase();
    student =
      candidates.find((s) => s.rfid_card_id?.toLowerCase() === targetData) ??
      candidates.find((s) => s.rfid_card_data?.toLowerCase() === targetData) ??
      candidates.find((s) => s.student_code?.toLowerCase() === targetData) ??
      null;
  }

  // Priority 2: Fallback to physical hardware UID
  if (!student && normalizedUid) {
    const targetUid = normalizedUid.toLowerCase();
    student =
      candidates.find((s) => s.rfid_card_id?.toLowerCase() === targetUid) ?? null;
  }

  // Check UNREGISTERED_CARD
  if (!student) {
    const displayId = normalizedData || normalizedUid;
    return {
      status: 200,
      body: {
        success: false,
        status: "UNREGISTERED_CARD",
        action: "rejected",
        identifier: displayId,
        uid: normalizedUid,
        card_data: normalizedData,
        time: formattedTime12,
        date: formattedDate,
        message: normalizedData
          ? `Card data '${normalizedData}' is not registered`
          : "This card is not registered to any student",
      },
    };
  }

  // Check INACTIVE_CARD
  if (student.status !== "active") {
    return {
      status: 200,
      body: {
        success: false,
        status: "INACTIVE_CARD",
        action: "rejected",
        identifier: normalizedData || normalizedUid,
        uid: normalizedUid,
        card_data: normalizedData,
        student_name: student.full_name,
        student_code: student.student_code,
        time: formattedTime12,
        date: formattedDate,
        message: "This student account is suspended/inactive",
      },
    };
  }

  // Step 2 (1 parallel RTT): Fetch today's attendance record + batch routines (cached per day+batch)
  const dayOfWeek = formatDhakaDayOfWeek(dateStr);
  const currentMinutes = hour * 60 + minute;

  const [recentScanRes, allBatchRoutines] = await Promise.all([
    privClient
      .from("student_attendance")
      .select("id, scan_timestamp, updated_at, in_time, out_time, status, remarks")
      .eq("student_id", student.id)
      .eq("date", dateStr)
      .order("scan_timestamp", { ascending: false })
      .limit(1)
      .maybeSingle(),
    getCachedRoutinesForBatch(privClient, dayOfWeek, student.batch_id),
  ]);

  if (recentScanRes.error) {
    console.error("Recent attendance lookup failed:", recentScanRes.error);
    throw recentScanRes.error;
  }

  const recentScan = recentScanRes.data;
  const nowIso = new Date().toISOString();

  // Handle existing attendance record today (skipped when Attendance Test Mode is ON so repeated test scans always submit)
  if (!isTestMode && recentScan && recentScan.status !== "absent") {
    const lastActionTimestamp = recentScan.out_time
      ? recentScan.updated_at || recentScan.scan_timestamp
      : recentScan.scan_timestamp;
    const lastScanTime = new Date(lastActionTimestamp).getTime();
    const diffSeconds = (Date.now() - lastScanTime) / 1000;

    // If card was tapped within 180 seconds (3 mins), ignore duplicate tap
    if (diffSeconds < 180) {
      const isCheckoutDup = Boolean(recentScan.out_time);
      const displayStatus = isCheckoutDup
        ? "DEPARTED"
        : recentScan.status === "late"
        ? "LATE"
        : "PRESENT";
      const displayTime = formatDhakaTime(
        isCheckoutDup ? recentScan.out_time : recentScan.in_time
      );

      return {
        status: 200,
        body: {
          success: true,
          status: displayStatus,
          action: "duplicate",
          already_scanned: true,
          duplicate_ignored: true,
          identifier: normalizedData || student.student_code,
          uid: normalizedUid,
          card_data: normalizedData,
          student_name: student.full_name,
          student_code: student.student_code,
          time: displayTime,
          date: formattedDate,
          message: isCheckoutDup
            ? `Departure already recorded today at ${displayTime} (Duplicate scan ignored)`
            : `Attendance already recorded today at ${displayTime} (Duplicate scan ignored)`,
        },
      };
    }

    const routineRecords = allBatchRoutines.filter(
      (r: any) => !r.study_group || r.study_group === student.study_group
    );

    // Check if current scan is during a Physical Training (PT) or Practical class period
    const currentHHMM = timeStr.slice(0, 5);
    const isPtOrPracticalClassNow = routineRecords.some(
      (r: any) =>
        isSpecialSession(r) &&
        r.start_time?.slice(0, 5) <= currentHHMM &&
        r.end_time?.slice(0, 5) >= currentHHMM
    );

    // PT / Practical class scan check: not counted as standard theory dismissal gate
    if (isPtOrPracticalClassNow) {
      schedulePostScanWork(privClient, deviceId, student);
      return {
        status: 200,
        body: {
          success: true,
          status: "ACTIVITY_SESSION",
          action: "activity",
          already_scanned: false,
          identifier: normalizedData || student.student_code,
          uid: normalizedUid,
          card_data: normalizedData,
          student_name: student.full_name,
          student_code: student.student_code,
          time: formattedTime12,
          date: formattedDate,
          message: `Practical / PT session scan recorded at ${formattedTime12}. Not counted as departure.`,
        },
      };
    }

    // Subsequent scan: CHECK-OUT / GETTING OUT OF COLLEGE
    const regularTheoryClasses = routineRecords.filter((r: any) => !isSpecialSession(r));

    let expectedExitTime = attSettings.exit_time_default || "13:30";
    const targetClasses =
      regularTheoryClasses.length > 0 ? regularTheoryClasses : routineRecords;
    if (targetClasses.length > 0) {
      const sortedByEnd = [...targetClasses].sort((a: any, b: any) =>
        (b.end_time || "").localeCompare(a.end_time || "")
      );
      if (sortedByEnd[0]?.end_time) {
        expectedExitTime = sortedByEnd[0].end_time.slice(0, 5);
      }
    }

    const [exitHour, exitMin] = expectedExitTime.split(":").map(Number);
    const expectedExitMinutes =
      (Number.isFinite(exitHour) ? exitHour : 13) * 60 +
      (Number.isFinite(exitMin) ? exitMin : 30);
    const earlyThreshold = attSettings.exit_early_threshold_minutes ?? 15;
    const isLeftEarly = currentMinutes < expectedExitMinutes - earlyThreshold;

    // Keep base check-in remark cleanly without infinitely stacking "| Departed at ..."
    const baseRemark = (recentScan.remarks || "Check-in").split(" | ")[0];
    const checkoutRemarks = isLeftEarly
      ? `${baseRemark} | Left early at ${formattedTime12} (Expected: ${formatDhakaTime(expectedExitTime)})`
      : `${baseRemark} | Departed at ${formattedTime12}`;

    const { error: updateErr } = await privClient
      .from("student_attendance")
      .update({
        out_time: timeStr,
        remarks: checkoutRemarks,
        updated_at: nowIso,
      })
      .eq("id", recentScan.id);

    if (updateErr) {
      console.error("Failed to update checkout attendance record:", updateErr);
      throw updateErr;
    }

    // Background work via after(): device last_seen_at + Email departure alert
    schedulePostScanWork(privClient, deviceId, student, {
      event: "checkout",
      formattedTime12,
      formattedDate,
      isLeftEarly,
      isTestMode: false,
    });

    const displayStatus = isLeftEarly ? "LEFT_EARLY" : "DEPARTED";

    return {
      status: 200,
      body: {
        success: true,
        status: displayStatus,
        action: "check_out",
        already_scanned: false,
        identifier: normalizedData || student.student_code,
        uid: normalizedUid,
        card_data: normalizedData,
        student_name: student.full_name,
        student_code: student.student_code,
        time: formattedTime12,
        date: formattedDate,
        message: isLeftEarly
          ? `Early departure: Student left early at ${formattedTime12} (Scheduled regular class end: ${formatDhakaTime(expectedExitTime)})`
          : `Check-out recorded successfully at ${formattedTime12}. Goodbye!`,
      },
    };
  }

  // Step 3: First scan of the day (or upgrading a pre-marked 'absent' row): ENTRY / CHECK-IN
  const [eHour, eMinute] = (attSettings.entry_time || "09:00").split(":").map(Number);
  const entryCutoffMinutes =
    (Number.isFinite(eHour) ? eHour : 9) * 60 +
    (Number.isFinite(eMinute) ? eMinute : 0) +
    (attSettings.entry_grace_minutes ?? 15);
  const isLate = currentMinutes > entryCutoffMinutes;
  const scanStatus: "present" | "late" = isLate ? "late" : "present";
  const displayStatus = isLate ? "LATE" : "PRESENT";
  const checkinRemarks = isLate
    ? `Late arrival at ${formattedTime12} (Gate entry: ${formatDhakaTime(attSettings.entry_time)})${isTestMode ? " [TEST MODE]" : ""}`
    : `Gate check-in at ${formattedTime12}${isTestMode ? " [TEST MODE]" : ""}`;

  if (!isTestMode && recentScan && recentScan.status === "absent") {
    const { error: upgradeErr } = await privClient
      .from("student_attendance")
      .update({
        in_time: timeStr,
        status: scanStatus,
        rfid_card_id: normalizedUid || normalizedData || "UNKNOWN",
        device_id: deviceId,
        scan_timestamp: nowIso,
        updated_at: nowIso,
        remarks: checkinRemarks,
      })
      .eq("id", recentScan.id);

    if (upgradeErr) {
      console.error("Failed to update absent attendance record to check-in:", upgradeErr);
      throw upgradeErr;
    }
  } else {
    const { error: insertErr } = await privClient.from("student_attendance").insert({
      student_id: student.id,
      date: dateStr,
      in_time: timeStr,
      status: scanStatus,
      rfid_card_id: normalizedUid || normalizedData || "UNKNOWN",
      device_id: deviceId,
      scan_timestamp: nowIso,
      remarks: checkinRemarks,
    });

    if (insertErr) {
      console.error("Failed to insert attendance record:", insertErr);
      throw insertErr;
    }
  }

  // Background work via after(): device last_seen_at + Attendance Email alert
  schedulePostScanWork(privClient, deviceId, student, {
    event: "checkin",
    formattedTime12,
    formattedDate,
    isLate,
    isTestMode,
  });

  return {
    status: 200,
    body: {
      success: true,
      status: displayStatus,
      action: "check_in",
      already_scanned: false,
      duplicate_ignored: false,
      test_mode: isTestMode,
      identifier: student.student_code,
      student_name: student.full_name,
      student_code: student.student_code,
      time: formattedTime12,
      date: formattedDate,
      message: isLate
        ? `Recorded as LATE: Arrival at ${formattedTime12}${isTestMode ? " (Test Mode)" : ` (Standard arrival: ${formatDhakaTime(attSettings.entry_time)})`}`
        : `Attendance recorded successfully: PRESENT at ${formattedTime12}${isTestMode ? " (Test Mode)" : ""}`,
    },
  };
}
