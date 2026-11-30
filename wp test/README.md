# College WhatsApp Notification Microservice (Render Deployment Guide)

This microservice runs a WhatsApp Web socket client using **@whiskeysockets/baileys**. It connects your official college WhatsApp number with your **Hedayet Rashida Memorial Degree College (HRMDC)** portal for automated RFID attendance alerts and campus broadcasts.

---

## 🆓 Complete Render FREE Tier Setup (Step-by-Step)

If you are using Render for **FREE**:

### 1. Create Web Service on Render
1. Go to [https://dashboard.render.com](https://dashboard.render.com) and click **New +** → **Web Service**.
2. Connect your GitHub repository (`college-website`).
3. Fill in the fields:
   - **Name:** `college-whatsapp-api`
   - **Region:** `Singapore` (or nearest to Bangladesh)
   - **Branch:** `main`
   - **Root Directory:** `wp test`  
     *(⚠️ Do NOT set this to `/data`! Root Directory means the folder inside your GitHub repository where `package.json` is located. Set it to `wp test`)*
   - **Runtime:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Instance Type:** `Free` ($0/month)
4. **Environment Variables:**
   - Click **Add Environment Variable**:
     - `API_KEY` = `college_whatsapp_secret_key_2026` *(or any strong secret key you prefer)*
     - `AUTH_DIR` = `./auth`
5. **Disks:**
   - Leave empty! *(Persistent disks are not available on the free tier; the service saves session in `./auth` automatically)*.
6. Click **Deploy Web Service**.

---

## ⏰ How to Keep It Running 24/7 for Free (using cron-job.org)

Render Free instances automatically spin down (go to sleep) after 15 minutes of inactivity. To prevent this and keep WhatsApp running **24 hours a day, 7 days a week**:

1. Go to [https://console.cron-job.org/](https://console.cron-job.org/) (Create a free account or log in).
2. Click **Create Cronjob**.
3. Configure the job:
   - **Title:** `College WhatsApp Keepalive`
   - **URL:** `https://YOUR-APP.onrender.com/cron`  
     *(Replace `YOUR-APP.onrender.com` with your actual Render service URL)*
   - **Schedule:** **Every 5 minutes** (or Every 10 minutes)
   - **Request Method:** `GET`
4. Click **Create**.

> 💡 **Why this works:**  
> Render detects incoming HTTP traffic to `/cron` every 5-10 minutes, so it **never enters sleep mode**, keeping your WhatsApp socket active 24/7 without paying anything! Render gives 750 free instance hours per month, which covers a full 31-day month for 1 web service completely free.

---

## 📱 Linking Your WhatsApp Device

1. Once your Render service is live, open:
   `https://YOUR-APP.onrender.com/qr?key=YOUR_API_KEY`
2. On your phone:
   - Open **WhatsApp**
   - Tap **Settings / Three Dots ⋮** → **Linked Devices**
   - Tap **Link a Device** and scan the QR code on your screen.
3. Once linked, the page will say **"WhatsApp Connected! ✅"**.

---

## 🔗 Connecting to College Website Admin Panel

1. Go to your College Admin Panel: **Communication Center → WhatsApp Broadcast & Sender** (`/admin/communication/whatsapp`).
2. Click **⚙️ Settings** at the top right.
3. Enter:
   - **Render Service URL:** `https://YOUR-APP.onrender.com`
   - **API Key:** `college_whatsapp_secret_key_2026`
   - Toggle **RFID Attendance WhatsApp Alerts: Enabled**
4. Click **Save Settings**.
5. The live badge will switch to **🟢 Connected (+88017...)**!

---

## 📡 Endpoints Summary

| Endpoint | Access | Purpose |
| :--- | :--- | :--- |
| `GET /cron` | **Public** | **Use in cron-job.org** to keep Render awake 24/7. |
| `GET /ping` | **Public** | Basic uptime check (returns `ok`). |
| `GET /status` | **API Key** | Returns JSON status `{ connected, phone, status }`. |
| `GET /qr` | **API Key** | Web page with QR code for device linking. |
| `POST /send-instant` | **API Key** | Immediate delivery for RFID attendance alerts. |
| `POST /send` | **API Key** | Bulk dispatch for broadcasts to multiple numbers. |
