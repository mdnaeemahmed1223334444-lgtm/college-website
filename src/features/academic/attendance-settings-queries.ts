import { mainAdmin } from "@/lib/supabase/main-server";
import type { AttendanceTimeSettings } from "./types";

export const DEFAULT_ATTENDANCE_TIME_SETTINGS: AttendanceTimeSettings = {
  entry_time: "09:00",
  entry_grace_minutes: 15,
  exit_time_default: "13:30",
  exit_early_threshold_minutes: 15,
  weekly_off_days: ["Friday", "Saturday"],
  test_mode: false,
};

export async function getAttendanceTimeSettings(): Promise<AttendanceTimeSettings> {
  const supabase = mainAdmin();
  if (!supabase) return DEFAULT_ATTENDANCE_TIME_SETTINGS;
  try {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "attendance_time_settings")
      .maybeSingle();
    if (data?.value) {
      const parsed = typeof data.value === "string" ? JSON.parse(data.value) : data.value;
      return { ...DEFAULT_ATTENDANCE_TIME_SETTINGS, ...parsed };
    }
    return DEFAULT_ATTENDANCE_TIME_SETTINGS;
  } catch {
    return DEFAULT_ATTENDANCE_TIME_SETTINGS;
  }
}
