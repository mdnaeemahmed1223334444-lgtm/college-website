"use server";
import { revalidatePath } from "next/cache";
import { mainAdmin } from "@/lib/supabase/main-server";
import { requireRole } from "@/lib/auth/current-user";
import type { AttendanceTimeSettings } from "./types";
import { getAttendanceTimeSettings } from "./attendance-settings-queries";

export { getAttendanceTimeSettings };

export async function saveAttendanceTimeSettingsAction(
  _prev: { success?: boolean; error?: string } | null,
  formData: FormData
): Promise<{ success?: boolean; error?: string }> {
  try {
    await requireRole(["admin"]);
  } catch (authErr: any) {
    return { error: authErr.message || "Unauthorized" };
  }

  const supabase = mainAdmin();
  if (!supabase) return { error: "Database connection failed" };

  const entry_time = (formData.get("entry_time") as string) || "09:00";
  const entry_grace_minutes = parseInt(formData.get("entry_grace_minutes") as string, 10) || 15;
  const exit_time_default = (formData.get("exit_time_default") as string) || "13:30";
  const exit_early_threshold_minutes = parseInt(formData.get("exit_early_threshold_minutes") as string, 10) || 15;

  const allDays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const weekly_off_days = allDays.filter((d) => formData.get(`off_${d}`) === "on");
  const current = await getAttendanceTimeSettings();
  const hasTestModeField = formData.has("test_mode_present");
  const test_mode = hasTestModeField
    ? formData.get("test_mode") === "on" || formData.get("test_mode") === "true"
    : Boolean(current.test_mode);

  const settings: AttendanceTimeSettings = {
    entry_time,
    entry_grace_minutes,
    exit_time_default,
    exit_early_threshold_minutes,
    weekly_off_days,
    test_mode,
  };

  try {
    const { error } = await supabase.from("site_settings").upsert(
      {
        key: "attendance_time_settings",
        value: settings,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) return { error: error.message };
    revalidatePath("/admin/attendance/rules");
    revalidatePath("/admin/attendance/all");
    revalidatePath("/admin/attendance/students");
    return { success: true };
  } catch (err: any) {
    return { error: err.message || "Unknown error" };
  }
}

export async function toggleAttendanceTestModeAction(
  enabled: boolean
): Promise<{ success: boolean; test_mode?: boolean; error?: string }> {
  try {
    await requireRole(["admin"]);
  } catch (authErr: any) {
    return { success: false, error: authErr.message || "Unauthorized" };
  }

  const supabase = mainAdmin();
  if (!supabase) return { success: false, error: "Database connection failed" };

  try {
    const current = await getAttendanceTimeSettings();
    const updated: AttendanceTimeSettings = {
      ...current,
      test_mode: Boolean(enabled),
    };

    const { error } = await supabase.from("site_settings").upsert(
      {
        key: "attendance_time_settings",
        value: updated,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );

    if (error) return { success: false, error: error.message };

    revalidatePath("/admin/attendance/rules");
    revalidatePath("/admin/attendance/all");
    revalidatePath("/admin/attendance/students");
    revalidatePath("/admin/approvals/pending-attendance");

    return { success: true, test_mode: Boolean(enabled) };
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to update test mode" };
  }
}
