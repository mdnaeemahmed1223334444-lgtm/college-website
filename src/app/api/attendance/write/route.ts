import { NextRequest, NextResponse } from "next/server";
import { privateAdmin } from "@/lib/supabase/private-server";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

// In-memory queue fallback for local development without DB
let inMemoryPendingWrite: {
  deviceId: string;
  data: string;
  status: string;
  uid?: string;
} | null = null;

function sanitizeText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/[\x00-\x1F\x7F]/g, "").trim();
}

/**
 * GET /api/attendance/write?device_id=GATE-01
 * Polled by ESP8266 when connected to Wi-Fi to check if the main website
 * wants it to burn student data onto an RFID card.
 * Keeps JSON response minimal so ESP8266 parses it quickly within a small buffer.
 */
export async function GET(req: NextRequest) {
  try {
    const deviceId =
      sanitizeText(req.nextUrl.searchParams.get("device_id") || "GATE-01") || "GATE-01";
    const compact = req.nextUrl.searchParams.get("compact") === "1";
    const privClient = privateAdmin();

    if (privClient) {
      const selectCols = compact
        ? "pending_write_data, write_status"
        : "pending_write_data, write_status, last_written_uid, last_written_data";

      const { data: device, error } = await privClient
        .from("attendance_devices")
        .select(selectCols)
        .eq("device_id", deviceId)
        .maybeSingle();

      if (error) {
        console.error("Attendance write poll error:", error.message);
        return NextResponse.json(
          { pending: false, status: "error" },
          { status: 500, headers: NO_STORE_HEADERS }
        );
      }

      const row = device as {
        pending_write_data?: string | null;
        write_status?: string | null;
        last_written_uid?: string | null;
        last_written_data?: string | null;
      } | null;

      if (row && row.write_status === "pending" && row.pending_write_data) {
        return NextResponse.json(
          {
            pending: true,
            data: row.pending_write_data,
            status: "pending",
          },
          { headers: NO_STORE_HEADERS }
        );
      }

      if (compact) {
        return NextResponse.json(
          {
            pending: false,
            status: row?.write_status || "idle",
          },
          { headers: NO_STORE_HEADERS }
        );
      }

      return NextResponse.json(
        {
          pending: false,
          status: row?.write_status || "idle",
          last_written_uid: row?.last_written_uid || null,
          last_written_data: row?.last_written_data || null,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    // Fallback (no DB configured)
    if (
      inMemoryPendingWrite &&
      inMemoryPendingWrite.deviceId === deviceId &&
      inMemoryPendingWrite.status === "pending"
    ) {
      return NextResponse.json(
        {
          pending: true,
          data: inMemoryPendingWrite.data,
          status: "pending",
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      compact
        ? { pending: false, status: inMemoryPendingWrite?.status || "idle" }
        : {
            pending: false,
            status: inMemoryPendingWrite?.status || "idle",
            last_written_uid: inMemoryPendingWrite?.uid || null,
          },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error("Attendance write GET error:", err);
    return NextResponse.json(
      { pending: false, status: "error" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

/**
 * POST /api/attendance/write
 * Used by:
 *   1. Website Admin: Queue a card write for a student:
 *      { "action": "queue", "device_id": "GATE-01", "student_code": "DMC-2026-102" }
 *   2. ESP8266 Scanner: Report write completion:
 *      { "action": "complete", "device_id": "GATE-01", "uid": "A1B2C3D4", "written_data": "DMC-2026-102" }
 *   3. Admin / ESP8266: Cancel or report failed write:
 *      { "action": "cancel" | "failed", "device_id": "GATE-01" }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = sanitizeText(body.action || "queue").toLowerCase();
    const deviceId = sanitizeText(body.device_id || "GATE-01") || "GATE-01";
    const dataToWrite = sanitizeText(
      body.data_to_write || body.written_data || body.student_code || ""
    );
    const rawUid = typeof (body.uid || body.card_uid) === "string" ? (body.uid || body.card_uid) : "";
    const uid = rawUid.replace(/[^a-fA-F0-9]/g, "").toUpperCase();

    const privClient = privateAdmin();

    if (action === "queue") {
      if (!dataToWrite) {
        return NextResponse.json(
          { success: false, message: "Data to write is required" },
          { status: 400, headers: NO_STORE_HEADERS }
        );
      }

      if (privClient) {
        const { error } = await privClient
          .from("attendance_devices")
          .update({
            pending_write_data: dataToWrite,
            write_status: "pending",
          })
          .eq("device_id", deviceId);

        if (error) {
          console.error("Failed to queue RFID card write:", error.message);
          return NextResponse.json(
            { success: false, message: "Failed to queue card write command" },
            { status: 500, headers: NO_STORE_HEADERS }
          );
        }
      }

      inMemoryPendingWrite = { deviceId, data: dataToWrite, status: "pending" };

      return NextResponse.json(
        {
          success: true,
          status: "PENDING_TAP",
          message: `Command sent to ${deviceId}. Please tap an RFID card on the reader now to write '${dataToWrite}'.`,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (action === "complete") {
      if (privClient) {
        const nowIso = new Date().toISOString();
        const updates: Promise<any>[] = [
          Promise.resolve(
            privClient
              .from("attendance_devices")
              .update({
                pending_write_data: null,
                write_status: "success",
                last_written_uid: uid || null,
                last_written_data: dataToWrite || null,
                last_written_at: nowIso,
                last_seen_at: nowIso,
              })
              .eq("device_id", deviceId)
          ),
        ];

        // Parallelize linking this card to the student in students table (match either rfid_card_id or student_code)
        if (dataToWrite) {
          const escaped = dataToWrite.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
          updates.push(
            (async () => {
              const { data: matched } = await privClient
                .from("students")
                .select("id, rfid_card_id")
                .or(`rfid_card_id.ilike."${escaped}",student_code.ilike."${escaped}"`)
                .limit(1)
                .maybeSingle();

              if (!matched) return { error: null };

              const studentPayload: Record<string, string> = {
                rfid_card_data: dataToWrite,
              };
              // Only set rfid_card_id if the student doesn't already have an explicit RFID Code assigned
              if (!matched.rfid_card_id) {
                studentPayload.rfid_card_id = dataToWrite || uid;
              }
              return privClient
                .from("students")
                .update(studentPayload)
                .eq("id", matched.id);
            })()
          );
        }

        const results = await Promise.all(updates);
        for (const res of results) {
          if (res?.error) {
            console.error("RFID write completion DB error:", res.error.message);
          }
        }
      }

      inMemoryPendingWrite = {
        deviceId,
        data: dataToWrite,
        status: "success",
        uid,
      };

      return NextResponse.json(
        {
          success: true,
          message: `Card burned and linked successfully for '${dataToWrite}' (UID: ${uid})`,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    if (action === "cancel" || action === "failed") {
      const nextStatus = action === "failed" ? "failed" : "idle";
      if (privClient) {
        const { error } = await privClient
          .from("attendance_devices")
          .update({
            pending_write_data: null,
            write_status: nextStatus,
          })
          .eq("device_id", deviceId);

        if (error) {
          console.error(`Failed to mark RFID write as ${nextStatus}:`, error.message);
          return NextResponse.json(
            { success: false, message: `Failed to update write status to ${nextStatus}` },
            { status: 500, headers: NO_STORE_HEADERS }
          );
        }
      }

      inMemoryPendingWrite = {
        deviceId,
        data: "",
        status: nextStatus,
      };

      return NextResponse.json(
        {
          success: true,
          status: nextStatus,
          message: `Pending card write marked as ${nextStatus} for ${deviceId}`,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    return NextResponse.json(
      { success: false, message: "Invalid action" },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error("Attendance write POST error:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Internal server error" },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
