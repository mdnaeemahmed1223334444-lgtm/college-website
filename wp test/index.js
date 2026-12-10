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
 * Per-session background delivery queues so each Guide Teacher's WhatsApp sends
 * independently with a 3-second spacing between messages.
 */
const activeQueues = new Map();

function enqueueForSession(sessionId, item) {
  const cleanId = sanitizeSessionId(sessionId);
  if (!activeQueues.has(cleanId)) {
    activeQueues.set(cleanId, { running: false, items: [] });
  }
  const q = activeQueues.get(cleanId);
  q.items.push(item);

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
          if (!session.connected || !session.sock) {
            console.error(
              `[${cleanId}] Skipping delivery to ${next.label}: no connected WhatsApp session.`
            );
          } else {
            await session.sock.sendMessage(next.jid, { text: next.message });
            sent++;
          }
        } catch (err) {
          console.error(`[${cleanId}] Failed delivery to ${next.label} (${next.jid}):`, err.message);
        }
        if (q.items.length > 0) {
          await new Promise((r) => setTimeout(r, 3000));
        }
      }
      q.running = false;
      console.log(`[${cleanId}] Queue finished: ${sent}/${total} messages delivered.`);
    })();
  }
}

function dispatchPersonalizedQueue(items) {
  let queuedCount = 0;
  for (const item of items || []) {
    const jid = normalizeToWhatsAppJid(item.number || item.phone);
    if (!jid || !item.message) continue;
    const requestedSessionId = sanitizeSessionId(item.session_id || DEFAULT_SESSION_ID);
    const isStrict = Boolean(item.strict_session);
    let effectiveSessionId = requestedSessionId;

    // Route unassigned students & unlinked guide-teacher fallbacks through the single Main WhatsApp queue
    // so messages on the Main WhatsApp socket stay cleanly serialized with 3-second spacing.
    if (!isStrict && requestedSessionId !== DEFAULT_SESSION_ID) {
      const teacherSess = sessions.get(requestedSessionId);
      if (!teacherSess || (!teacherSess.connected && !teacherSess.hadSavedCreds)) {
        effectiveSessionId = DEFAULT_SESSION_ID;
      }
    }

    enqueueForSession(effectiveSessionId, {
      sessionId: effectiveSessionId,
      strict: isStrict,
      jid,
      message: item.message,
      label: item.student_name || item.number || 'recipient',
    });
    queuedCount++;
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
 * Instant direct delivery for single events (RFID check-in/departure).
 * Supports `session_id` to send from a student's assigned Guide Teacher's WhatsApp!
 */
app.post('/send-instant', async (req, res) => {
  const { number, phone, message, session_id, strict_session } = req.body || {};
  const target = number || phone;
  const jid = normalizeToWhatsAppJid(target);
  if (!jid || !message) {
    return res.status(400).json({ success: false, error: 'Valid phone number and message text are required.' });
  }

  const { session, fallbackUsed } = await resolveSenderSession(session_id, Boolean(strict_session));
  if (!session.connected || !session.sock) {
    return res.status(503).json({
      success: false,
      error: `WhatsApp session (${session.sessionId}) is not connected. Please scan QR code first.`,
    });
  }

  try {
    const result = await session.sock.sendMessage(jid, { text: message });
    return res.json({
      success: true,
      delivered_to: jid,
      used_session_id: session.sessionId,
      fallback_used: fallbackUsed,
      message_id: result?.key?.id || null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error(`[${session.sessionId}] Instant send failed for:`, target, err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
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
