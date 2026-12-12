import "server-only";
import { cookies } from "next/headers";
import { LANG_COOKIE_NAME, normalizeLocale, type Locale } from "./translations";

/**
 * Reads the active UI language (`en` | `bn`) from the request cookie on the server.
 * Defaults to `"en"` and safely falls back to `"en"` during static prerendering.
 */
export async function getServerLocale(): Promise<Locale> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(LANG_COOKIE_NAME)?.value;
    return normalizeLocale(raw);
  } catch {
    return "en";
  }
}
