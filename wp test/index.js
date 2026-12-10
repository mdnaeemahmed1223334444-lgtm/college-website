import express from 'express';
import QRCode from 'qrcode';
import pino from 'pino';
import fs from 'fs';
import path from 'path';
import * as baileys from '@whiskeysockets/baileys';
import {
  isSupabaseAuthEnabled,
  useSupabaseAuthState,
  listStoredSupabaseSessions,
  hasStoredSupabaseSession,
  deleteSupabaseSessionFile,
  sanitizeSessionId,
  getDefaultSessionId,
} from './supabase-auth.js';

const {
  useMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  Browsers,
  makeCacheableSignalKeyStore,
} = baileys;
const makeWASocket =
  typeof baileys.default === 'function'
    ? baileys.default
    : typeof baileys.default?.default === 'function'
    ? baileys.default.default
    : baileys.makeWASocket;

const API_KEY = process.env.API_KEY || 'college_whatsapp_secret_key_2026';
const DEFAULT_COLLEGE_SITE_URL = (
  process.env.COLLEGE_SITE_URL || 'https://hrmdc.vercel.app'
).replace(/\/+$/, '');
const DEFAULT_SESSION_ID = getDefaultSessionId();

// ============================================================================
// ANTI-BAN SAFETY CONFIGURATION (Configurable via Render env vars)
// ============================================================================
const SAFE_MIN_DELAY_MS = Math.max(2000, parseInt(process.env.WA_MIN_DELAY_MS || '5000', 10));
const SAFE_MAX_DELAY_MS = Math.max(SAFE_MIN_DELAY_MS + 1000, parseInt(process.env.WA_MAX_DELAY_MS || '12000', 10));
const SAFE_URGENT_MIN_DELAY_MS = Math.max(1500, parseInt(process.env.WA_URGENT_MIN_DELAY_MS || '3500', 10));
const SAFE_URGENT_MAX_DELAY_MS = Math.max(SAFE_URGENT_MIN_DELAY_MS + 1000, parseInt(process.env.WA_URGENT_MAX_DELAY_MS || '7000', 10));
const SAFE_BATCH_SIZE = Math.max(5, parseInt(process.env.WA_BATCH_SIZE || '15', 10));
const SAFE_BATCH_PAUSE_MIN_MS = Math.max(15000, parseInt(process.env.WA_BATCH_PAUSE_MIN_MS || '45000', 10));
const SAFE_BATCH_PAUSE_MAX_MS = Math.max(SAFE_BATCH_PAUSE_MIN_MS + 5000, parseInt(process.env.WA_BATCH_PAUSE_MAX_MS || '90000', 10));
const SAFE_MAX_PER_HOUR = Math.max(10, parseInt(process.env.WA_MAX_PER_HOUR || '40', 10));
const SAFE_MAX_PER_DAY = Math.max(20, parseInt(process.env.WA_MAX_PER_DAY || '180', 10));
const SAFE_DEDUP_WINDOW_MS = Math.max(60000, parseInt(process.env.WA_DEDUP_WINDOW_MS || String(30 * 60 * 1000), 10));
const SAFE_RECIPIENT_MIN_GAP_MS = Math.max(5000, parseInt(process.env.WA_RECIPIENT_GAP_MS || '25000', 10));
const SAFE_ERROR_COOLDOWN_MS = Math.max(60000, parseInt(process.env.WA_ERROR_COOLDOWN_MS || String(15 * 60 * 1000), 10));
const SAFE_VERIFY_ON_WHATSAPP = process.env.WA_SKIP_VERIFY !== 'true';
const SAFE_TYPING_SIMULATION = process.env.WA_SKIP_TYPING !== 'true';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getDhakaDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

// Per-session anti-ban rate-limit, deduplication, and circuit-breaker state
const sessionSafetyMap = new Map();
// Per-session background delivery queues (declared early so safety summaries can inspect queue depth)
const activeQueues = new Map();
// 24h cache of WhatsApp number registration checks (digits -> { exists, jid, checkedAt })
const whatsappExistsCache = new Map();

function getSessionSafety(rawSessionId) {
  const cleanId = sanitizeSessionId(rawSessionId || DEFAULT_SESSION_ID);
  const today = getDhakaDateKey();
  if (!sessionSafetyMap.has(cleanId)) {
    sessionSafetyMap.set(cleanId, {
      dhakaDate: today,
      sentToday: 0,
      sentTimestamps: [],
      batchSentSincePause: 0,
      consecutiveErrors: 0,
      cooldownUntil: 0,
      cooldownReason: null,
      skippedNotOnWhatsApp: 0,
      skippedDuplicates: 0,
      skippedQuota: 0,
      recentMessages: new Map(),
      recipientLastSent: new Map(),
    });
  }
  const st = sessionSafetyMap.get(cleanId);
  // Auto-reset daily counters at midnight Asia/Dhaka
  if (st.dhakaDate !== today) {
    st.dhakaDate = today;
    st.sentToday = 0;
    st.batchSentSincePause = 0;
    st.skippedNotOnWhatsApp = 0;
    st.skippedDuplicates = 0;
    st.skippedQuota = 0;
  }
  // Prune rolling 1-hour window
  const oneHourAgo = Date.now() - 60 * 60 * 1000;
  if (st.sentTimestamps.length > 0 && st.sentTimestamps[0] < oneHourAgo) {
    st.sentTimestamps = st.sentTimestamps.filter((ts) => ts >= oneHourAgo);
  }
  // Clear expired cooldown
  if (st.cooldownUntil && Date.now() >= st.cooldownUntil) {
    st.cooldownUntil = 0;
    st.cooldownReason = null;
    st.consecutiveErrors = 0;
  }
  return st;
}

function getSafetySummaryForSession(sessionId) {
  const cleanId = sanitizeSessionId(sessionId || DEFAULT_SESSION_ID);
  const st = getSessionSafety(cleanId);
  const q = activeQueues.get(cleanId);
  const now = Date.now();
  const cooldownRemainingSec =
    st.cooldownUntil && st.cooldownUntil > now
      ? Math.ceil((st.cooldownUntil - now) / 1000)
      : 0;
  return {
    sent_today: st.sentToday,
    daily_limit: SAFE_MAX_PER_DAY,
    sent_last_hour: st.sentTimestamps.length,
    hourly_limit: SAFE_MAX_PER_HOUR,
    queue_length: q ? q.items.length : 0,
    cooldown_active: cooldownRemainingSec > 0,
    cooldown_remaining_sec: cooldownRemainingSec,
    cooldown_reason: cooldownRemainingSec > 0 ? st.cooldownReason : null,
    skipped_invalid_numbers: st.skippedNotOnWhatsApp,
    skipped_duplicates: st.skippedDuplicates,
    skipped_quota: st.skippedQuota,
    pacing_seconds: `${Math.round(SAFE_MIN_DELAY_MS / 1000)}-${Math.round(SAFE_MAX_DELAY_MS / 1000)}s`,
    batch_rest_every: SAFE_BATCH_SIZE,
  };
}

const usingSupabase = isSupabaseAuthEnabled();

// Fallback local base directory if Supabase env vars are not provided
let AUTH_DIR = process.env.AUTH_DIR || './auth';
if (!usingSupabase) {
  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  } catch {
    console.log(`Cannot write to ${AUTH_DIR}, using ./auth instead`);
    AUTH_DIR = './auth';
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }
}

// Cached Baileys protocol version (refreshed every 6 hours)
let cachedWaVersion = null;
let cachedWaVersionAt = 0;

async function getBaileysVersion(forceRefresh = false, preferFallback = false) {
  if (!forceRefresh && cachedWaVersion && Date.now() - cachedWaVersionAt < 6 * 60 * 60 * 1000) {
    return cachedWaVersion;
  }
  if (!preferFallback) {
    try {
      if (typeof fetchLatestWaWebVersion === 'function') {
        const res = await fetchLatestWaWebVersion({});
        if (res?.version && Array.isArray(res.version)) {
          cachedWaVersion = res.version;
          cachedWaVersionAt = Date.now();
          return res.version;
        }
      }
    } catch {}
  }
  try {
    const { version } = await fetchLatestBaileysVersion();
    if (Array.isArray(version)) {
      cachedWaVersion = version;
      cachedWaVersionAt = Date.now();
      return version;
    }
  } catch {}
  return cachedWaVersion || undefined;
}

/**
 * Multi-Session Registry:
 * Map<sessionId, {
 *   sessionId, sock, qr, connected, info, isConnecting,
 *   reconnectTimer, flushSessionFn, clearSessionFn, hadSavedCreds
 * }>
 */
const sessions = new Map();

function getOrCreateSession(rawSessionId) {
  const sessionId = sanitizeSessionId(rawSessionId || DEFAULT_SESSION_ID);
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, {
      sessionId,
      sock: null,
      authBundle: null,
      qr: null,
      pairingCode: null,
      pairingPhone: null,
      pairingRequestedAt: 0,
      connected: false,
      info: 'idle',
      isConnecting: false,
      reconnectTimer: null,
      hadSavedCreds: false,
      flushSessionFn: async () => {},
      clearSessionFn: async () => {},
    });
  }
  return sessions.get(sessionId);
}

function getSessionSummary(s) {
  return {
    session_id: s.sessionId,
    is_default: s.sessionId === DEFAULT_SESSION_ID,
    connected: s.connected,
    status: s.info,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    phone:
      s.connected && s.sock?.user?.id
        ? s.sock.user.id.split(':')[0].split('@')[0]
        : null,
    name: s.connected ? s.sock?.user?.name || null : null,
    has_qr: Boolean(s.qr),
    pairing_code: !s.connected ? s.pairingCode || null : null,
    safety: getSafetySummaryForSession(s.sessionId),
  };
}

/**
 * Normalizes a phone number into pure international digits (no +, no spaces, no @s.whatsapp.net).
 * Converts Bangladesh local 11-digit numbers (01XXXXXXXXX) to 8801XXXXXXXXX.
 */
function normalizeToDigits(raw) {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;

  // Handle accidental "880017..." (extra leading 0 after country code 880)
  if (digits.startsWith('8800') && digits.length === 14) {
    digits = '880' + digits.slice(4);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = '88' + digits;
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = '880' + digits;
  }

  return digits;
}

/**
 * Normalizes phone numbers for WhatsApp.
 * - Strips non-digits (+, spaces, hyphens).
 * - Converts Bangladesh 11-digit numbers starting with 0 (e.g. 01712345678) to 8801712345678.
 * - Formats to WhatsApp JID (@s.whatsapp.net).
 */
function normalizeToWhatsAppJid(raw) {
  const digits = normalizeToDigits(raw);
  if (!digits) return null;
  return `${digits}@s.whatsapp.net`;
}

function formatPairingCode(code) {
  const clean = String(code || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

function scheduleSessionReconnect(session, delayMs = 3000, opts = {}) {
  if (session.reconnectTimer) return;
  session.reconnectTimer = setTimeout(() => {
    session.reconnectTimer = null;
    connectSession(session.sessionId, opts);
  }, delayMs);
}

async function connectSession(rawSessionId, options = {}) {
  const {
    reuseMemoryAuth = false,
    freshUnregistered = false,
    preferFallbackVersion = false,
    onHandshakeReady = null,
    onHandshakeClosed = null,
  } = options;
  const session = getOrCreateSession(rawSessionId);

  // If caller explicitly wants a fresh socket for Pairing Code, cleanly close any old unregistered socket first
  if (freshUnregistered && !session.connected) {
    if (session.reconnectTimer) {
      clearTimeout(session.reconnectTimer);
      session.reconnectTimer = null;
    }
    if (session.sock) {
      try {
        session.sock.ev.removeAllListeners();
        session.sock.end(undefined);
      } catch {}
      session.sock = null;
    }
    session.isConnecting = false;
    session.qr = null;
    session.pairingCode = null;
    session.authBundle = null;
  }

  if (session.isConnecting || session.connected) return session;
  session.isConnecting = true;
  session.info = 'connecting...';

  if (session.reconnectTimer) {
    clearTimeout(session.reconnectTimer);
    session.reconnectTimer = null;
  }

  try {
    let state, saveCreds;

    if (reuseMemoryAuth && session.authBundle?.state) {
      // CRITICAL: On 515 restartRequired right after entering Pairing Code / scanning QR,
      // reuse the exact in-memory auth state so freshly negotiated Signal/Noise keys are NEVER lost!
      state = session.authBundle.state;
      saveCreds = session.authBundle.saveCreds;
    } else if (usingSupabase) {
      const supaAuth = await useSupabaseAuthState(session.sessionId, {
        forceFresh: freshUnregistered,
      });
      state = supaAuth.state;
      saveCreds = supaAuth.saveCreds;
      session.hadSavedCreds = supaAuth.hasExistingSession;
      session.flushSessionFn = supaAuth.flushAuthState;
      session.clearSessionFn = supaAuth.clearAuthState;
      session.authBundle = { state, saveCreds };
    } else {
      const sessionDir =
        session.sessionId === DEFAULT_SESSION_ID
          ? AUTH_DIR
          : path.join(AUTH_DIR, session.sessionId);
      if (freshUnregistered) {
        fs.rmSync(sessionDir, { recursive: true, force: true });
      }
      fs.mkdirSync(sessionDir, { recursive: true });
      const localAuth = await useMultiFileAuthState(sessionDir);
      state = localAuth.state;
      saveCreds = localAuth.saveCreds;
      session.hadSavedCreds = Boolean(state?.creds?.registered && state?.creds?.me?.id);
      session.flushSessionFn = async () => {};
      session.clearSessionFn = async () => {
        fs.rmSync(sessionDir, { recursive: true, force: true });
        fs.mkdirSync(sessionDir, { recursive: true });
      };
      session.authBundle = { state, saveCreds };
    }

    const version = await getBaileysVersion(freshUnregistered && preferFallbackVersion, preferFallbackVersion);

    if (session.sock) {
      try {
        session.sock.ev.removeAllListeners();
        session.sock.end(undefined);
      } catch {}
    }

    const silentLogger = pino({ level: 'silent' });
    const authForSocket =
      typeof makeCacheableSignalKeyStore === 'function'
        ? {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, silentLogger),
          }
        : state;

    const sock = makeWASocket({
      auth: authForSocket,
      version,
      logger: silentLogger,
      countryCode: 'BD',
      // Canonical browser signature for Baileys v7.2+ (Chrome on Ubuntu / Linux)
      browser:
        typeof Browsers?.ubuntu === 'function'
          ? Browsers.ubuntu('Chrome')
          : ['Ubuntu', 'Chrome', '22.04.4'],
      syncFullHistory: false,
      markOnlineOnConnect: false,
      connectTimeoutMs: 60000,
    });

    session.sock = sock;
    sock.ev.on('creds.update', saveCreds);

    // Log pairing-code companion notifications for Render diagnostics
    try {
      sock.ws?.on?.('CB:notification,type:link_code_companion_reg', () => {
        console.log(`[${session.sessionId}] Received phone pairing confirmation (link_code_companion_reg)`);
        session.info = 'confirming pairing...';
      });
      sock.ws?.on?.('CB:iq,,pair-success', () => {
        console.log(`[${session.sessionId}] Received pair-success from WhatsApp!`);
        session.info = 'completing login...';
      });
    } catch {}

    let handshakeNotified = false;

    sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr: newQr }) => {
      if (session.sock !== sock) return; // Ignore stale socket events

      if (newQr) {
        session.qr = newQr;
        session.info = session.pairingCode ? 'pairing code ready' : 'qr ready';
        session.isConnecting = false;
        console.log(`[${session.sessionId}] WhatsApp handshake ready (QR / Pairing)`);
        if (!handshakeNotified && typeof onHandshakeReady === 'function') {
          handshakeNotified = true;
          onHandshakeReady({ sock, qr: newQr });
        }
      }

      if (connection === 'open') {
        session.connected = true;
        session.qr = null;
        session.pairingCode = null;
        session.pairingPhone = null;
        session.pairingRequestedAt = 0;
        session.info = 'connected';
        session.isConnecting = false;
        session.hadSavedCreds = true;
        const userPhone = sock?.user?.id?.split(':')[0] || 'Unknown';
        console.log(`[${session.sessionId}] WhatsApp Connected! Account Phone: +${userPhone}`);
        if (!handshakeNotified && typeof onHandshakeReady === 'function') {
          handshakeNotified = true;
          onHandshakeReady({ sock, connected: true });
        }
        await saveCreds().catch(() => {});
        await session.flushSessionFn().catch(() => {});
      }

      if (connection === 'close') {
        session.connected = false;
        session.isConnecting = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        const reasonMsg = lastDisconnect?.error?.message || 'Connection Closed';
        session.info = `closed (code ${code || 'unknown'})`;
        console.log(`[${session.sessionId}] ${session.info}`, reasonMsg);

        if (!handshakeNotified && typeof onHandshakeClosed === 'function') {
          handshakeNotified = true;
          onHandshakeClosed({ code, reason: reasonMsg });
        }

        if (code === DisconnectReason.loggedOut) {
          console.log(`[${session.sessionId}] Logged out from phone, clearing stored credentials...`);
          session.qr = null;
          session.pairingCode = null;
          session.pairingPhone = null;
          session.pairingRequestedAt = 0;
          session.authBundle = null;
          session.hadSavedCreds = false;
          await session.clearSessionFn().catch(() => {});
          if (session.sessionId === DEFAULT_SESSION_ID) {
            scheduleSessionReconnect(session, 3000);
          }
        } else if (code === DisconnectReason.restartRequired) {
          // WhatsApp sends 515 restartRequired immediately after QR scan OR Pairing Code confirmation!
          // Reconnect immediately reusing the exact in-memory authBundle so paired keys are preserved.
          console.log(`[${session.sessionId}] Restart required after pairing — reconnecting with in-memory credentials...`);
          session.info = 'completing login...';
          await saveCreds().catch(() => {});
          session.flushSessionFn().catch(() => {});
          scheduleSessionReconnect(session, 400, { reuseMemoryAuth: true });
        } else {
          await session.flushSessionFn().catch(() => {});
          const hasPairedMemoryCreds = Boolean(
            session.authBundle?.state?.creds?.registered || session.authBundle?.state?.creds?.account
          );
          if (session.sessionId === DEFAULT_SESSION_ID || session.hadSavedCreds || hasPairedMemoryCreds) {
            scheduleSessionReconnect(session, 3000, { reuseMemoryAuth: hasPairedMemoryCreds });
          } else {
            // Unregistered QR/pairing timed out cleanly — stay idle until user requests again
            session.qr = null;
            session.pairingCode = null;
          }
        }
      }
    });
  } catch (e) {
    session.isConnecting = false;
    session.info = 'error: ' + e.message;
    console.error(`[${session.sessionId}] Connection error:`, e);
    if (typeof onHandshakeClosed === 'function') {
      onHandshakeClosed({ code: 'init_error', reason: e.message });
    }
    if (session.sessionId === DEFAULT_SESSION_ID || session.hadSavedCreds) {
      scheduleSessionReconnect(session, 5000);
    }
  }

  return session;
}

/**
 * Discovers all saved sessions in Supabase Storage (or local disk) and starts connecting them.
 */
async function bootAllStoredSessions() {
  const toBoot = new Set([DEFAULT_SESSION_ID]);
  if (usingSupabase) {
    const storedIds = await listStoredSupabaseSessions();
    for (const id of storedIds) toBoot.add(id);
  } else {
    try {
      const entries = fs.readdirSync(AUTH_DIR, { withFileTypes: true });
      for (const e of entries) {
        if (e.isDirectory() && e.name.startsWith('teacher_')) {
          toBoot.add(sanitizeSessionId(e.name));
        }
      }
    } catch {}
  }

  const list = Array.from(toBoot);
  console.log(`Booting ${list.length} WhatsApp session(s): ${list.join(', ')}`);

  for (let i = 0; i < list.length; i++) {
    const id = list[i];
    const s = getOrCreateSession(id);
    if (!s.connected && !s.isConnecting) {
      connectSession(id);
      if (i < list.length - 1) {
        await new Promise((r) => setTimeout(r, 250));
      }
    }
  }

  return list;
}

/**
 * Ensures a specific session is logged in and waits up to `maxWaitMs`.
 */
async function ensureSessionLoggedIn(rawSessionId, maxWaitMs = 25000) {
  const session = getOrCreateSession(rawSessionId);
  if (session.connected) {
    return { session, connected: true, already_connected: true, waited_ms: 0 };
  }

  const start = Date.now();
  if (!session.isConnecting) {
    if (session.reconnectTimer) {
      clearTimeout(session.reconnectTimer);
      session.reconnectTimer = null;
    }
    connectSession(session.sessionId);
  }

  while (!session.connected && Date.now() - start < maxWaitMs) {
    if (session.qr) break; // Needs QR scan; no saved session
    await new Promise((r) => setTimeout(r, 400));
  }

  return {
    session,
    connected: session.connected,
    already_connected: false,
    waited_ms: Date.now() - start,
  };
}

async function hasStoredSessionCreds(rawSessionId) {
  const cleanId = sanitizeSessionId(rawSessionId);
  const existing = sessions.get(cleanId);
  if (existing?.connected || existing?.hadSavedCreds) return true;
  if (usingSupabase) {
    return hasStoredSupabaseSession(cleanId);
  }
  const sessionDir =
    cleanId === DEFAULT_SESSION_ID ? AUTH_DIR : path.join(AUTH_DIR, cleanId);
  return fs.existsSync(path.join(sessionDir, 'creds.json'));
}

/**
 * Resolves the sender session for a message.
 * - If no Guide Teacher session is requested (or DEFAULT_SESSION_ID is requested), sends from Main College WhatsApp.
 * - If a Guide Teacher session is requested and connected (or has saved credentials), sends from it;
 *   otherwise immediately falls back to Main College WhatsApp unless `strict = true`.
 */
async function resolveSenderSession(requestedSessionId, strict = false) {
  const cleanRequested = requestedSessionId
    ? sanitizeSessionId(requestedSessionId)
    : DEFAULT_SESSION_ID;

  if (cleanRequested !== DEFAULT_SESSION_ID) {
    const teacherSess = getOrCreateSession(cleanRequested);
    if (teacherSess.connected) {
      return { session: teacherSess, fallbackUsed: false };
    }

    const hasSaved = await hasStoredSessionCreds(cleanRequested);
    if (hasSaved || strict) {
      // Try quick reconnect if this Guide Teacher session exists in Supabase/disk
      const attempt = await ensureSessionLoggedIn(cleanRequested, 12000);
      if (attempt.connected) {
        return { session: attempt.session, fallbackUsed: false };
      }
      if (strict) {
        return { session: attempt.session, fallbackUsed: false };
      }
      console.log(
        `[${cleanRequested}] Guide teacher session not connected (${attempt.session.info}); falling back to Main WhatsApp (${DEFAULT_SESSION_ID})`
      );
    } else {
      console.log(
        `[${cleanRequested}] Guide teacher has no linked WhatsApp session; immediately using Main WhatsApp (${DEFAULT_SESSION_ID})`
      );
    }
  }

  const defAttempt = await ensureSessionLoggedIn(DEFAULT_SESSION_ID, 15000);
  return {
    session: defAttempt.session,
    fallbackUsed: cleanRequested !== DEFAULT_SESSION_ID,
  };
}

/**
 * Per-session anti-ban background delivery queues (see `activeQueues` declared above).
 * Protections enforced on EVERY outgoing WhatsApp message:
 *  1. Randomized human-like jitter delay (5-12s for broadcasts, 3.5-7s for priority RFID scans)
 *  2. Natural "typing..." presence simulation before each message
 *  3. WhatsApp registration verification (`onWhatsApp`) with 24h cache to avoid sending to non-WA numbers
 *  4. Batch cooldown rest (45-90s after every 15 messages per number)
 *  5. Per-session hourly (40/hr) and daily (180/day) caps
 *  6. 30-minute duplicate content shield & per-recipient burst spacing
 *  7. Automatic circuit-breaker cooldown (15m) on rate-limit errors or consecutive failures
 */

function makeMessageFingerprint(jid, text) {
  const norm = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 240);
  return `${jid}::${norm}`;
}

function isDuplicateRecentMessage(safety, jid, text) {
  const now = Date.now();
  // Periodic pruning of dedup map
  if (safety.recentMessages.size > 400) {
    for (const [k, ts] of safety.recentMessages.entries()) {
      if (now - ts > SAFE_DEDUP_WINDOW_MS) safety.recentMessages.delete(k);
    }
  }
  const key = makeMessageFingerprint(jid, text);
  const lastTs = safety.recentMessages.get(key);
  return Boolean(lastTs && now - lastTs < SAFE_DEDUP_WINDOW_MS);
}

function markMessageSentInSafety(safety, jid, text) {
  const now = Date.now();
  safety.sentToday += 1;
  safety.sentTimestamps.push(now);
  safety.batchSentSincePause += 1;
  safety.consecutiveErrors = 0;
  safety.recentMessages.set(makeMessageFingerprint(jid, text), now);
  safety.recipientLastSent.set(jid, now);
  if (safety.recipientLastSent.size > 500) {
    const cutoff = now - 5 * 60 * 1000;
    for (const [k, ts] of safety.recipientLastSent.entries()) {
      if (ts < cutoff) safety.recipientLastSent.delete(k);
    }
  }
}

async function verifyRecipientOnWhatsApp(session, jid) {
  if (!SAFE_VERIFY_ON_WHATSAPP || !session?.sock || typeof session.sock.onWhatsApp !== 'function') {
    return { exists: true, targetJid: jid };
  }
  const digits = String(jid).split('@')[0];
  const now = Date.now();
  const cached = whatsappExistsCache.get(digits);
  if (cached && now - cached.checkedAt < 24 * 60 * 60 * 1000) {
    return { exists: cached.exists, targetJid: cached.jid || jid };
  }

  try {
    const results = await Promise.race([
      session.sock.onWhatsApp(digits),
      new Promise((_, reject) => setTimeout(() => reject(new Error('onWhatsApp timeout')), 4500)),
    ]);
    const match = Array.isArray(results) ? results[0] : null;
    const exists = Boolean(match?.exists);
    const resolvedJid = match?.jid || jid;
    if (whatsappExistsCache.size >= 5000) {
      const oldestKey = whatsappExistsCache.keys().next().value;
      if (oldestKey) whatsappExistsCache.delete(oldestKey);
    }
    whatsappExistsCache.set(digits, { exists, jid: resolvedJid, checkedAt: now });
    return { exists, targetJid: resolvedJid };
  } catch {
    // Fail open on transient lookup timeouts so valid notifications aren't dropped
    return { exists: true, targetJid: jid };
  }
}

async function simulateHumanTyping(session, targetJid, messageText) {
  if (!SAFE_TYPING_SIMULATION || !session?.sock || typeof session.sock.sendPresenceUpdate !== 'function') {
    return;
  }
  try {
    await session.sock.sendPresenceUpdate('composing', targetJid);
    const len = String(messageText || '').length;
    const typingMs = Math.min(2800, 1100 + Math.floor(len * 3.5) + randomInt(100, 650));
    await new Promise((r) => setTimeout(r, typingMs));
    await session.sock.sendPresenceUpdate('paused', targetJid);
    await new Promise((r) => setTimeout(r, randomInt(200, 450)));
  } catch {
    // Non-fatal if presence update fails
  }
}

function isRateLimitError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  const status = err?.output?.statusCode;
  return (
    status === 429 ||
    msg.includes('rate-overlimit') ||
    msg.includes('rate limit') ||
    msg.includes('too many') ||
    msg.includes('429') ||
    msg.includes('spam') ||
    msg.includes('blocked')
  );
}

function enqueueForSession(sessionId, item) {
  const cleanId = sanitizeSessionId(sessionId);
  const safety = getSessionSafety(cleanId);

  // Guard 1: Skip duplicate identical message already queued or sent within 30 mins
  if (isDuplicateRecentMessage(safety, item.jid, item.message)) {
    safety.skippedDuplicates += 1;
    console.log(`[${cleanId}] Anti-ban duplicate shield skipped repeat message to ${item.label}.`);
    return { queued: false, reason: 'duplicate' };
  }

  if (!activeQueues.has(cleanId)) {
    activeQueues.set(cleanId, { running: false, items: [] });
  }
  const q = activeQueues.get(cleanId);

  // Also avoid duplicate entries sitting in the live queue right now
  const fp = makeMessageFingerprint(item.jid, item.message);
  if (q.items.some((existing) => makeMessageFingerprint(existing.jid, existing.message) === fp)) {
    safety.skippedDuplicates += 1;
    return { queued: false, reason: 'duplicate_in_queue' };
  }

  if (item.priority) {
    // Place urgent single events (RFID check-in/out) ahead of bulk broadcasts while keeping FIFO among urgent items
    const firstNonPriorityIdx = q.items.findIndex((i) => !i.priority);
    if (firstNonPriorityIdx === -1) {
      q.items.push(item);
    } else {
      q.items.splice(firstNonPriorityIdx, 0, item);
    }
  } else {
    q.items.push(item);
  }

  if (!q.running) {
    q.running = true;
    (async () => {
      let sent = 0;
      let total = 0;
      while (q.items.length > 0) {
        const next = q.items.shift();
        total++;
        try {
          const { session } = await resolveSenderSession(next.sessionId, Boolean(next.strict));
          const actualSafety = getSessionSafety(session.sessionId);

          if (!session.connected || !session.sock) {
            console.error(
              `[${session.sessionId}] Skipping delivery to ${next.label}: no connected WhatsApp session.`
            );
            continue;
          }

          // Guard 2: Circuit breaker cooldown active
          if (actualSafety.cooldownUntil && Date.now() < actualSafety.cooldownUntil) {
            const remSec = Math.ceil((actualSafety.cooldownUntil - Date.now()) / 1000);
            console.warn(
              `[${session.sessionId}] Anti-ban cooldown active (${remSec}s left: ${actualSafety.cooldownReason}). Pausing remaining ${q.items.length + 1} queued message(s).`
            );
            q.items.length = 0;
            break;
          }

          // Guard 3: Daily quota protection per WhatsApp number
          if (actualSafety.sentToday >= SAFE_MAX_PER_DAY) {
            actualSafety.skippedQuota += 1;
            console.warn(
              `[${session.sessionId}] Daily anti-ban limit (${SAFE_MAX_PER_DAY}/day) reached — skipping ${next.label} to protect this WhatsApp number.`
            );
            continue;
          }

          // Guard 4: Rolling hourly quota pacing (wait cleanly if window is full, max 5 min wait or defer)
          if (actualSafety.sentTimestamps.length >= SAFE_MAX_PER_HOUR) {
            const oldestTs = actualSafety.sentTimestamps[0];
            const waitForSlotMs = Math.max(5000, oldestTs + 60 * 60 * 1000 - Date.now() + 1500);
            if (waitForSlotMs <= 5 * 60 * 1000) {
              console.log(
                `[${session.sessionId}] Hourly safe limit (${SAFE_MAX_PER_HOUR}/hr) reached — resting ${Math.round(waitForSlotMs / 1000)}s before continuing...`
              );
              await new Promise((r) => setTimeout(r, waitForSlotMs));
              getSessionSafety(session.sessionId); // prune expired timestamps
            } else {
              actualSafety.skippedQuota += 1;
              console.warn(
                `[${session.sessionId}] Hourly safe limit (${SAFE_MAX_PER_HOUR}/hr) reached — skipping ${next.label} to avoid burst ban.`
              );
              continue;
            }
          }

          // Guard 5: Final duplicate check before sending
          if (isDuplicateRecentMessage(actualSafety, next.jid, next.message)) {
            actualSafety.skippedDuplicates += 1;
            continue;
          }

          // Guard 6: Per-recipient minimum gap so one contact isn't double-pinged within seconds
          const lastToRecipient = actualSafety.recipientLastSent.get(next.jid);
          if (lastToRecipient) {
            const gap = Date.now() - lastToRecipient;
            if (gap < SAFE_RECIPIENT_MIN_GAP_MS) {
              await new Promise((r) => setTimeout(r, SAFE_RECIPIENT_MIN_GAP_MS - gap));
            }
          }

          // Guard 7: Verify recipient number actually exists on WhatsApp (prevents invalid-number spam flags)
          const check = await verifyRecipientOnWhatsApp(session, next.jid);
          if (!check.exists) {
            actualSafety.skippedNotOnWhatsApp += 1;
            console.log(
              `[${session.sessionId}] Skipping ${next.label} (${next.jid}): number is not registered on WhatsApp.`
            );
            continue;
          }

          // Guard 8: Human-like "typing..." simulation before sending
          await simulateHumanTyping(session, check.targetJid, next.message);

          await session.sock.sendMessage(check.targetJid, { text: next.message });
          markMessageSentInSafety(actualSafety, next.jid, next.message);
          sent++;

          // Guard 9: Batch cooldown break every SAFE_BATCH_SIZE messages + randomized human jitter
          if (q.items.length > 0) {
            if (actualSafety.batchSentSincePause >= SAFE_BATCH_SIZE) {
              actualSafety.batchSentSincePause = 0;
              const restMs = randomInt(SAFE_BATCH_PAUSE_MIN_MS, SAFE_BATCH_PAUSE_MAX_MS);
              console.log(
                `[${session.sessionId}] Anti-ban batch cooldown: resting ${Math.round(restMs / 1000)}s after ${SAFE_BATCH_SIZE} messages...`
              );
              await new Promise((r) => setTimeout(r, restMs));
            } else {
              const nextIsUrgent = Boolean(q.items[0]?.priority);
              const delayMs = nextIsUrgent
                ? randomInt(SAFE_URGENT_MIN_DELAY_MS, SAFE_URGENT_MAX_DELAY_MS)
                : randomInt(SAFE_MIN_DELAY_MS, SAFE_MAX_DELAY_MS);
              await new Promise((r) => setTimeout(r, delayMs));
            }
          }
        } catch (err) {
          console.error(`[${cleanId}] Failed delivery to ${next.label} (${next.jid}):`, err.message);
          const errSafety = getSessionSafety(next.sessionId || cleanId);
          errSafety.consecutiveErrors += 1;
          if (isRateLimitError(err)) {
            errSafety.cooldownUntil = Date.now() + SAFE_ERROR_COOLDOWN_MS;
            errSafety.cooldownReason = `WhatsApp rate-limit signal (${err.message})`;
            console.error(
              `[${cleanId}] CIRCUIT BREAKER TRIPPED (15m cooldown) due to rate-limit signal: ${err.message}`
            );
            q.items.length = 0;
            break;
          } else if (errSafety.consecutiveErrors >= 3) {
            errSafety.cooldownUntil = Date.now() + 10 * 60 * 1000;
            errSafety.cooldownReason = '3 consecutive send failures';
            console.error(
              `[${cleanId}] CIRCUIT BREAKER TRIPPED (10m cooldown) after 3 consecutive failures.`
            );
            q.items.length = 0;
            break;
          }
          // Back off longer after an individual send error
          if (q.items.length > 0) {
            await new Promise((r) => setTimeout(r, randomInt(8000, 15000)));
          }
        }
      }
      q.running = false;
      console.log(`[${cleanId}] Queue finished: ${sent}/${total} messages delivered safely.`);
    })();
  }
  return { queued: true };
}

function dispatchPersonalizedQueue(items) {
  let queuedCount = 0;
  let duplicateSkipped = 0;
  for (const item of items || []) {
    const jid = normalizeToWhatsAppJid(item.number || item.phone);
    if (!jid || !item.message) continue;
    const requestedSessionId = sanitizeSessionId(item.session_id || DEFAULT_SESSION_ID);
    const isStrict = Boolean(item.strict_session);
    let effectiveSessionId = requestedSessionId;

    // Route unassigned students & unlinked guide-teacher fallbacks through the single Main WhatsApp queue
    // so messages on the Main WhatsApp socket stay cleanly serialized with anti-ban human pacing.
    if (!isStrict && requestedSessionId !== DEFAULT_SESSION_ID) {
      const teacherSess = sessions.get(requestedSessionId);
      if (!teacherSess || (!teacherSess.connected && !teacherSess.hadSavedCreds)) {
        effectiveSessionId = DEFAULT_SESSION_ID;
      }
    }

    const res = enqueueForSession(effectiveSessionId, {
      sessionId: effectiveSessionId,
      strict: isStrict,
      priority: Boolean(item.priority),
      jid,
      message: item.message,
      label: item.student_name || item.number || 'recipient',
    });
    if (res.queued) queuedCount++;
    else if (res.reason?.startsWith('duplicate')) duplicateSkipped++;
  }
  return queuedCount;
}

// ============================================================================
// EXPRESS HTTP SERVER
// ============================================================================
const app = express();
app.use(express.json({ limit: '2mb' }));

// Public health & keepalive endpoints
app.get('/', (_, res) => {
  const def = getOrCreateSession(DEFAULT_SESSION_ID);
  const all = Array.from(sessions.values());
  const connectedCount = all.filter((s) => s.connected).length;
  res.json({
    app: 'College Multi-Session WhatsApp Microservice',
    connected: def.connected,
    status: def.info,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    phone: def.sock?.user?.id ? `+${def.sock.user.id.split(':')[0]}` : null,
    sessions_count: all.length,
    connected_sessions_count: connectedCount,
    uptime_seconds: Math.floor(process.uptime()),
  });
});

app.get('/ping', (_, res) => res.send('ok'));

// 24/7 Keep-Alive cron endpoint
app.get('/cron', (_, res) => {
  for (const s of sessions.values()) {
    if (
      !s.connected &&
      !s.isConnecting &&
      !s.reconnectTimer &&
      (s.sessionId === DEFAULT_SESSION_ID || s.hadSavedCreds) &&
      s.info.includes('closed')
    ) {
      console.log(`[${s.sessionId}] Cron ping triggering reconnect...`);
      connectSession(s.sessionId);
    }
  }
  const def = getOrCreateSession(DEFAULT_SESSION_ID);
  const all = Array.from(sessions.values());
  res.json({
    status: 'alive',
    service: 'college-whatsapp-api',
    render_keepalive: true,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    connected: def.connected,
    connected_sessions_count: all.filter((s) => s.connected).length,
    total_sessions: all.length,
    whatsapp_status: def.info,
    phone: def.sock?.user?.id ? `+${def.sock.user.id.split(':')[0]}` : null,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/keep-alive', (_, res) => res.redirect('/cron'));

/**
 * GET /login  (aliases: /auto-login, /warmup)
 * Morning Cron endpoint: restores ALL saved Supabase sessions (Main College + ALL Guide Teachers)
 * or a single `?session=<id>` session, and awaits until WhatsApp finishes logging in.
 */
async function handleWarmupLogin(req, res) {
  const waitParam = parseInt(String(req.query.wait || '25'), 10);
  const waitMs = Math.min(Math.max(isNaN(waitParam) ? 25 : waitParam, 0), 45) * 1000;
  const specificSession = req.query.session ? String(req.query.session) : null;

  if (specificSession) {
    const loginState = await ensureSessionLoggedIn(specificSession, waitMs);
    return res.status(200).json({
      success: loginState.connected,
      ...getSessionSummary(loginState.session),
      already_connected: loginState.already_connected,
      waited_ms: loginState.waited_ms,
      timestamp: new Date().toISOString(),
    });
  }

  const start = Date.now();
  const sessionIds = await bootAllStoredSessions();

  while (Date.now() - start < waitMs) {
    const pending = sessionIds.filter((id) => {
      const s = sessions.get(id);
      return s && !s.connected && !s.qr;
    });
    if (pending.length === 0) break;
    await new Promise((r) => setTimeout(r, 400));
  }

  const summaries = sessionIds.map((id) => getSessionSummary(getOrCreateSession(id)));
  const connectedCount = summaries.filter((s) => s.connected).length;

  return res.status(200).json({
    success: connectedCount > 0,
    connected: connectedCount > 0,
    connected_sessions_count: connectedCount,
    total_sessions: summaries.length,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    waited_ms: Date.now() - start,
    sessions: summaries,
    timestamp: new Date().toISOString(),
  });
}

app.get('/login', handleWarmupLogin);
app.get('/auto-login', handleWarmupLogin);
app.get('/warmup', handleWarmupLogin);

// ============================================================================
// API KEY AUTH MIDDLEWARE (Everything below requires API_KEY)
// ============================================================================
app.use((req, res, next) => {
  const providedKey =
    req.get('x-api-key') ||
    req.query.key ||
    req.headers['authorization']?.replace('Bearer ', '');
  if (providedKey !== API_KEY) {
    return res.status(401).json({ error: 'Unauthorized: Invalid or missing API key' });
  }
  next();
});

// List all sessions (both active in memory and stored in Supabase)
app.get('/sessions', async (_, res) => {
  const storedIds = usingSupabase ? await listStoredSupabaseSessions() : [];
  for (const id of storedIds) {
    getOrCreateSession(id);
  }
  getOrCreateSession(DEFAULT_SESSION_ID);

  const list = Array.from(sessions.values()).map((s) => ({
    ...getSessionSummary(s),
    stored_in_supabase: storedIds.includes(s.sessionId),
  }));

  return res.json({
    success: true,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    sessions: list,
  });
});

// Status for a specific session (or default college session)
app.get('/status', (req, res) => {
  const sessionId = req.query.session ? String(req.query.session) : DEFAULT_SESSION_ID;
  const session = getOrCreateSession(sessionId);
  res.json(getSessionSummary(session));
});

// Live Anti-Ban Safety & Rate-Limit Telemetry across all sessions
app.get('/safety', (_, res) => {
  const allIds = new Set([DEFAULT_SESSION_ID, ...sessions.keys(), ...sessionSafetyMap.keys()]);
  const perSession = Array.from(allIds).map((id) => ({
    session_id: id,
    is_default: id === DEFAULT_SESSION_ID,
    connected: Boolean(sessions.get(id)?.connected),
    ...getSafetySummaryForSession(id),
  }));
  res.json({
    success: true,
    anti_ban_enabled: true,
    policy: {
      min_delay_ms: SAFE_MIN_DELAY_MS,
      max_delay_ms: SAFE_MAX_DELAY_MS,
      urgent_delay_ms: [SAFE_URGENT_MIN_DELAY_MS, SAFE_URGENT_MAX_DELAY_MS],
      batch_size: SAFE_BATCH_SIZE,
      batch_pause_ms: [SAFE_BATCH_PAUSE_MIN_MS, SAFE_BATCH_PAUSE_MAX_MS],
      max_per_hour: SAFE_MAX_PER_HOUR,
      max_per_day: SAFE_MAX_PER_DAY,
      verify_on_whatsapp: SAFE_VERIFY_ON_WHATSAPP,
      typing_simulation: SAFE_TYPING_SIMULATION,
      dedup_window_minutes: Math.round(SAFE_DEDUP_WINDOW_MS / 60000),
    },
    sessions: perSession,
  });
});

/**
 * GET /qr-data?session=<id>&force=1
 * JSON endpoint used by the College Website (Teacher Portal & Admin Panel) so
 * teachers and admins can scan QR codes directly INSIDE the website without
 * leaving the page or exposing the API key!
 */
app.get('/qr-data', async (req, res) => {
  const sessionId = req.query.session ? String(req.query.session) : DEFAULT_SESSION_ID;
  const forceQr = req.query.force === '1' || req.query.force === 'true';
  const session = getOrCreateSession(sessionId);

  if (session.connected) {
    return res.json({
      success: true,
      ...getSessionSummary(session),
      qr_data_url: null,
    });
  }

  // Never disturb an active pairing confirmation / 515 post-link restart
  if (
    session.info === 'completing login...' ||
    session.info === 'confirming pairing...'
  ) {
    return res.json({
      success: true,
      ...getSessionSummary(session),
      qr_data_url: null,
    });
  }

  // Auto-expire stale pairing codes after 3 minutes so they never block QR scanning
  const pairingAgeMs = session.pairingRequestedAt
    ? Date.now() - session.pairingRequestedAt
    : Infinity;
  const hasActivePairingCode = Boolean(session.pairingCode && pairingAgeMs < 180000);

  if (session.pairingCode && !hasActivePairingCode) {
    session.pairingCode = null;
    session.pairingPhone = null;
    session.pairingRequestedAt = 0;
  }

  // If pairing code is actively waiting AND user did NOT explicitly switch to QR mode, don't disturb it
  if (hasActivePairingCode && !forceQr) {
    return res.json({
      success: true,
      ...getSessionSummary(session),
      qr_data_url: null,
    });
  }

  // User explicitly asked for QR while pairing code was active -> clear pairing code and open a clean QR socket
  if (forceQr && session.pairingCode) {
    session.pairingCode = null;
    session.pairingPhone = null;
    session.pairingRequestedAt = 0;
    connectSession(session.sessionId, { freshUnregistered: true });
  } else if (!session.qr && !session.isConnecting) {
    // Trigger connection if not already connecting/showing QR
    connectSession(session.sessionId);
  }

  // Wait up to 10 seconds for QR code or instant Supabase reconnect
  const start = Date.now();
  while (!session.connected && !session.qr && Date.now() - start < 10000) {
    await new Promise((r) => setTimeout(r, 350));
  }

  let qrDataUrl = null;
  if (session.qr && !session.connected) {
    try {
      qrDataUrl = await QRCode.toDataURL(session.qr, { width: 320, margin: 2 });
    } catch (err) {
      console.error(`[${session.sessionId}] QRCode.toDataURL error:`, err.message);
    }
  }

  return res.json({
    success: true,
    ...getSessionSummary(session),
    qr_data_url: qrDataUrl,
  });
});

/**
 * POST /pair-code  (and GET /pair-code?session=<id>&phone=<number>)
 * Generates an 8-character WhatsApp "Link with phone number" Pairing Code so teachers/admins
 * who only have ONE phone can log in without scanning a QR code!
 */
/**
 * Attempts to open a brand-new unregistered socket and immediately request an 8-digit
 * WhatsApp pairing code the instant Baileys finishes its Noise handshake (qr event).
 */
async function requestFreshPairingCode(session, phoneDigits, preferFallbackVersion = false) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timeout = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('Timed out waiting for WhatsApp server handshake (14s).'));
      }
    }, 14000);

    const finishOk = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(val);
    };

    const finishErr = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(err);
    };

    connectSession(session.sessionId, {
      freshUnregistered: true,
      preferFallbackVersion,
      onHandshakeReady: async ({ sock, connected }) => {
        if (connected) {
          return finishOk({ alreadyConnected: true });
        }
        try {
          if (!sock || typeof sock.requestPairingCode !== 'function') {
            return finishErr(new Error('WhatsApp pairing API unavailable on socket.'));
          }
          const rawCode = await sock.requestPairingCode(phoneDigits);
          finishOk({ alreadyConnected: false, rawCode });
        } catch (err) {
          finishErr(err);
        }
      },
      onHandshakeClosed: ({ code, reason }) => {
        finishErr(new Error(`WhatsApp socket closed before pairing (code ${code || 'unknown'}: ${reason})`));
      },
    }).catch(finishErr);
  });
}

async function handlePairCode(req, res) {
  try {
    const rawSession = req.body?.session_id || req.query.session || DEFAULT_SESSION_ID;
    const rawPhone = req.body?.phone || req.body?.number || req.query.phone || '';
    const phoneDigits = normalizeToDigits(rawPhone);

    if (!phoneDigits || phoneDigits.length < 10) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid WhatsApp phone number (e.g. 01712345678 or 8801712345678).',
      });
    }

    const session = getOrCreateSession(String(rawSession));

    if (session.connected) {
      return res.json({
        success: true,
        ...getSessionSummary(session),
        pairing_code: null,
        message: 'WhatsApp is already connected for this session.',
      });
    }

    let result;
    try {
      result = await requestFreshPairingCode(session, phoneDigits, false);
    } catch (firstErr) {
      console.warn(
        `[${session.sessionId}] Pairing attempt 1 failed (${firstErr.message}); retrying with fallback WA version...`
      );
      await new Promise((r) => setTimeout(r, 800));
      result = await requestFreshPairingCode(session, phoneDigits, true);
    }

    if (result.alreadyConnected || session.connected) {
      return res.json({
        success: true,
        ...getSessionSummary(session),
        pairing_code: null,
        message: 'WhatsApp reconnected automatically from saved session.',
      });
    }

    const rawCode = result.rawCode;
    const formatted = formatPairingCode(rawCode);
    session.pairingCode = formatted;
    session.pairingPhone = phoneDigits;
    session.pairingRequestedAt = Date.now();
    session.info = 'pairing code ready';

    console.log(`[${session.sessionId}] Generated fresh WhatsApp pairing code for +${phoneDigits}`);

    return res.json({
      success: true,
      ...getSessionSummary(session),
      pairing_code: formatted,
      raw_code: String(rawCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase(),
      requested_phone: phoneDigits,
    });
  } catch (err) {
    console.error('Pairing code error:', err);
    return res.status(500).json({
      success: false,
      error: err?.message || 'Failed to generate WhatsApp pairing code. Please try again.',
    });
  }
}

app.post('/pair-code', handlePairCode);
app.get('/pair-code', handlePairCode);

// Interactive HTML QR page (supports ?session=<id>)
app.get('/qr', async (req, res) => {
  const keyParam = encodeURIComponent(
    String(req.get('x-api-key') || req.query.key || API_KEY)
  );
  const rawSess = req.query.session ? String(req.query.session) : DEFAULT_SESSION_ID;
  const session = getOrCreateSession(rawSess);
  const sessParam = encodeURIComponent(session.sessionId);

  if (!session.connected && !session.qr && !session.isConnecting) {
    connectSession(session.sessionId);
  }

  if (session.connected) {
    const userPhone = session.sock?.user?.id?.split(':')[0] || '';
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>WhatsApp Connected</title>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #f0fdf4; }
          .card { background: white; padding: 36px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.08); text-align: center; max-width: 420px; border: 1px solid #bbf7d0; }
          h2 { color: #15803d; margin-top: 0; }
          p { color: #4b5563; line-height: 1.5; font-size: 14px; }
          .badge { display: inline-block; background: #dcfce7; color: #166534; padding: 6px 16px; border-radius: 9999px; font-weight: bold; font-size: 13px; margin: 10px 0; }
          .sub { font-size: 11px; color: #6b7280; margin-top: 10px; }
          .btn-logout { display: inline-block; margin-top: 18px; padding: 10px 20px; border-radius: 10px; background: #dc2626; color: #ffffff; font-weight: bold; font-size: 13px; text-decoration: none; }
          .btn-logout:hover { background: #b91c1c; }
        </style>
      </head>
      <body>
        <div class="card">
          <div style="font-size: 48px;">✅</div>
          <h2>WhatsApp Connected!</h2>
          <div class="badge">Device Phone: +${userPhone}</div>
          <p class="sub">Session ID: <code>${session.sessionId}</code></p>
          <p class="sub">Storage: <strong>${usingSupabase ? 'Supabase Cloud (Persistent)' : 'Local Disk'}</strong></p>
          <a
            href="/logout?key=${keyParam}&session=${sessParam}&redirect=qr"
            onclick="return confirm('Unlink +${userPhone} from session ${session.sessionId}?')"
            class="btn-logout"
          >
            🔄 Logout &amp; Switch Number
          </a>
        </div>
      </body>
      </html>
    `);
  }

  if (!session.qr) {
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta http-equiv="refresh" content="4">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>body{font-family:sans-serif;text-align:center;padding:50px;background:#f9fafb;}</style>
      </head>
      <body>
        <h3>Initializing WhatsApp Session (${session.sessionId})...</h3>
        <p>Current Status: <strong>${session.info}</strong></p>
        <p>Session Storage: <strong>${usingSupabase ? 'Supabase Cloud' : 'Local Disk'}</strong></p>
        <p style="color:#6b7280;font-size:12px;">Refreshing automatically once the QR code is ready.</p>
      </body>
      </html>
    `);
  }

  const qrDataUrl = await QRCode.toDataURL(session.qr, { width: 320, margin: 2 });
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Link WhatsApp Device</title>
      <meta http-equiv="refresh" content="20">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f3f4f6; }
        .box { background: white; padding: 32px; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); text-align: center; max-width: 440px; border: 1px solid #e5e7eb; }
        h2 { margin: 0 0 8px 0; color: #111827; }
        ol { text-align: left; font-size: 13px; color: #374151; line-height: 1.8; margin: 16px 0; padding-left: 20px; }
        img { border-radius: 12px; border: 1px solid #e5e7eb; }
        .note { font-size: 11px; color: #9ca3af; margin-top: 14px; }
      </style>
    </head>
    <body>
      <div class="box">
        <h2>Link WhatsApp</h2>
        <p style="font-size:12px;color:#4b5563;margin:0">Session: <code>${session.sessionId}</code></p>
        <ol>
          <li>Open <strong>WhatsApp</strong> on your phone</li>
          <li>Tap <strong>Settings / Three Dots ⋮</strong> → <strong>Linked Devices</strong></li>
          <li>Tap <strong>Link a Device</strong> and scan this QR code:</li>
        </ol>
        <img src="${qrDataUrl}" alt="WhatsApp QR Code">
        <p class="note">Refreshes every 20s • Storage: ${usingSupabase ? 'Supabase Cloud' : 'Local Disk'}</p>
      </div>
    </body>
    </html>
  `);
});

// Logout & clear a specific session (default or teacher session)
async function handleLogout(req, res) {
  try {
    const rawSess = req.query.session || req.body?.session_id || DEFAULT_SESSION_ID;
    const session = getOrCreateSession(String(rawSess));

    if (session.reconnectTimer) {
      clearTimeout(session.reconnectTimer);
      session.reconnectTimer = null;
    }

    const oldSock = session.sock;
    const wasConnected = session.connected;
    session.sock = null;
    session.authBundle = null;
    session.connected = false;
    session.qr = null;
    session.pairingCode = null;
    session.pairingPhone = null;
    session.pairingRequestedAt = 0;
    session.isConnecting = false;
    session.hadSavedCreds = false;
    session.info = 'logged out';

    if (oldSock) {
      try {
        oldSock.ev.removeAllListeners();
        if (wasConnected) {
          await Promise.race([
            oldSock.logout().catch(() => {}),
            new Promise((r) => setTimeout(r, 3000)),
          ]);
        }
        oldSock.end(undefined);
      } catch {}
    }

    await session.clearSessionFn().catch(() => {});
    if (usingSupabase) {
      await deleteSupabaseSessionFile(session.sessionId);
    }

    if (session.sessionId === DEFAULT_SESSION_ID || req.query.redirect === 'qr') {
      scheduleSessionReconnect(session, 800);
    }

    if (req.query.redirect === 'qr') {
      const keyParam = encodeURIComponent(
        String(req.get('x-api-key') || req.query.key || API_KEY)
      );
      return res.redirect(`/qr?key=${keyParam}&session=${encodeURIComponent(session.sessionId)}`);
    }

    return res.json({
      success: true,
      session_id: session.sessionId,
      message: `Session "${session.sessionId}" logged out and cleared from Supabase.`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

app.get('/logout', handleLogout);
app.post('/logout', handleLogout);

/**
 * POST /send-instant
 * Priority delivery for single events (RFID check-in/departure).
 * Routed through the anti-ban priority queue so morning gate rushes never flood WhatsApp
 * with simultaneous bursts, while still responding immediately so the RFID scanner never lags!
 */
app.post('/send-instant', async (req, res) => {
  const { number, phone, message, session_id, strict_session, student_name } = req.body || {};
  const target = number || phone;
  const jid = normalizeToWhatsAppJid(target);
  if (!jid || !message) {
    return res.status(400).json({ success: false, error: 'Valid phone number and message text are required.' });
  }

  const { session, fallbackUsed } = await resolveSenderSession(session_id, Boolean(strict_session));
  if (!session.connected || !session.sock) {
    return res.status(503).json({
      success: false,
      error: `WhatsApp session (${session.sessionId}) is not connected. Please link WhatsApp first.`,
    });
  }

  const safety = getSessionSafety(session.sessionId);
  if (safety.cooldownUntil && Date.now() < safety.cooldownUntil) {
    const remMin = Math.ceil((safety.cooldownUntil - Date.now()) / 60000);
    return res.status(429).json({
      success: false,
      error: `Anti-ban safety cooldown active on ${session.sessionId} (${remMin}m remaining: ${safety.cooldownReason}).`,
    });
  }
  if (safety.sentToday >= SAFE_MAX_PER_DAY) {
    return res.status(429).json({
      success: false,
      error: `Daily safe WhatsApp limit (${SAFE_MAX_PER_DAY}/day) reached on ${session.sessionId}.`,
    });
  }

  const enqueueRes = enqueueForSession(session.sessionId, {
    sessionId: session.sessionId,
    strict: true,
    priority: true,
    jid,
    message,
    label: student_name || target,
  });

  return res.json({
    success: true,
    queued: enqueueRes.queued,
    duplicate_skipped: !enqueueRes.queued,
    delivered_to: jid,
    used_session_id: session.sessionId,
    fallback_used: fallbackUsed,
    safety: getSafetySummaryForSession(session.sessionId),
    timestamp: new Date().toISOString(),
  });
});

/**
 * POST /send-personalized
 * Queues a list of personalized messages [{ number, message, session_id?, student_name?, type? }]
 * Automatically routes each student's message through their assigned Guide Teacher's session!
 */
app.post('/send-personalized', async (req, res) => {
  const { messages } = req.body || {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ success: false, error: 'Provide messages array.' });
  }

  // Ensure Main College session + any referenced Guide Teacher sessions that actually have saved creds are booted
  const storedIds = usingSupabase ? new Set(await listStoredSupabaseSessions()) : null;
  const sessionsToBoot = new Set([DEFAULT_SESSION_ID]);
  for (const m of messages) {
    if (!m?.session_id) continue;
    const sid = sanitizeSessionId(m.session_id);
    if (sid === DEFAULT_SESSION_ID) continue;
    const existing = sessions.get(sid);
    const hasStored =
      existing?.connected ||
      existing?.hadSavedCreds ||
      (storedIds ? storedIds.has(sid) : fs.existsSync(path.join(AUTH_DIR, sid, 'creds.json')));
    if (hasStored || m.strict_session) {
      sessionsToBoot.add(sid);
    }
  }

  await Promise.all(
    Array.from(sessionsToBoot).map((id) => ensureSessionLoggedIn(id, 15000))
  );

  const anyConnected = Array.from(sessionsToBoot).some((id) => sessions.get(id)?.connected);
  if (!anyConnected) {
    return res.status(503).json({
      success: false,
      error: 'No WhatsApp session is connected. Please link the Main College WhatsApp or Guide Teacher WhatsApp first.',
    });
  }

  const queued = dispatchPersonalizedQueue(messages);
  return res.json({
    success: true,
    queued,
    message: `Queued ${queued} personalized WhatsApp messages across ${sessionsToBoot.size} active session(s).`,
  });
});

/**
 * GET / POST /check-attendance
 * Cron endpoint: logs into all saved sessions from Supabase, checks today's attendance
 * (skipping weekly off-days & holidays), and dispatches Late & Absent WhatsApp alerts
 * from each student's assigned Guide Teacher's WhatsApp (falling back to college official).
 */
async function handleCheckAttendance(req, res) {
  try {
    const siteUrl = String(
      req.query.site_url || req.body?.site_url || DEFAULT_COLLEGE_SITE_URL
    ).replace(/\/+$/, '');
    const dryRun = req.query.dry_run === 'true' || req.body?.dry_run === true;
    const force = req.query.force === 'true' || req.body?.force === true;
    const ignoreHoliday = req.query.ignore_holiday === 'true' || req.body?.ignore_holiday === true;
    const dateParam = req.query.date || req.body?.date || '';

    if (!dryRun) {
      const ids = await bootAllStoredSessions();
      const start = Date.now();
      while (Date.now() - start < 22000) {
        const pending = ids.filter((id) => {
          const s = sessions.get(id);
          return s && !s.connected && !s.qr;
        });
        if (pending.length === 0) break;
        await new Promise((r) => setTimeout(r, 400));
      }
      const anyConnected = Array.from(sessions.values()).some((s) => s.connected);
      if (!anyConnected) {
        return res.status(503).json({
          success: false,
          connected: false,
          error: 'No WhatsApp session is connected. Please link a device via QR first.',
        });
      }
    }

    const params = new URLSearchParams({ mode: 'prepare' });
    if (dryRun) params.set('dry_run', 'true');
    if (force) params.set('force', 'true');
    if (ignoreHoliday) params.set('ignore_holiday', 'true');
    if (dateParam) params.set('date', String(dateParam));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const backendRes = await fetch(
      `${siteUrl}/api/attendance/daily-notify?${params.toString()}`,
      {
        method: 'GET',
        headers: { 'x-api-key': API_KEY },
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    const payload = await backendRes.json().catch(() => null);
    if (!backendRes.ok || !payload) {
      return res.status(backendRes.status || 500).json({
        success: false,
        error: payload?.error || `College website returned HTTP ${backendRes.status}`,
      });
    }

    if (payload.skipped) {
      return res.status(200).json({
        success: true,
        skipped: true,
        is_holiday: payload.is_holiday,
        reason: payload.reason,
        date: payload.date,
        formatted_date: payload.formatted_date,
        sent_count: 0,
      });
    }

    const messages = Array.isArray(payload.messages) ? payload.messages : [];
    if (dryRun) {
      return res.status(200).json({
        success: true,
        dry_run: true,
        date: payload.date,
        formatted_date: payload.formatted_date,
        stats: payload.stats,
        preview_count: messages.length,
        preview: messages.map((m) => ({
          student_name: m.student_name,
          student_code: m.student_code,
          type: m.type,
          number: m.number,
          session_id: m.session_id || DEFAULT_SESSION_ID,
          guide_teacher_name: m.guide_teacher_name || 'College Official',
        })),
      });
    }

    const queuedCount = dispatchPersonalizedQueue(messages);

    return res.status(200).json({
      success: true,
      skipped: false,
      date: payload.date,
      formatted_date: payload.formatted_date,
      queued_count: queuedCount,
      stats: payload.stats,
      message:
        queuedCount > 0
          ? `Dispatching ${queuedCount} attendance alerts (${payload.stats?.late_alerts_queued || 0} late, ${payload.stats?.absent_alerts_queued || 0} absent) via Guide Teachers / College WhatsApp.`
          : 'Attendance checked: no new late or absent alerts to send right now.',
    });
  } catch (err) {
    console.error('/check-attendance error:', err);
    return res.status(500).json({
      success: false,
      error: err.message || 'Attendance check failed.',
    });
  }
}

app.get('/check-attendance', handleCheckAttendance);
app.post('/check-attendance', handleCheckAttendance);

/**
 * POST /send
 * Batch / broadcast delivery for multiple numbers from a specified session (or default).
 */
app.post('/send', async (req, res) => {
  let { numbers, number, message, session_id, strict_session } = req.body || {};

  if (!numbers && number) {
    numbers = [number];
  }
  if (!Array.isArray(numbers) || numbers.length === 0 || !message) {
    return res.status(400).json({ success: false, error: 'Provide numbers (array) and message text.' });
  }

  const { session, fallbackUsed } = await resolveSenderSession(session_id, Boolean(strict_session));
  if (!session.connected || !session.sock) {
    return res.status(503).json({
      success: false,
      error: `WhatsApp session (${session.sessionId}) is not connected. Please scan QR code first.`,
    });
  }

  const items = numbers
    .map((n) => ({
      number: n,
      message,
      session_id: session.sessionId,
      strict_session: true,
    }))
    .filter((i) => Boolean(normalizeToWhatsAppJid(i.number)));

  if (items.length === 0) {
    return res.status(400).json({ success: false, error: 'No valid phone numbers found.' });
  }

  const queued = dispatchPersonalizedQueue(items);
  return res.json({
    success: true,
    used_session_id: session.sessionId,
    fallback_used: fallbackUsed,
    message: `Dispatching WhatsApp broadcast to ${queued} recipients from ${session.sessionId}...`,
    count: queued,
  });
});

// Flush ALL active sessions cleanly before Render terminates the container
async function handleShutdown(signal) {
  console.log(`Received ${signal}, flushing ${sessions.size} WhatsApp session(s) to storage...`);
  await Promise.allSettled(
    Array.from(sessions.values()).map((s) => s.flushSessionFn())
  );
  process.exit(0);
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('unhandledRejection', (e) => console.log('Unhandled Rejection:', e));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(
    `College Multi-Session WhatsApp API running on port ${port} (Auth Storage: ${
      usingSupabase ? 'Supabase Private Bucket' : `Local Disk ${AUTH_DIR}`
    })`
  );
});

bootAllStoredSessions();
