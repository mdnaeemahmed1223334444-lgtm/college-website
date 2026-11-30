import express from 'express';
import QRCode from 'qrcode';
import pino from 'pino';
import fs from 'fs';
import * as baileys from '@whiskeysockets/baileys';

const { useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = baileys;
const makeWASocket =
  typeof baileys.default === 'function'
    ? baileys.default
    : typeof baileys.default?.default === 'function'
    ? baileys.default.default
    : baileys.makeWASocket;

const API_KEY = process.env.API_KEY || 'college_whatsapp_secret_key_2026';

// Use AUTH_DIR if it's writable (e.g. Render persistent disk /data/auth), otherwise fall back to ./auth
let AUTH_DIR = process.env.AUTH_DIR || './auth';
try {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
} catch {
  console.log(`Cannot write to ${AUTH_DIR}, using ./auth instead`);
  AUTH_DIR = './auth';
  fs.mkdirSync(AUTH_DIR, { recursive: true });
}

let sock,
  qr,
  connected = false,
  info = 'starting';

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

  // Bangladesh 11-digit local format: 01xxxxxxxxx -> 8801xxxxxxxxx
  if (digits.startsWith('0') && digits.length === 11) {
    digits = '88' + digits;
  } else if (digits.length === 10 && digits.startsWith('1')) {
    // 10 digits without leading 0: 17xxxxxxxx -> 88017xxxxxxxx
    digits = '880' + digits;
  }

  return `${digits}@s.whatsapp.net`;
}

async function connect() {
  try {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    let version;
    try {
      ({ version } = await fetchLatestBaileysVersion());
    } catch {}

    sock = makeWASocket({
      auth: state,
      version,
      logger: pino({ level: 'silent' }),
      browser: ['College Attendance & Notification System', 'Chrome', '1.0.0'],
    });

    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect, qr: newQr }) => {
      if (newQr) {
        qr = newQr;
        info = 'qr ready';
        console.log('WhatsApp QR Code ready for scanning');
      }
      if (connection === 'open') {
        connected = true;
        qr = null;
        info = 'connected';
        const userPhone = sock?.user?.id?.split(':')[0] || 'Unknown';
        console.log(`WhatsApp Connected Successfully! Account Phone: +${userPhone}`);
      }
      if (connection === 'close') {
        connected = false;
        const code = lastDisconnect?.error?.output?.statusCode;
        info = `closed (code ${code}), retrying...`;
        console.log(info, lastDisconnect?.error?.message);
        if (code === DisconnectReason.loggedOut) {
          console.log('Session logged out, clearing auth credentials directory...');
          fs.rmSync(AUTH_DIR, { recursive: true, force: true });
          fs.mkdirSync(AUTH_DIR, { recursive: true });
        }
        setTimeout(connect, 3000);
      }
    });
  } catch (e) {
    info = 'error: ' + e.message;
    console.error('Connection error:', e);
    setTimeout(connect, 5000);
  }
}

const app = express();
app.use(express.json());

// Public endpoints (no key required for quick uptime checks)
app.get('/', (_, res) => {
  res.json({
    app: 'College WhatsApp Notification Microservice',
    connected,
    status: info,
    phone: sock?.user?.id ? `+${sock.user.id.split(':')[0]}` : null,
    uptime_seconds: Math.floor(process.uptime()),
  });
});

app.get('/ping', (_, res) => res.send('ok'));

// Keep-Alive & Cron Job endpoint for console.cron-job.org or UptimeRobot
// Keeps Render Free tier active 24/7 by preventing the 15-minute inactivity spin-down
app.get('/cron', (_, res) => {
  if (!connected && info.includes('closed')) {
    console.log('Cron ping detected disconnected socket, triggering reconnect...');
    connect();
  }
  res.json({
    status: 'alive',
    service: 'college-whatsapp-api',
    render_keepalive: true,
    connected,
    whatsapp_status: info,
    phone: sock?.user?.id ? `+${sock.user.id.split(':')[0]}` : null,
    uptime_seconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.get('/keep-alive', (_, res) => res.redirect('/cron'));

// API Key authentication middleware for protected endpoints
app.use((req, res, next) => {
  const providedKey = req.get('x-api-key') || req.query.key || req.headers['authorization']?.replace('Bearer ', '');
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
    phone: sock?.user?.id?.split(':')[0] || null,
    name: sock?.user?.name || null,
    has_qr: Boolean(qr),
  });
});

// Interactive QR Code linking web page
app.get('/qr', async (req, res) => {
  const currentKey = req.get('x-api-key') || req.query.key || API_KEY;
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
          .card { background: white; padding: 40px; border-radius: 16px; box-shadow: 0 10px 25px rgba(0,0,0,0.08); text-align: center; max-width: 420px; border: 1px solid #bbf7d0; }
          h2 { color: #15803d; margin-top: 0; }
          p { color: #4b5563; line-height: 1.5; font-size: 14px; }
          .badge { display: inline-block; background: #dcfce7; color: #166534; padding: 6px 16px; border-radius: 9999px; font-weight: bold; font-size: 13px; margin: 12px 0; }
        </style>
      </head>
      <body>
        <div class="card">
          <div style="font-size: 48px;">✅</div>
          <h2>WhatsApp Connected!</h2>
          <div class="badge">Device Phone: +${userPhone}</div>
          <p>The college notification microservice is active and ready to deliver RFID attendance alerts and circulars.</p>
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
        <p class="note">QR refreshes automatically every 20 seconds. Keep this tab open while linking.</p>
      </div>
    </body>
    </html>
  `);
});

/**
 * POST /send-instant
 * Instant direct delivery for single events (e.g. RFID Attendance check-in/departure alerts).
 * Delivers immediately without the bulk queue delay.
 */
app.post('/send-instant', async (req, res) => {
  const { number, phone, message } = req.body;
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
 * POST /send
 * Batch / broadcast delivery for multiple numbers (or single).
 * Sends with a polite delay between contacts to avoid spam filters.
 */
app.post('/send', (req, res) => {
  let { numbers, number, message } = req.body;
  if (!connected) {
    return res.status(503).json({ success: false, error: 'WhatsApp not connected. Please scan QR code first.' });
  }

  // Allow passing either single number or numbers array
  if (!numbers && number) {
    numbers = [number];
  }

  if (!Array.isArray(numbers) || numbers.length === 0 || !message) {
    return res.status(400).json({ success: false, error: 'Provide numbers (array) and message text.' });
  }

  // Filter and normalize
  const validJids = numbers.map(normalizeToWhatsAppJid).filter(Boolean);
  if (validJids.length === 0) {
    return res.status(400).json({ success: false, error: 'No valid phone numbers found.' });
  }

  res.json({
    success: true,
    message: `Dispatching WhatsApp broadcast to ${validJids.length} recipients...`,
    count: validJids.length,
  });

  // Asynchronous queue loop
  (async () => {
    let successCount = 0;
    for (const jid of validJids) {
      try {
        await sock.sendMessage(jid, { text: message });
        successCount++;
      } catch (e) {
        console.error('Failed delivery to:', jid, e.message);
      }
      // 3.5s delay between messages to respect WhatsApp rate limits
      await new Promise((r) => setTimeout(r, 3500));
    }
    console.log(`Broadcast completed: ${successCount}/${validJids.length} messages delivered successfully.`);
  })();
});

process.on('unhandledRejection', (e) => console.log('Unhandled Rejection:', e));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`College WhatsApp API Microservice running on port ${port}`);
});

connect();
