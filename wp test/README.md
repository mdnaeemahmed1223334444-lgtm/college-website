# College WhatsApp Notification Microservice (Render Deployment Guide)

This microservice runs a WhatsApp Web socket client using **@whiskeysockets/baileys**. It connects your official college WhatsApp number with your **Hedayet Rashida Memorial Degree College (HRMDC)** portal for automated RFID attendance alerts and campus broadcasts.

---

## 🆓 Complete Render FREE Tier Setup with Supabase Session Persistence

Render Free instances do not have persistent disks, so local `./auth` files are wiped whenever Render restarts or sleeps.  
To stay **logged in permanently on Render Free**, this service automatically saves your WhatsApp session inside a **private Supabase Storage bucket (`whatsapp-auth`)**—no manual SQL needed!

### 1. Create Web Service on Render
1. Go to [https://dashboard.render.com](https://dashboard.render.com) and click **New +** → **Web Service**.
2. Connect your GitHub repository (`college-website`).
3. Fill in the fields:
   - **Name:** `college-whatsapp-api`
   - **Region:** `Singapore` (closest to Bangladesh)
   - **Branch:** `main`
   - **Root Directory:** `wp test`
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free` ($0/month)
4. **Environment Variables (CRITICAL for Persistent Login):**
   Click **Add Environment Variable** and add these 3 variables:
   - `API_KEY` = `college_whatsapp_secret_key_2026` *(or your own secret key)*
   - `SUPABASE_URL` = *(copy `PRIVATE_SUPABASE_URL` or `MAIN_SUPABASE_URL` from your website's `.env`)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(copy the matching `*_SUPABASE_SERVICE_ROLE_KEY` from your website's `.env`)*
5. **Disks:** Leave empty! *(Session is stored safely in Supabase Storage instead of local disk)*.
6. Click **Deploy Web Service**.

> 🔒 **Security Note:** The service automatically creates a **private** bucket (`whatsapp-auth`, `public: false`) in your Supabase project, so only your Render service using the `service_role` key can read or write your WhatsApp credentials.

---

## ⏰ Keep It Running 24/7 for Free (using cron-job.org)

1. Go to [https://console.cron-job.org/](https://console.cron-job.org/) and log in.
2. Click **Create Cronjob**:
   - **Title:** `College WhatsApp Keepalive`
   - **URL:** `https://YOUR-APP.onrender.com/cron`
   - **Schedule:** **Every 5 minutes** (or Every 10 minutes)
   - **Request Method:** `GET`
3. Click **Create**.

---

## 📱 Linking Your WhatsApp Device

1. Once deployed, verify that `https://YOUR-APP.onrender.com/` shows `"auth_storage": "supabase"`.
2. Open: `https://YOUR-APP.onrender.com/qr?key=YOUR_API_KEY`
3. Scan the QR code in **WhatsApp → Settings (⋮) → Linked Devices → Link a Device**.
4. Once scanned, the session immediately uploads to Supabase Storage and persists across Render restarts!

---

## 📡 Endpoints Summary

| Endpoint | Access | Purpose |
| :--- | :--- | :--- |
| `GET /` | **Public** | Health + confirms `auth_storage: "supabase"`. |
| `GET /login` | **Public** | **Morning auto-login cron endpoint** (`/warmup`): restores Supabase session & waits until WhatsApp connects. |
| `GET /check-attendance` | **API Key** | **Daily attendance cron endpoint** (`?key=...`): checks today's attendance (skipping weekly off-days & holidays) and dispatches Late & Absent WhatsApp alerts. |
| `GET /cron` | **Public** | **Use in cron-job.org** to keep Render awake 24/7. |
| `GET /ping` | **Public** | Basic uptime check (`ok`). |
| `GET /status` | **API Key** | JSON status `{ connected, auth_storage, phone }`. |
| `GET /qr` | **API Key** | Web page with QR code for device linking. |
| `POST /logout` | **API Key** | Unlink device and clear Supabase session. |
| `POST /send-instant` | **API Key** | Immediate delivery for RFID attendance alerts. |
| `POST /send-personalized` | **API Key** | Queued delivery for personalized attendance messages. |
| `POST /send` | **API Key** | Bulk dispatch for broadcasts to multiple numbers. |
