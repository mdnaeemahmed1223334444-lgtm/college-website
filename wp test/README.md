# College WhatsApp Notification Microservice (Render Deployment Guide)

This microservice runs a high-performance WhatsApp Web socket client using **@whiskeysockets/baileys**. It connects your official college WhatsApp number with your **Hedayet Rashida Memorial Degree College (HRMDC)** portal for automated RFID attendance alerts and campus broadcasts.

---

## 🚀 How to Deploy on Render.com (5 Minutes)

### Option A: Deploy via GitHub (Recommended)
1. Push this folder to a GitHub repository (e.g. as a standalone repo or subfolder).
2. Go to [https://dashboard.render.com](https://dashboard.render.com) and click **New +** → **Web Service**.
3. Connect your repository and configure:
   - **Name:** `college-whatsapp-api`
   - **Environment:** `Node`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
   - **Plan:** *Starter* (recommended because it supports a Persistent Disk, keeping your WhatsApp logged in permanently).
4. **Add Environment Variables:**
   - `API_KEY` = `your-secret-password-2026` *(choose any strong secret)*
   - `AUTH_DIR` = `/data/auth`
5. **Add Persistent Disk (Crucial for Staying Logged In):**
   - Under **Disks**, click **Add Disk**.
   - **Name:** `whatsapp-auth-data`
   - **Mount Path:** `/data`
   - **Size:** `1 GB`
6. Click **Create Web Service**.

> 💡 **Using Render Free Tier?**  
> If you test on Render's Free tier (which does not have persistent disks), set `AUTH_DIR` to `./auth`. Note that on free instances, if the server goes to sleep, you may occasionally need to re-link your phone via the QR code.

---

## 📱 Linking Your Phone via QR Code

1. Once Render deploys your service, copy your Render URL:  
   `https://YOUR-APP.onrender.com`
2. Open in your browser:  
   `https://YOUR-APP.onrender.com/qr?key=YOUR_API_KEY`
3. On your phone:
   - Open **WhatsApp**
   - Tap **Settings / Three Dots ⋮** → **Linked Devices**
   - Tap **Link a Device** and scan the QR code on your screen.
4. Once scanned, the page will display **"WhatsApp Connected! ✅"**.

---

## 🔗 Connecting to College Website Admin Panel

1. Go to your College Admin Panel: **Communication Center → WhatsApp Broadcast & Sender** (`/admin/communication/whatsapp`).
2. Click **⚙️ WhatsApp Settings** at the top right.
3. Enter:
   - **Render Service URL:** `https://YOUR-APP.onrender.com`
   - **API Key:** `your-secret-password-2026`
   - Toggle **RFID Attendance WhatsApp Alerts: Enabled**
4. Click **Save Settings**.
5. The live badge will switch to **🟢 Connected (+88017...)**!

---

## 📡 API Endpoints Reference

### 1. `GET /status` (Check connection status)
- **Header:** `x-api-key: YOUR_API_KEY`
- **Response:**
  ```json
  {
    "connected": true,
    "status": "connected",
    "phone": "8801712345678",
    "name": "College Office"
  }
  ```

### 2. `POST /send-instant` (Instant RFID Attendance Alerts)
- **Header:** `x-api-key: YOUR_API_KEY`
- **Body:**
  ```json
  {
    "number": "01712345678",
    "message": "📢 Attendance Alert: Student Tanvir Ahmed has entered college at 08:52 AM. Status: PRESENT."
  }
  ```

### 3. `POST /send` (Batch Broadcast)
- **Header:** `x-api-key: YOUR_API_KEY`
- **Body:**
  ```json
  {
    "numbers": ["01711111111", "01822222222"],
    "message": "📢 Official College Notice: Regular classes will resume on Monday."
  }
  ```
