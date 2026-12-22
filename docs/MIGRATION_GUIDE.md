# HRMDC Migration Guide: New Databases, Email, Hosting & Data Transfer

Use this guide when moving the college website (`HRMDC`) to a **new Supabase account (2 databases)**, a **new Email account (Brevo)**, and a **new Hosting account (Vercel or any Node.js host)**—including transferring all existing data safely.

---

## Quick Overview of Services Used by This Project

| Component | Service | Files / Keys |
| :--- | :--- | :--- |
| **Main DB** (public site, notices, news, gallery, holidays, `site_settings`) | Supabase Project 1 | `MAIN_SUPABASE_URL`, `MAIN_SUPABASE_ANON_KEY`, `MAIN_SUPABASE_SERVICE_ROLE_KEY` |
| **Private DB** (auth, students, staff, batches, routines, attendance, results) | Supabase Project 2 | `PRIVATE_SUPABASE_URL`, `PRIVATE_SUPABASE_ANON_KEY`, `PRIVATE_SUPABASE_SERVICE_ROLE_KEY` |
| **Transactional & Attendance Emails** | Brevo (`api.brevo.com/v3`) | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `BREVO_SENDER_NAME` (+ Admin panel `email_broadcast_settings`) |
| **Media / Photos Storage** | Cloudflare R2 (S3-compatible) | `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` |
| **Hosting** | Vercel (Next.js 15 App Router) | `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, `GEMINI_API_KEY` (optional AI email writer) |
| **Hardware RFID Gate** | ESP32-S3 (`192.168.4.1`) | `https://<NEW-DOMAIN>/api/attendance/scan` |

> **Keep the old Supabase projects & hosting active** until you finish transferring data and testing the new deployment.

---

## Step 1: Create the 2 New Supabase Databases & Run Schemas

In your **new Supabase account**, create **two separate projects**:
1. `hrmdc-main` (**MAIN DB**)
2. `hrmdc-private` (**PRIVATE DB**)

Save each project's **Project URL**, **`anon` public key**, and **`service_role` secret key** (**Project Settings -> API**).

### 1A. Run MAIN DB SQL Migrations
Open **Supabase Dashboard -> `hrmdc-main` -> SQL Editor** and run these files from the repository **in exact order**:
1. `supabase/main/migrations/001_core.sql`
2. `supabase/main/migrations/002_website_defaults.sql`
3. `supabase/main/migrations/003_content_management.sql`
4. `supabase/main/migrations/004_notices_enhancement.sql`

### 1B. Run PRIVATE DB SQL Migrations
Open **Supabase Dashboard -> `hrmdc-private` -> SQL Editor** and run these files **in exact order**:
1. `supabase/private/migrations/001_core.sql`
2. `supabase/private/migrations/002_batches_students.sql`
3. `supabase/private/migrations/003_teachers_and_staff.sql`
4. `supabase/private/migrations/004_student_enhancements.sql`
5. `supabase/private/migrations/005_consolidated_rfid_attendance.sql` *(skip `005_rfid_attendance.sql` — `005_consolidated_rfid_attendance.sql` replaces it)*
6. `supabase/private/migrations/006_rfid_writer_and_testing.sql`
7. `supabase/private/migrations/007_student_portal_and_classes.sql`
8. `sql/add_is_practical_column.sql` *(ensures `is_practical` and `is_physical_training` exist on `class_routines`)*

---

## Step 2: Transfer Old Data from Old Databases -> New Databases

Choose **Method A (Recommended — transfers all tables + login accounts in one pass)** or **Method B (Dashboard CSV Export/Import — no CLI needed)**.

---

### Method A: Full Transfer with `pg_dump` + `psql` (Recommended)

> Why recommended: Admin logins (`auth.users`) link to `profiles(id)`, `students(profile_id)`, `staff_profiles(user_id)`, and `student_history(changed_by)`. Dumping via PostgreSQL preserves exact UUIDs and passwords cleanly.

1. Install PostgreSQL CLI tools (includes `pg_dump` and `psql`), or run from any terminal that has them.
2. In **both old and new** Supabase dashboards, go to **Project Settings -> Database -> Connection string -> URI** (use the **Session Pooler** or Direct URI and replace `[YOUR-PASSWORD]` with the database password).

#### Transfer MAIN DB (`public` schema data)
In PowerShell:
```powershell
$OLD_MAIN = "postgresql://postgres:<OLD_MAIN_PASS>@<OLD_MAIN_HOST>:5432/postgres"
$NEW_MAIN = "postgresql://postgres:<NEW_MAIN_PASS>@<NEW_MAIN_HOST>:5432/postgres"

# Export data only (schema was already created in Step 1A)
pg_dump "$OLD_MAIN" --data-only --schema=public --no-owner --no-privileges --disable-triggers -f main_data.sql

# Clear any default seeded rows created by 002_website_defaults.sql so imports don't collide on primary keys
psql "$NEW_MAIN" -c "TRUNCATE TABLE public.gallery_items, public.gallery_albums, public.navigation_items, public.notices, public.news_events, public.documents, public.holidays, public.career_circulars, public.pages, public.site_settings RESTART IDENTITY CASCADE;"

# Import old MAIN data
psql "$NEW_MAIN" -v ON_ERROR_STOP=1 -f main_data.sql
```

#### Transfer PRIVATE DB (`auth.users` + `public` schema data)
```powershell
$OLD_PRIV = "postgresql://postgres:<OLD_PRIV_PASS>@<OLD_PRIV_HOST>:5432/postgres"
$NEW_PRIV = "postgresql://postgres:<NEW_PRIV_PASS>@<NEW_PRIV_HOST>:5432/postgres"

# 1. Export auth.users + auth.identities (keeps admin Supabase Auth logins working!)
pg_dump "$OLD_PRIV" --data-only --table=auth.users --table=auth.identities --no-owner --no-privileges --disable-triggers -f priv_auth.sql

# 2. Export all public tables (students, batches, staff_profiles, attendance, routines, results, etc.)
pg_dump "$OLD_PRIV" --data-only --schema=public --no-owner --no-privileges --disable-triggers -f priv_public.sql

# 3. Clear default seed rows in NEW_PRIV before import
psql "$NEW_PRIV" -c "TRUNCATE TABLE public.rfid_write_logs, public.student_attendance, public.attendance_settings, public.attendance_devices, public.exam_results, public.exam_routines, public.class_routines, public.staff_attendance, public.staff_profiles, public.student_history, public.students, public.batches, public.academic_sessions, public.profiles RESTART IDENTITY CASCADE;"

# 4. Import auth first, then public data
psql "$NEW_PRIV" -v ON_ERROR_STOP=1 -f priv_auth.sql
psql "$NEW_PRIV" -v ON_ERROR_STOP=1 -f priv_public.sql
```

> **Note:** Student portal logins (`student_code` + password hash in `students`) and Teacher Employee ID logins (`employee_id` + `portal_password` in `staff_profiles`) live inside `public`, so they transfer automatically with `priv_public.sql`.

---

### Method B: Manual CSV Export / Import (Supabase Table Editor, No CLI)

If you prefer exporting CSVs from the **old Supabase Table Editor** and importing into the **new Supabase Table Editor**, you **MUST import parent tables before child tables** so foreign keys succeed.

Before importing, clear any auto-seeded duplicate rows in the new DB (`attendance_devices`, `attendance_settings`, `batches`, `site_settings`).

#### 1. MAIN DB Table Import Order
1. `site_settings`
2. `pages`
3. `notices`
4. `news_events`
5. `documents`
6. `holidays`
7. `career_circulars`
8. `navigation_items` *(import rows where `parent_id` is empty first, then rows that reference a `parent_id`)*
9. `gallery_albums`
10. `gallery_items` *(references `gallery_albums.id`)*

#### 2. PRIVATE DB Auth & Table Import Order
In CSV mode, Supabase Dashboard does not let you CSV-import into `auth.users` directly:
1. Create your new Admin login first by running locally (pointing `.env.local` to the **new** Private DB):
   ```bash
   npm run create-admin -- admin@yourcollege.edu "YourStrongPassword123" "Admin Name"
   ```
2. In your exported CSVs for `students`, `staff_profiles`, and `student_history`, **clear (leave blank/empty)** the columns `profile_id` (`students`), `user_id` (`staff_profiles`), and `changed_by` (`student_history`) before importing unless those exact UUIDs exist in your new `profiles` / `auth.users` table. *(Do NOT clear `students.id`, `batches.id`, `student_code`, `rfid_card_id`, `rfid_card_data`, or `portal_password`!)*
3. Import CSVs in this exact order:
   1. `academic_sessions`
   2. `batches`
   3. `students` *(references `batches.id`)*
   4. `student_history` *(references `students.id`, `batches.id`)*
   5. `staff_profiles`
   6. `staff_attendance` *(references `staff_profiles.id`)*
   7. `attendance_devices`
   8. `attendance_settings`
   9. `student_attendance` *(references `students.id`)*
   10. `rfid_write_logs`
   11. `class_routines` *(references `batches.id`)*
   12. `exam_routines` *(references `batches.id`)*
   13. `exam_results` *(references `students.id`)*

> **Don't forget storage / image URLs:** If your uploaded photos/PDFs are on **Cloudflare R2** and you are keeping the same R2 bucket (`R2_*` env vars), every existing `photo_url` / gallery URL continues working automatically! If you also move to a **new R2 bucket** or domain, update `R2_PUBLIC_URL` in env and replace old URL prefixes inside `public.gallery_items`, `public.notices`, `public.documents`, `public.site_settings` (`main`), and `public.students` / `public.staff_profiles` (`private`).

---

## Step 3: Change the Email System (New Brevo Account / Sender Email)

This app uses **Brevo REST API** (`src/lib/email/brevo.ts`) for:
- Instant student RFID arrival/departure emails (`src/features/communication/attendance-email-service.ts`)
- Daily absent/late summary emails (`/api/attendance/daily-notify`)
- Notice/news email broadcasts (`src/features/communication/email-actions.ts`)

1. Sign up / log in to your **new Brevo account** at [app.brevo.com](https://app.brevo.com).
2. **Verify your Sender Email or Domain**:
   - Go to **Senders, Domains & Dedicated IPs -> Senders -> Add a sender**.
   - Enter your new sender name (e.g., `HRMDC`) and email (e.g., `yournewmail@gmail.com` or custom domain email) and click the verification link sent to that inbox.
3. **Create a new API Key**:
   - Go to **SMTP & API -> API Keys -> Generate a new API key**.
   - Copy the `xkeysib-...` key (`BREVO_API_KEY`).
4. **Update Database Email Settings in Admin Panel** *(Important!)*:
   - Because `getEmailSettingsAction()` reads `email_broadcast_settings` from Main DB `site_settings` (which overrides the env fallback if saved in DB), log in to `/admin` -> **Communication -> Email** after deploying and update **Sender Name** and **Sender Email** to match your newly verified Brevo sender, then click **Save** (or click **Test Connection** to verify Brevo HTTP 200).

---

## Step 4: Change Hosting (New Vercel Account or Self-Host)

### 4A. Push Latest Code to GitHub
Push your repo to the GitHub repository linked to your **new Vercel account** (or transfer/fork the repository).

### 4B. Create New Vercel Project & Set Environment Variables
In your **new Vercel Dashboard -> Add New Project -> Import Repository**, add all Environment Variables under **Settings -> Environment Variables** (for Production & Preview):

```env
# 1. Hosting / Site URL (No trailing slash)
NEXT_PUBLIC_SITE_URL=https://your-new-domain.vercel.app

# 2. MAIN Supabase (Public Website Content)
MAIN_SUPABASE_URL=https://YOUR_NEW_MAIN_ID.supabase.co
MAIN_SUPABASE_ANON_KEY=...
MAIN_SUPABASE_SERVICE_ROLE_KEY=...

# 3. PRIVATE Supabase (SIS, Auth, Attendance)
PRIVATE_SUPABASE_URL=https://YOUR_NEW_PRIVATE_ID.supabase.co
PRIVATE_SUPABASE_ANON_KEY=...
PRIVATE_SUPABASE_SERVICE_ROLE_KEY=...

# 4. Email (Brevo)
BREVO_API_KEY=xkeysib-...
BREVO_SENDER_EMAIL=your-verified-sender@gmail.com
BREVO_SENDER_NAME=HRMDC

# 5. Cron Security Key (used by /api/attendance/daily-notify)
CRON_SECRET=pick_a_strong_random_secret_string

# 6. Cloudflare R2 Media Storage
R2_ACCOUNT_ID=...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_BUCKET_NAME=...
R2_PUBLIC_URL=https://your-r2-public-url

# 7. Optional AI Email Drafts (if used)
GEMINI_API_KEY=

# 8. Optional WhatsApp Service (if re-enabled later)
WHATSAPP_RENDER_URL=
WHATSAPP_API_KEY=college_whatsapp_secret_key_2026
```

> Make sure `DEV_BYPASS_AUTH` is **NOT** set to `true` in production!

### 4C. Update Hardcoded / Fallback URLs in Code (Optional)
If your new hosting domain is **not** `https://hrmdc.vercel.app`:
1. In `firmware/esp32/esp32.ino` line 26, `DEFAULT_SCAN_URL` defaults to `"https://hrmdc.vercel.app/api/attendance/scan"`.
   - You can change it either **without reflashing** by connecting to `RFID-Gate-Test` -> opening `http://192.168.4.1` -> **Advanced: Website Scan URL** -> entering `https://your-new-domain/api/attendance/scan` -> **Connect & Remember Wi-Fi**, **or** update line 26 in `firmware/esp32/esp32.ino` before flashing.
2. In `src/features/communication/whatsapp-types.ts` line 223, update the default footer URL if you later re-enable WhatsApp.
3. If you change Cloudflare R2 public hostname, add it to `images.remotePatterns` in `next.config.mjs`.

Click **Deploy** in Vercel!

---

## Step 5: Update Your Cron Job & External Services

1. **Daily Attendance Notification Cron (`cron-job.org` or Vercel Cron):**
   - Update your scheduled HTTP GET/POST URL to:
     ```
     https://your-new-domain.vercel.app/api/attendance/daily-notify?key=YOUR_CRON_SECRET
     ```
   - *(Tip: test with `&dry_run=true` first so no duplicate emails are dispatched during testing.)*
2. **Cloudflare R2 CORS (if changing domain):**
   - In Cloudflare Dashboard -> R2 -> your bucket -> **Settings -> CORS Policy**, include your new domain (`https://your-new-domain.vercel.app`) in `AllowedOrigins` so browser direct uploads (`/api/upload`) succeed.

---

## Step 6: Post-Migration Verification Checklist

1. **Health Endpoint:** Open `https://your-new-domain/api/health` -> confirm it returns:
   ```json
   { "env": "ok", "main_db": "ok", "private_db": "ok" }
   ```
2. **Public Website:** Visit `/`, `/notices`, `/gallery`, `/about/teachers` and confirm transferred notices, images, and pages load cleanly.
3. **Logins:**
   - Test Admin login at `/login` (using migrated `auth.users` or the account created with `npm run create-admin`).
   - Test Student portal login (`/student/login`) and Teacher portal login (`/teacher`).
4. **Brevo Email Test:**
   - In `/admin` -> **Communication -> Email**, verify connection + send a test email to your own address.
   - Trigger `/api/attendance/daily-notify?key=YOUR_CRON_SECRET&dry_run=true` to confirm daily summary lookup succeeds without error.
5. **RFID Gate Hardware:**
   - Update the scan URL on `http://192.168.4.1` (or `firmware/esp32/esp32.ino`), tap a test RFID card (enable **Test Mode** in Admin Attendance Settings if needed), and verify the attendance record appears in the new Private DB and the email arrives from the new Brevo sender.
