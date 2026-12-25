export const TEACHER_SESSION_COOKIE = "teacher_session";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

function getSecret(): string {
  return (
    process.env.PRIVATE_SUPABASE_SERVICE_ROLE_KEY ||
    process.env.PRIVATE_SUPABASE_ANON_KEY ||
    "college-teacher-portal-secret-key-2026"
  );
}

async function hmacHex(data: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signTeacherSession(staffId: string): Promise<string> {
  const expiry = Date.now() + MAX_AGE_MS;
  const payload = `${staffId}:${expiry}`;
  const sig = await hmacHex(payload);
  return `${payload}.${sig}`;
}

export async function verifyTeacherSession(
  token?: string | null
): Promise<{ staffId: string } | null> {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot === -1) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = await hmacHex(payload);
  if (sig !== expected) return null;

  const [staffId, expStr] = payload.split(":");
  const exp = Number(expStr);
  if (!staffId || !exp || Date.now() > exp) return null;
  return { staffId };
}
