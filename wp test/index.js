import express from 'express';
import QRCode from 'qrcode';
import pino from 'pino';
import fs from 'fs';
import * as baileys from '@whiskeysockets/baileys';
import { isSupabaseAuthEnabled, useSupabaseAuthState } from './supabase-auth.js';

const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = baileys;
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

// Fallback local directory if Supabase env vars are not provided
let AUTH_DIR = process.env.AUTH_DIR || './auth';
if (!isSupabaseAuthEnabled()) {
  try {
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  } catch {
    console.log(`Cannot write to ${AUTH_DIR}, using ./auth instead`);
    AUTH_DIR = './auth';
    fs.mkdirSync(AUTH_DIR, { recursive: true });
  }
}

let sock = null,
  qr = null,
  connected = false,
  info = 'starting',
  isConnecting = false,
  reconnectTimer = null,
  flushSessionFn = async () => {},
  clearSessionFn = async () => {};

const usingSupabase = isSupabaseAuthEnabled();

/**
 * Normalizes phone numbers for WhatsApp.
 * - Strips non-digits (+, spaces, hyphens).
 * - Converts Bangladesh 11-digit numbers starting with 0 (e.g. 01712345678) to 8801712345678.
 * - Formats to WhatsApp JID (@s.whatsapp.net).
 */
function normalizeToWhatsAppJid(raw) {
  if (!raw) return null;
  let digits = String(raw).replace(/\D/g, '');
  if (!digits) return null;

  if (digits.startsWith('0') && digits.length === 11) {
    digits = '88' + digits;
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = '880' + digits;
  }

  return `${digits}@s.whatsapp.net`;
}

function scheduleReconnect(delayMs = 3000) {
  if (reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delayMs);
}

async function connect() {
  if (isConnecting) return;
  isConnecting = true;

  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  try {
    let state, saveCreds;

    if (usingSupabase) {
      const supaAuth = await useSupabaseAuthState();
      state = supaAuth.state;
      saveCreds = supaAuth.saveCreds;
      flushSessionFn = supaAuth.flushAuthState;
      clearSessionFn = supaAuth.clearAuthState;
    } else {
      const localAuth = await useMultiFileAuthState(AUTH_DIR);
      state = localAuth.state;
      saveCreds = localAuth.saveCreds;
      flushSessionFn = async () => {};
      clearSessionFn = async () => {
        fs.rmSync(AUTH_DIR, { recursive: true, force: true });
        fs.mkdirSync(AUTH_DIR, { recursive: true });
      };
    }

    let version;
    try {
      ({ version } = await fetchLatestBaileysVersion());
    } catch {}

    // Close previous socket cleanly if any
    if (sock) {
      try {
        sock.ev.removeAllListeners();
        sock.end(undefined);
      } catch {}
    }

    sock = makeWASocket({
      auth: state,
      version,
      logger: pino({ level: 'silent' }),
      browser: ['College Attendance & Notification System', 'Chrome', '1.0.0'],
      syncFullHistory: false,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr: newQr }) => {
      if (newQr) {
        qr = newQr;
        info = 'qr ready';
        console.log('WhatsApp QR Code ready for scanning');
      }

      if (connection === 'open') {
        connected = true;
        qr = null;
        info = 'connected';
        isConnecting = false;
        const userPhone = sock?.user?.id?.split(':')[0] || 'Unknown';
        console.log(`WhatsApp Connected Successfully! Account Phone: +${userPhone}`);
        // Persist newly linked session immediately to Supabase
        await flushSessionFn().catch(() => {});
      }

      if (connection === 'close') {
        connected = false;
        isConnecting = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        info = `closed (code ${code}), retrying...`;
        console.log(info, lastDisconnect?.error?.message || '');

        if (code === DisconnectReason.loggedOut) {
          console.log('Session logged out from phone, clearing stored credentials...');
          qr = null;
          await clearSessionFn().catch(() => {});
        } else {
          // Ensure any updated keys/creds before disconnect are flushed before reconnecting
          await flushSessionFn().catch(() => {});
        }

        scheduleReconnect(code === DisconnectReason.restartRequired ? 1000 : 3000);
      }
    });
  } catch (e) {
    isConnecting = false;
    info = 'error: ' + e.message;
    console.error('Connection error:', e);
    scheduleReconnect(5000);
  }
}

/**
 * Ensures WhatsApp socket is logged in (restoring from Supabase if needed)
 * and waits up to `maxWaitMs` for the connection handshake to finish.
 */
async function ensureLoggedIn(maxWaitMs = 25000) {
  if (connected) {
    return { connected: true, already_connected: true, waited_ms: 0 };
  }

  const start = Date.now();
  if (!isConnecting) {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    connect();
  }

  while (!connected && Date.now() - start < maxWaitMs) {
    // If QR is generated, no saved session exists to auto-login with
    if (qr) {
      break;
    }
    await new Promise((r) => setTimeout(r, 400));
  }

  return {
    connected,
    already_connected: false,
    waited_ms: Date.now() - start,
  };
}

/**
 * Shared background delivery helper for personalized messages.
 */
function dispatchPersonalizedQueue(items) {
  const validItems = (items || [])
    .map((item) => ({
      jid: normalizeToWhatsAppJid(item.number || item.phone),
      message: item.message,
      label: item.student_name || item.number || 'recipient',
    }))
    .filter((i) => i.jid && i.message);

  if (validItems.length === 0) return 0;

  (async () => {
    let successCount = 0;
    for (const item of validItems) {
      try {
        await sock.sendMessage(item.jid, { text: item.message });
        successCount++;
      } catch (e) {
        console.error('Failed personalized delivery to:', item.label, item.jid, e.message);
      }
      // 3-second polite delay to prevent WhatsApp spam bans
      await new Promise((r) => setTimeout(r, 3000));
    }
    console.log(
      `Personalized attendance/alert dispatch finished: ${successCount}/${validItems.length} delivered.`
    );
  })();

  return validItems.length;
}

const app = express();
app.use(express.json());

// Public endpoints (no key required for quick uptime checks)
app.get('/', (_, res) => {
  res.json({
    app: 'College WhatsApp Notification Microservice',
    connected,
    status: info,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    phone: sock?.user?.id ? `+${sock.user.id.split(':')[0]}` : null,
    uptime_seconds: Math.floor(process.uptime()),
  });
});

app.get('/ping', (_, res) => res.send('ok'));

// Keep-Alive & Cron Job endpoint for console.cron-job.org or UptimeRobot
app.get('/cron', (_, res) => {
  if (!connected && !isConnecting && !reconnectTimer && info.includes('closed')) {
    console.log('Cron ping detected disconnected socket, triggering reconnect...');
    connect();
  }
  res.json({
    status: 'alive',
    service: 'college-whatsapp-api',
    render_keepalive: true,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    connected,
    whatsapp_status: info,
    phone: sock?.user?.id ? `+${sock.user.id.split(':')[0]}` : null,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/keep-alive', (_, res) => res.redirect('/cron'));

/**
 * GET /login  (aliases: /auto-login, /warmup)
 * Morning / Cron endpoint: wakes up Render, downloads the session from Supabase,
 * and awaits until WhatsApp finishes logging in so later requests deliver instantly.
 */
async function handleWarmupLogin(req, res) {
  const waitParam = parseInt(String(req.query.wait || '25'), 10);
  const waitMs = Math.min(Math.max(isNaN(waitParam) ? 25 : waitParam, 0), 45) * 1000;

  const loginState = await ensureLoggedIn(waitMs);

  res.status(200).json({
    success: loginState.connected,
    connected: loginState.connected,
    already_connected: loginState.already_connected,
    status: info,
    has_qr: Boolean(qr),
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    phone: sock?.user?.id ? `+${sock.user.id.split(':')[0]}` : null,
    waited_ms: loginState.waited_ms,
    timestamp: new Date().toISOString(),
  });
}

app.get('/login', handleWarmupLogin);
app.get('/auto-login', handleWarmupLogin);
app.get('/warmup', handleWarmupLogin);

// API Key authentication middleware for protected endpoints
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

// Detailed JSON status endpoint for Next.js College Website
app.get('/status', (_, res) => {
  res.json({
    connected,
    status: info,
    auth_storage: usingSupabase ? 'supabase' : 'local_disk',
    phone: sock?.user?.id?.split(':')[0] || null,
    name: sock?.user?.name || null,
    has_qr: Boolean(qr),
  });
});

// Interactive QR Code linking web page
app.get('/qr', async (req, res) => {
  const keyParam = encodeURIComponent(
    String(req.get('x-api-key') || req.query.key || API_KEY)
  );
  if (connected) {
    const userPhone = sock?.user?.id?.split(':')[0] || '';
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
          .badge { display: inline-block; background: #dcfce7; color: #166534; padding: 6px 16px; border-radius: 9999px; font-weight: bold; font-size: 13px; margin: 12px 0; }
          .sub { font-size: 11px; color: #6b7280; margin-top: 12px; }
          .btn-logout { display: inline-block; margin-top: 18px; padding: 10px 20px; border-radius: 10px; background: #dc2626; color: #ffffff; font-weight: bold; font-size: 13px; text-decoration: none; border: none; cursor: pointer; }
          .btn-logout:hover { background: #b91c1c; }
        </style>
      </head>
      <body>
        <div class="card">
          <div style="font-size: 48px;">✅</div>
          <h2>WhatsApp Connected!</h2>
          <div class="badge">Device Phone: +${userPhone}</div>
          <p>The college notification microservice is active and ready to deliver RFID attendance alerts and circulars.</p>
          <p class="sub">Session storage: <strong>${usingSupabase ? 'Supabase Cloud (Persistent)' : 'Local Disk'}</strong></p>
          <a
            href="/logout?key=${keyParam}&redirect=qr"
            onclick="return confirm('Unlink +${userPhone} and switch to a different WhatsApp number?')"
            class="btn-logout"
          >
            🔄 Logout &amp; Switch Number
          </a>
        </div>
      </body>
      </html>
    `);
  }

  if (!qr) {
    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta http-equiv="refresh" content="4">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <style>body{font-family:sans-serif;text-align:center;padding:50px;background:#f9fafb;}</style>
      </head>
      <body>
        <h3>Initializing WhatsApp Baileys Engine...</h3>
        <p>Current Status: <strong>${info}</strong></p>
        <p>Session Storage: <strong>${usingSupabase ? 'Supabase Cloud' : 'Local Disk'}</strong></p>
        <p style="color:#6b7280;font-size:12px;">This page will automatically refresh once the QR code is generated.</p>
      </body>
      </html>
    `);
  }

  const qrDataUrl = await QRCode.toDataURL(qr, { width: 320, margin: 2 });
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
        h2 { margin: 0 0 10px 0; color: #111827; }
        ol { text-align: left; font-size: 13px; color: #374151; line-height: 1.8; margin: 20px 0; padding-left: 20px; }
        img { border-radius: 12px; border: 1px solid #e5e7eb; }
        .note { font-size: 11px; color: #9ca3af; margin-top: 14px; }
      </style>
    </head>
    <body>
      <div class="box">
        <h2>Link College WhatsApp</h2>
        <ol>
          <li>Open <strong>WhatsApp</strong> on your official phone</li>
          <li>Tap <strong>Settings / Three Dots ⋮</strong> → <strong>Linked Devices</strong></li>
          <li>Tap <strong>Link a Device</strong> and point your camera at this QR code:</li>
        </ol>
        <img src="${qrDataUrl}" alt="WhatsApp QR Code">
        <p class="note">QR refreshes automatically every 20 seconds. Session storage: ${usingSupabase ? 'Supabase Cloud' : 'Local Disk'}</p>
      </div>
    </body>
    </html>
  `);
});

// Reset / unlink current WhatsApp session to switch to another phone number
async function handleLogout(req, res) {
  try {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const oldSock = sock;
    const wasConnected = connected;
    sock = null;
    connected = false;
    qr = null;
    isConnecting = false;
    info = 'logged out, preparing new QR...';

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

    await clearSessionFn();
    if (usingSupabase) {
      // Ensure Supabase bucket session file is cleared even if connect() hadn't initialized yet
      const supaAuth = await useSupabaseAuthState().catch(() => null);
      if (supaAuth) await supaAuth.clearAuthState().catch(() => {});
    }

    // Start generating a fresh QR code right away
    scheduleReconnect(800);

    if (req.query.redirect === 'qr' || req.method === 'GET') {
      const keyParam = encodeURIComponent(
        String(req.get('x-api-key') || req.query.key || API_KEY)
      );
      if (req.query.redirect === 'qr') {
        return res.redirect(`/qr?key=${keyParam}`);
      }
    }

    return res.json({
      success: true,
      message: 'WhatsApp logged out and session cleared. Open /qr to scan a new phone number.',
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: err.message });
  }
}

app.get('/logout', handleLogout);
app.post('/logout', handleLogout);

/**
 * POST /send-instant
 * Instant direct delivery for single events (e.g. RFID Attendance check-in/departure alerts).
 */
app.post('/send-instant', async (req, res) => {
  const { number, phone, message } = req.body;
  if (!connected) {
    await ensureLoggedIn(15000);
  }
  if (!connected) {
    return res.status(503).json({ success: false, error: 'WhatsApp not connected. Please scan QR code first.' });
  }

  const target = number || phone;
  const jid = normalizeToWhatsAppJid(target);
  if (!jid || !message) {
    return res.status(400).json({ success: false, error: 'Valid phone number and message text are required.' });
  }

  try {
    const result = await sock.sendMessage(jid, { text: message });
    return res.json({
      success: true,
      delivered_to: jid,
      message_id: result?.key?.id || null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Instant send failed for:', target, err.message);
    return res.status(500).json({ success: false, error: err.message });
  }
});

/**
 * POST /send-personalized
 * Queues a list of personalized messages [{ number, message, student_name, type }]
 */
app.post('/send-personalized', async (req, res) => {
  const { messages } = req.body || {};
  if (!connected) {
    await ensureLoggedIn(18000);
  }
  if (!connected) {
    return res.status(503).json({ success: false, error: 'WhatsApp not connected. Please scan QR code first.' });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ success: false, error: 'Provide messages array.' });
  }

  const queued = dispatchPersonalizedQueue(messages);
  return res.json({
    success: true,
    queued,
    message: `Queued ${queued} personalized WhatsApp messages for background delivery.`,
  });
});

/**
 * GET / POST /check-attendance
 * Cron endpoint: logs into WhatsApp from Supabase, checks today's attendance on the
 * college website (skipping weekly off-days & holidays), and automatically sends
 * personalized WhatsApp alerts for Late and Absent students.
 */
async function handleCheckAttendance(req, res) {
  try {
    const siteUrl = String(req.query.site_url || req.body?.site_url || DEFAULT_COLLEGE_SITE_URL).replace(/\/+$/, '');
    const dryRun = req.query.dry_run === 'true' || req.body?.dry_run === true;
    const force = req.query.force === 'true' || req.body?.force === true;
    const ignoreHoliday = req.query.ignore_holiday === 'true' || req.body?.ignore_holiday === true;
    const dateParam = req.query.date || req.body?.date || '';

    // 1. Ensure WhatsApp session is logged in from Supabase before checking/sending
    if (!dryRun) {
      const loginState = await ensureLoggedIn(25000);
      if (!loginState.connected) {
        return res.status(503).json({
          success: false,
          connected: false,
          status: info,
          has_qr: Boolean(qr),
          error: 'WhatsApp is not connected yet. Open /qr to scan QR or wait for session sync.',
        });
      }
    }

    // 2. Ask the college website to evaluate holidays, weekly off-days, and late/absent students
    const params = new URLSearchParams({ mode: 'prepare' });
    if (dryRun) params.set('dry_run', 'true');
    if (force) params.set('force', 'true');
    if (ignoreHoliday) params.set('ignore_holiday', 'true');
    if (dateParam) params.set('date', String(dateParam));

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const backendRes = await fetch(`${siteUrl}/api/attendance/daily-notify?${params.toString()}`, {
      method: 'GET',
      headers: {
        'x-api-key': API_KEY,
      },
      signal: controller.signal,
    });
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
          ? `Dispatching ${queuedCount} attendance alerts (${payload.stats?.late_alerts_queued || 0} late, ${payload.stats?.absent_alerts_queued || 0} absent) in background.`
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
 * Batch / broadcast delivery for multiple numbers (or single).
 */
app.post('/send', async (req, res) => {
  let { numbers, number, message } = req.body;
  if (!connected) {
    await ensureLoggedIn(15000);
  }
  if (!connected) {
    return res.status(503).json({ success: false, error: 'WhatsApp not connected. Please scan QR code first.' });
  }

  if (!numbers && number) {
    numbers = [number];
  }

  if (!Array.isArray(numbers) || numbers.length === 0 || !message) {
    return res.status(400).json({ success: false, error: 'Provide numbers (array) and message text.' });
  }

  const validJids = numbers.map(normalizeToWhatsAppJid).filter(Boolean);
  if (validJids.length === 0) {
    return res.status(400).json({ success: false, error: 'No valid phone numbers found.' });
  }

  res.json({
    success: true,
    message: `Dispatching WhatsApp broadcast to ${validJids.length} recipients...`,
    count: validJids.length,
  });

  (async () => {
    let successCount = 0;
    for (const jid of validJids) {
      try {
        await sock.sendMessage(jid, { text: message });
        successCount++;
      } catch (e) {
        console.error('Failed delivery to:', jid, e.message);
      }
      await new Promise((r) => setTimeout(r, 3500));
    }
    console.log(`Broadcast completed: ${successCount}/${validJids.length} messages delivered successfully.`);
  })();
});

// Flush pending auth writes cleanly before Render terminates the container
async function handleShutdown(signal) {
  console.log(`Received ${signal}, flushing WhatsApp session to storage...`);
  try {
    await flushSessionFn();
  } catch {}
  process.exit(0);
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('unhandledRejection', (e) => console.log('Unhandled Rejection:', e));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(
    `College WhatsApp API Microservice running on port ${port} (Auth Storage: ${
      usingSupabase ? 'Supabase Private Bucket' : `Local Disk ${AUTH_DIR}`
    })`
  );
});

connect();
