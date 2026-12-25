/*
 * HRMDC Smart RFID Gate - Board 2 (camera + radar + internet hub)
 * Board:    ESP32S3 Dev Module (N16R8), OV2640, HLK-LD2410C
 * Settings: USB CDC On Boot: Disabled, Flash 16MB,
 *           Partition 16M Flash (3MB APP/9.9MB FATFS), PSRAM: OPI PSRAM
 * Libs:     ArduinoJson 7 (the rest ship with the ESP32 core)
 *
 * Dashboard: join "RFID-Gate-Test", open http://192.168.4.1
 * Serial (115200): "url https://host/api/attendance/scan" changes the API URL.
 */

#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include "esp_camera.h"

// ---------------- Configuration ----------------
const char *AP_SSID = "RFID-Gate-Test";
const char *AP_PASS = "12345678";          // dashboard Wi-Fi password
const int LINK_RX = 14;                    // from ESP32 GPIO 17
const int LINK_TX = 47;                    // to ESP32 GPIO 16
const uint32_t LINK_BAUD = 115200;
const char *DEFAULT_URL = "https://hrmdc.vercel.app/api/attendance/scan";
const char *DEVICE_ID = "GATE-01";
const char *DEVICE_TOKEN = "dmc_gate01_secret_key_2026";
const int TZ_OFFSET_MIN = 360;             // Bangladesh, used only for UTC timestamps

const int RADAR_RX = 1;                    // from radar TX
const int RADAR_TX = 42;                   // to radar RX
const int BUZZER_PIN = 21;                 // to BC547 base through 1k (HIGH = beep)

#define CAM_PIN_PWDN  -1
#define CAM_PIN_RESET -1
#define CAM_PIN_XCLK  15
#define CAM_PIN_SIOD   4
#define CAM_PIN_SIOC   5
#define CAM_PIN_Y9    16
#define CAM_PIN_Y8    17
#define CAM_PIN_Y7    18
#define CAM_PIN_Y6    12
#define CAM_PIN_Y5    10
#define CAM_PIN_Y4     8
#define CAM_PIN_Y3     9
#define CAM_PIN_Y2    11
#define CAM_PIN_VSYNC  6
#define CAM_PIN_HREF   7
#define CAM_PIN_PCLK  13

WebServer server(80);
HardwareSerial gate(2);                    // wired link to Board 1
Preferences prefs;
HardwareSerial radar(1);

// ---------------- Shared state ----------------
struct ScanJob {
  uint32_t ticket;
  char uid[24];
  char data[20];
};

QueueHandle_t scanQueue;
SemaphoreHandle_t camMutex;
SemaphoreHandle_t dataMutex;               // result strings, API URL, upload note

char apiUrl[160];
char staSsid[34] = "";
char staPass[66] = "";

// Latest submit result (written by the worker)
uint32_t resSeq = 0;
int resOk = 0;
char resStatus[20] = "-";
char resStudent[44] = "-";
char resTime[20] = "-";
char uploadNote[64] = "No alert yet";
volatile bool backendTestMode = false;
volatile bool resultChanged = false;

// Camera
bool camReady = false, camOk = false, hasPsram = false, camFlip = false;
int camFails = 0;
framesize_t liveSize = FRAMESIZE_VGA;
uint8_t *shotBuf = NULL;
size_t shotCap = 0;
volatile size_t shotLen = 0;
uint32_t shotId = 0;

// Photo upload (one at a time; shotBuf is locked while pending)
volatile bool photoPending = false;
char photoEvent[16], photoReason[64], photoUid[24], photoData[20];

// Alert waiting to be captured by loop()
bool alertWanted = false, alertManual = false;
char alertUid[24] = "-", alertData[20] = "";
uint32_t hubAlerts = 0;

// Card writing: 0 idle, 1 waiting for a card, 2 written, 3 failed, 4 no card in time
int writeState = 0;
uint32_t writeSeq = 0, writeStart = 0;
char writeText[20] = "";
char writeUid[24] = "";

// Radar
uint32_t lastRadarMs = 0;
int radarState = 0, movDist = 0, movEnergy = 0, statDist = 0, statEnergy = 0, detDist = 0;

// Board 1 telemetry
uint32_t lastReaderMs = 0;
unsigned readerVer = 0;
char readerUid[24] = "-";
char readerData[20] = "";
uint32_t readerScans = 0, readerAlerts = 0, readerUptime = 0;

// Face settings
int faceMode = 0, faceGroup = 0, animId = 0;
uint32_t animSeq = 0;

// Event de-duplication
const int SEEN = 8;
uint32_t seenBoot[SEEN], seenSeq[SEEN], seenTicket[SEEN];
int seenPos = 0;
uint32_t ticketCounter = 0;

// Wi-Fi station
bool staConnecting = false, wifiScanning = false;
uint32_t staNextTry = 0, staStarted = 0, scanStarted = 0;

// ---------------- Buzzer ----------------
// Runs in its own task so camera and web work never stretch a beep.
volatile int beepsLeft = 0, beepOnMs = 0, beepOffMs = 0;
volatile bool alarmSounding = false;

void startBeep(int count, int onMs, int offMs, bool alarm) {
  if (alarmSounding && !alarm) return;      // do not cut a security alarm short
  alarmSounding = alarm;
  beepOnMs = onMs;
  beepOffMs = offMs;
  beepsLeft = count;
}

void buzzerTask(void *arg) {
  for (;;) {
    if (beepsLeft > 0) {
      digitalWrite(BUZZER_PIN, HIGH);
      vTaskDelay(pdMS_TO_TICKS(beepOnMs));
      digitalWrite(BUZZER_PIN, LOW);
      vTaskDelay(pdMS_TO_TICKS(beepOffMs));
      beepsLeft = beepsLeft - 1;
    } else {
      alarmSounding = false;
      vTaskDelay(pdMS_TO_TICKS(10));
    }
  }
}

// ---------------- Small helpers ----------------
void getField(const char *line, int index, char *out, int outSize) {
  int field = 0, n = 0;
  for (const char *p = line; *p; p++) {
    if (*p == '|') {
      if (field == index) break;
      field++;
      continue;
    }
    if (field == index && n < outSize - 1) out[n++] = *p;
  }
  out[n] = 0;
}

// Keep printable ASCII only and drop the protocol separator.
void cleanText(const char *in, char *out, int outSize) {
  int n = 0;
  for (const char *p = in; *p && n < outSize - 1; p++) {
    if (*p >= 32 && *p < 127 && *p != '|') out[n++] = *p;
  }
  out[n] = 0;
}

void setNote(const char *text) {
  xSemaphoreTake(dataMutex, portMAX_DELAY);
  strlcpy(uploadNote, text, sizeof(uploadNote));
  xSemaphoreGive(dataMutex);
}

bool radarAlive() {
  return lastRadarMs != 0 && millis() - lastRadarMs < 1500;
}

bool readerAlive() {
  return lastReaderMs != 0 && millis() - lastReaderMs < 2500;
}

void publishResult(uint32_t ticket, int ok, const char *status, const char *student, const char *when) {
  xSemaphoreTake(dataMutex, portMAX_DELAY);
  resOk = ok;
  cleanText(status, resStatus, sizeof(resStatus));
  cleanText(student, resStudent, sizeof(resStudent));
  cleanText(when, resTime, sizeof(resTime));
  if (!resStudent[0]) strlcpy(resStudent, "Student", sizeof(resStudent));
  resSeq = ticket;
  xSemaphoreGive(dataMutex);
  resultChanged = true;
}

// ---------------- Scan intake ----------------
// Returns the ticket Board 1 should wait for. Repeated packets get the same one.
uint32_t acceptScan(uint32_t boot, uint32_t seq, const char *uid, const char *data, bool abuse) {
  if (seq != 0) {
    for (int i = 0; i < SEEN; i++) {
      if (seenBoot[i] == boot && seenSeq[i] == seq) return seenTicket[i];
    }
  }
  ScanJob job;
  job.ticket = ++ticketCounter;
  cleanText(uid, job.uid, sizeof(job.uid));
  cleanText(data, job.data, sizeof(job.data));
  seenBoot[seenPos] = boot;
  seenSeq[seenPos] = seq;
  seenTicket[seenPos] = job.ticket;
  seenPos = (seenPos + 1) % SEEN;

  if (abuse && !backendTestMode) {
    alertWanted = true;
    alertManual = false;
    strlcpy(alertUid, job.uid, sizeof(alertUid));
    strlcpy(alertData, job.data, sizeof(alertData));
  }
  if (xQueueSend(scanQueue, &job, 0) != pdTRUE) {
    publishResult(job.ticket, 0, "QUEUE FULL", "", "");
  }
  return job.ticket;
}

// ---------------- UART link ----------------
void buildTelemetry(char *out, int size) {
  xSemaphoreTake(dataMutex, portMAX_DELAY);
  snprintf(out, size, "%c%d%d|%d|%d|%d|%d|%d|%d|%lu|%d|%s|%s|%s|%d|%d|%lu|%d|%d",
           WiFi.status() == WL_CONNECTED ? 'A' : 'N', camOk ? 1 : 0, radarAlive() ? 1 : 0,
           radarState, movDist, movEnergy, statDist, statEnergy, detDist,
           (unsigned long)resSeq, resOk, resStatus, resStudent, resTime,
           backendTestMode ? 1 : 0, faceMode, (unsigned long)animSeq, animId, faceGroup);
  xSemaphoreGive(dataMutex);
}

// Each message on the wire is  $payload*XX  where XX is an XOR checksum.
uint8_t checksum(const char *s) {
  uint8_t c = 0;
  while (*s) c ^= (uint8_t)*s++;
  return c;
}

void sendLink(const char *msg) {
  char frame[300];
  snprintf(frame, sizeof(frame), "$%s*%02X\n", msg, checksum(msg));
  gate.print(frame);
}

void pushTelemetry() {
  char msg[256];
  buildTelemetry(msg, sizeof(msg));
  sendLink(msg);
}

void handlePacket(const char *line) {
  char type[8], f1[16], f2[24], f3[24], f4[24], f5[16], f6[16];
  getField(line, 0, type, sizeof(type));
  getField(line, 1, f1, sizeof(f1));
  getField(line, 2, f2, sizeof(f2));
  getField(line, 3, f3, sizeof(f3));
  getField(line, 4, f4, sizeof(f4));
  getField(line, 5, f5, sizeof(f5));
  getField(line, 6, f6, sizeof(f6));

  if (strcmp(type, "HB") == 0) {                 // HB|boot|ver|uid|scans|alerts|uptime
    readerVer = atoi(f2);
    cleanText(f3, readerUid, sizeof(readerUid));
    readerScans = strtoul(f4, NULL, 10);
    readerAlerts = strtoul(f5, NULL, 10);
    readerUptime = strtoul(f6, NULL, 10);
    char msg[256];
    buildTelemetry(msg, sizeof(msg));
    sendLink(msg);
    if (writeState == 1) {
      snprintf(msg, sizeof(msg), "WRITE|%lu|%s", (unsigned long)writeSeq, writeText);
      sendLink(msg);
    }
  } else if (strcmp(type, "WDONE") == 0) {       // WDONE|seq|ok|uid
    if (writeState == 1 && strtoul(f1, NULL, 10) == writeSeq) {
      writeState = atoi(f2) == 1 ? 2 : 3;
      cleanText(f3, writeUid, sizeof(writeUid));
      if (writeState == 2) startBeep(1, 120, 80, false);
      else startBeep(3, 120, 100, false);
    }
  } else if (strcmp(type, "SCAN") == 0 || strcmp(type, "ALERT") == 0) {
    // TYPE|boot|seq|uid|data|abuse
    uint32_t boot = strtoul(f1, NULL, 10);
    uint32_t seq = strtoul(f2, NULL, 10);
    cleanText(f4, readerData, sizeof(readerData));
    uint32_t ticket = acceptScan(boot, seq, f3, f4, atoi(f5) == 1);
    char msg[64];
    snprintf(msg, sizeof(msg), "ACK|%lu|%lu|%lu", (unsigned long)boot, (unsigned long)seq,
             (unsigned long)ticket);
    sendLink(msg);
  }
}

void pollLink() {
  static char line[300];
  static int n = 0;
  int budget = 600;
  while (gate.available() && budget-- > 0) {
    char c = gate.read();
    if (c != '\n') {
      if (n < (int)sizeof(line) - 1) line[n++] = c;
      else n = 0;                      // oversized: throw it away
      continue;
    }
    line[n] = 0;
    n = 0;
    char *start = strchr(line, '$');
    char *star = strrchr(line, '*');
    if (!start || !star || star < start) continue;
    *star = 0;
    if (strtoul(star + 1, NULL, 16) != checksum(start + 1)) continue;   // damaged
    lastReaderMs = millis();
    handlePacket(start + 1);
  }
}

// ---------------- Radar ----------------
void pollRadar() {
  static uint8_t f[64];
  static int n = 0;
  static const uint8_t head[4] = { 0xF4, 0xF3, 0xF2, 0xF1 };
  int budget = 256;
  while (radar.available() && budget-- > 0) {
    uint8_t b = radar.read();
    if (n < 4) {
      if (b == head[n]) f[n++] = b;
      else {
        n = 0;
        if (b == head[0]) f[n++] = b;
      }
      continue;
    }
    f[n++] = b;
    if (n < 6) continue;
    int len = f[4] | (f[5] << 8);
    int total = len + 10;
    if (len < 11 || total > (int)sizeof(f)) { n = 0; continue; }
    if (n < total) continue;
    if (total >= 21 && f[total - 4] == 0xF8 && f[total - 3] == 0xF7 && f[total - 2] == 0xF6 &&
        f[total - 1] == 0xF5 && (f[6] == 0x02 || f[6] == 0x01) && f[7] == 0xAA) {
      radarState = f[8];
      movDist = f[9] | (f[10] << 8);
      movEnergy = f[11];
      statDist = f[12] | (f[13] << 8);
      statEnergy = f[14];
      detDist = f[15] | (f[16] << 8);
      lastRadarMs = millis();
    }
    n = 0;
  }
}

// ---------------- Camera ----------------
bool tryCamera(int xclkHz) {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0;
  c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0 = CAM_PIN_Y2;
  c.pin_d1 = CAM_PIN_Y3;
  c.pin_d2 = CAM_PIN_Y4;
  c.pin_d3 = CAM_PIN_Y5;
  c.pin_d4 = CAM_PIN_Y6;
  c.pin_d5 = CAM_PIN_Y7;
  c.pin_d6 = CAM_PIN_Y8;
  c.pin_d7 = CAM_PIN_Y9;
  c.pin_xclk = CAM_PIN_XCLK;
  c.pin_pclk = CAM_PIN_PCLK;
  c.pin_vsync = CAM_PIN_VSYNC;
  c.pin_href = CAM_PIN_HREF;
  c.pin_sccb_sda = CAM_PIN_SIOD;
  c.pin_sccb_scl = CAM_PIN_SIOC;
  c.pin_pwdn = CAM_PIN_PWDN;
  c.pin_reset = CAM_PIN_RESET;
  c.xclk_freq_hz = xclkHz;
  c.pixel_format = PIXFORMAT_JPEG;
  c.frame_size = hasPsram ? FRAMESIZE_SVGA : FRAMESIZE_QVGA;
  c.jpeg_quality = hasPsram ? 11 : 14;
  c.fb_count = hasPsram ? 2 : 1;
  c.fb_location = hasPsram ? CAMERA_FB_IN_PSRAM : CAMERA_FB_IN_DRAM;
  c.grab_mode = hasPsram ? CAMERA_GRAB_LATEST : CAMERA_GRAB_WHEN_EMPTY;
  if (esp_camera_init(&c) == ESP_OK) return true;
  esp_camera_deinit();
  delay(100);
  return false;
}

void setupCamera() {
  hasPsram = psramFound();
  camReady = tryCamera(20000000);
  if (!camReady) camReady = tryCamera(10000000);
  camOk = camReady;
  if (!camReady) {
    Serial.println("Camera init failed");
    return;
  }
  sensor_t *s = esp_camera_sensor_get();
  liveSize = hasPsram ? FRAMESIZE_VGA : FRAMESIZE_QVGA;
  s->set_framesize(s, liveSize);
  s->set_whitebal(s, 1);
  s->set_awb_gain(s, 1);
  s->set_wb_mode(s, 0);
  s->set_exposure_ctrl(s, 1);
  s->set_aec2(s, 1);
  s->set_gain_ctrl(s, 1);
  s->set_gainceiling(s, GAINCEILING_4X);
  s->set_bpc(s, 1);
  s->set_wpc(s, 1);
  s->set_raw_gma(s, 1);
  s->set_lenc(s, 1);
  s->set_sharpness(s, 1);

  if (hasPsram) {
    shotCap = 250000;
    shotBuf = (uint8_t *)ps_malloc(shotCap);
  } else if (ESP.getFreeHeap() > 130000) {
    shotCap = 40000;
    shotBuf = (uint8_t *)malloc(shotCap);
  }
  if (!shotBuf) shotCap = 0;
}

void noteFrame(bool good) {
  if (good) {
    camFails = 0;
    camOk = true;
  } else if (++camFails >= 3) {
    camOk = false;
  }
}

bool captureShot() {
  if (!camReady || !shotBuf || photoPending) return false;
  if (xSemaphoreTake(camMutex, pdMS_TO_TICKS(1000)) != pdTRUE) return false;
  sensor_t *s = esp_camera_sensor_get();
  bool resize = hasPsram && liveSize != FRAMESIZE_SVGA;
  if (resize) s->set_framesize(s, FRAMESIZE_SVGA);
  for (int i = 0; i < 2; i++) {             // drop stale frames
    camera_fb_t *old = esp_camera_fb_get();
    if (old) esp_camera_fb_return(old);
  }
  bool ok = false;
  camera_fb_t *fb = esp_camera_fb_get();
  noteFrame(fb != NULL);
  if (fb) {
    if (fb->len <= shotCap) {
      memcpy(shotBuf, fb->buf, fb->len);
      shotLen = fb->len;
      shotId++;
      ok = true;
    }
    esp_camera_fb_return(fb);
  }
  if (resize) s->set_framesize(s, liveSize);
  xSemaphoreGive(camMutex);
  return ok;
}

void serviceAlert() {
  if (!alertWanted) return;
  alertWanted = false;
  hubAlerts++;
  startBeep(8, 300, 150, true);             // security alarm, about 3.6 s
  if (photoPending) {
    Serial.println("Alert skipped: previous photo still uploading");
    return;
  }
  if (!captureShot()) {
    setNote("Alert raised, but no photo could be taken");
    return;
  }
  strlcpy(photoEvent, alertManual ? "MANUAL_ALERT" : "MULTI_SCAN", sizeof(photoEvent));
  strlcpy(photoReason, alertManual ? "Manual alert from gate dashboard"
                                   : "Same card tapped 3 or more times in 15 seconds",
          sizeof(photoReason));
  strlcpy(photoUid, alertUid, sizeof(photoUid));
  strlcpy(photoData, alertData, sizeof(photoData));
  setNote("Uploading alert photo");
  photoPending = true;
}

// ---------------- Core 0 worker ----------------
ScanJob workJob;

void formatTime(const char *in, char *out, int size) {
  if (strlen(in) >= 16 && in[10] == 'T') {
    int mins = atoi(in + 11) * 60 + atoi(in + 14);
    if (strchr(in, 'Z') || strstr(in, "+00:00")) mins = (mins + TZ_OFFSET_MIN + 1440) % 1440;
    snprintf(out, size, "%02d:%02d", mins / 60, mins % 60);
  } else {
    strlcpy(out, in, size);
  }
}

void copyUrl(char *out, int size) {
  xSemaphoreTake(dataMutex, portMAX_DELAY);
  strlcpy(out, apiUrl, size);
  xSemaphoreGive(dataMutex);
}

void submitScan() {
  if (WiFi.status() != WL_CONNECTED) {
    publishResult(workJob.ticket, 3, "NO WIFI", "", "");
    return;
  }
  JsonDocument req;
  req["device_id"] = DEVICE_ID;
  req["token"] = DEVICE_TOKEN;
  req["card_uid"] = workJob.uid;
  req["card_data"] = workJob.data;
  String body;
  serializeJson(req, body);

  char url[160];
  copyUrl(url, sizeof(url));
  WiFiClientSecure client;
  client.setInsecure();
  client.setHandshakeTimeout(8);
  HTTPClient http;
  http.setReuse(false);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  http.setConnectTimeout(6000);
  http.setTimeout(8000);
  if (!http.begin(client, url)) {
    publishResult(workJob.ticket, 0, "BAD URL", "", "");
    return;
  }
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("X-Device-Token", DEVICE_TOKEN);
  int code = http.POST(body);
  String reply = code > 0 ? http.getString() : String();
  http.end();
  Serial.printf("Scan POST %d %s\n", code, reply.c_str());
  if (code <= 0) {
    publishResult(workJob.ticket, 0, "NETWORK ERROR", "", "");
    return;
  }

  JsonDocument res;
  bool parsed = deserializeJson(res, reply) == DeserializationError::Ok;
  const char *status = res["status"] | "";
  const char *student = res["student_name"] | "";
  const char *when = res["time"] | "";
  bool success = res["success"] | false;
  bool hasSuccess = res["success"].is<bool>();
  bool duplicate = (res["duplicate_ignored"] | false) || (res["already_scanned"] | false) ||
                   strcasecmp(status, "ALREADY_IN") == 0 || strcasecmp(status, "ALREADY IN") == 0;
  if (res["test_mode"].is<bool>()) backendTestMode = res["test_mode"].as<bool>();

  bool goodStatus = strcasecmp(status, "PRESENT") == 0 || strcasecmp(status, "LATE") == 0 ||
                    strcasecmp(status, "DEPARTED") == 0 || strcasecmp(status, "LEFT_EARLY") == 0;
  bool accepted = parsed && code >= 200 && code < 300 &&
                  (hasSuccess ? success : goodStatus) && (goodStatus || status[0] == 0);
  char shown[20];
  formatTime(when, shown, sizeof(shown));
  char label[20];
  if (status[0]) strlcpy(label, status, sizeof(label));
  else if (accepted) strlcpy(label, "RECORDED", sizeof(label));
  else snprintf(label, sizeof(label), "HTTP %d", code);

  if (duplicate) publishResult(workJob.ticket, 2, "ALREADY IN", student, shown);
  else publishResult(workJob.ticket, accepted ? 1 : 0, label, student, shown);
}

void addPart(String &body, const char *boundary, const char *name, const char *value) {
  body += "--";
  body += boundary;
  body += "\r\nContent-Disposition: form-data; name=\"";
  body += name;
  body += "\"\r\n\r\n";
  body += value;
  body += "\r\n";
}

int postPhoto(const char *url, uint8_t *body, size_t len, const char *boundary) {
  WiFiClientSecure client;
  client.setInsecure();
  client.setHandshakeTimeout(8);
  HTTPClient http;
  http.setReuse(false);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  http.setConnectTimeout(6000);
  http.setTimeout(15000);
  if (!http.begin(client, url)) return -1;
  http.addHeader("Content-Type", String("multipart/form-data; boundary=") + boundary);
  http.addHeader("X-Device-Id", DEVICE_ID);
  http.addHeader("X-Device-Token", DEVICE_TOKEN);
  int code = http.POST(body, len);
  http.end();
  return code;
}

void uploadPhoto() {
  if (WiFi.status() != WL_CONNECTED) {
    setNote("Photo not uploaded: no internet. See saved picture");
    photoPending = false;
    return;
  }
  const char *boundary = "----hrmdcGate7d3a91";
  String head;
  addPart(head, boundary, "folder", "gate-security");
  addPart(head, boundary, "device_id", DEVICE_ID);
  addPart(head, boundary, "token", DEVICE_TOKEN);
  addPart(head, boundary, "event_type", photoEvent);
  addPart(head, boundary, "reason", photoReason);
  addPart(head, boundary, "uid", photoUid);
  addPart(head, boundary, "card_data", photoData);
  head += "--";
  head += boundary;
  head += "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"alert.jpg\"\r\n";
  head += "Content-Type: image/jpeg\r\n\r\n";
  String tail = String("\r\n--") + boundary + "--\r\n";

  size_t total = head.length() + shotLen + tail.length();
  uint8_t *body = (uint8_t *)(hasPsram ? ps_malloc(total) : malloc(total));
  if (!body) {
    setNote("Photo not uploaded: out of memory");
    photoPending = false;
    return;
  }
  memcpy(body, head.c_str(), head.length());
  memcpy(body + head.length(), shotBuf, shotLen);
  memcpy(body + head.length() + shotLen, tail.c_str(), tail.length());

  char url[160];
  copyUrl(url, sizeof(url));
  String origin = url;
  int scheme = origin.indexOf("://");
  int slash = origin.indexOf('/', scheme >= 0 ? scheme + 3 : 0);
  if (slash > 0) origin = origin.substring(0, slash);

  int code = postPhoto((origin + "/api/attendance/security").c_str(), body, total, boundary);
  if (code == 404) code = postPhoto((origin + "/api/upload").c_str(), body, total, boundary);
  free(body);

  char note[64];
  if (code >= 200 && code < 300) snprintf(note, sizeof(note), "Alert photo uploaded (HTTP %d)", code);
  else snprintf(note, sizeof(note), "Photo upload failed (%d)", code);
  setNote(note);
  Serial.println(note);
  photoPending = false;
}

void workerTask(void *arg) {
  for (;;) {
    if (xQueueReceive(scanQueue, &workJob, pdMS_TO_TICKS(50)) == pdTRUE) {
      submitScan();                        // attendance always goes first
    } else if (photoPending) {
      uploadPhoto();
    }
  }
}

// ---------------- Dashboard page ----------------
static const char PAGE[] PROGMEM =
"<!doctype html><html lang='en'><head><meta charset='utf-8'>\n"
"<meta name='viewport' content='width=device-width,initial-scale=1'>\n"
"<title>HRMDC gate</title><style>\n"
":root{color-scheme:light dark;--bg:#e9efed;--card:#fff;--ink:#14282a;--dim:#5c7173;--line:#cbd8d5;--bar:#0e4a47;--ok:#178a55;--bad:#c23b2b;--btn:#e1eae8;--on:#0e6b64}\n"
"@media(prefers-color-scheme:dark){:root{--bg:#0f1a1b;--card:#182728;--ink:#e3eeec;--dim:#93aaa8;--line:#2c4243;--bar:#0b3533;--ok:#3fcf8a;--bad:#ff7563;--btn:#233738;--on:#1d8a81}}\n"
"*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.45 system-ui,sans-serif}\n"
"header{background:var(--bar);color:#fff;padding:14px 16px}h1{margin:0 0 10px;font-size:20px}\n"
".lamps{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;max-width:520px}\n"
".lamp{border-top:6px solid #ff7563;padding-top:4px;font-size:13px}.lamp.ok{border-color:#3fcf8a}\n"
"main{display:grid;gap:12px;padding:12px;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));max-width:1100px;margin:auto}\n"
"section{background:var(--card);border:1px solid var(--line);border-radius:6px;padding:12px;min-width:0}\n"
"[hidden]{display:none!important}h2{font-size:16px;margin:0 0 8px}img{display:block;width:100%;background:#000;min-height:120px;border-radius:4px}\n"
"button,select,input{font:inherit;color:var(--ink);background:var(--btn);border:1px solid var(--line);border-radius:4px;padding:8px 10px}\n"
"input{width:100%;margin:6px 0}button{cursor:pointer}button.on{background:var(--on);color:#fff}\n"
"button.alert{background:var(--bad);color:#fff;border:0}:focus-visible{outline:3px solid #e2a526}\n"
".row{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}\n"
"dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:0}dt{color:var(--dim)}dd{margin:0;text-align:right;overflow-wrap:anywhere}\n"
".net{display:block;width:100%;text-align:left;margin:4px 0}.msg{color:var(--dim);min-height:1.4em}\n"
"</style></head><body>\n"
"<header><h1>HRMDC gate</h1><div class='lamps' id='lamps'></div></header>\n"
"<main>\n"
"<section><h2>Camera</h2><img id='live' alt='Live camera'>\n"
"<div class='row'><button id='play'>Pause video</button><select id='size' aria-label='Resolution'><option value='vga'>VGA (sharp)</option><option value='svga'>SVGA</option><option value='qvga'>QVGA (fast)</option></select><button id='flip'>Flip 180&deg;</button><button id='snap'>Take picture</button></div>\n"
"<div class='msg' id='camMsg'></div><img id='shot' alt='Saved picture' hidden></section>\n"
"<section><h2>Card reader</h2><dl id='rfid'></dl><div class='row'><button class='alert' id='alert'>Send alert</button></div><div class='msg' id='alertMsg'></div></section>\n"
"<section><h2>Write a card</h2><input id='wtext' maxlength='16' placeholder='Text, up to 16 characters' aria-label='Card text'><div class='row'><button id='wgo'>Write card</button><button id='wstop'>Cancel</button></div><div class='msg' id='wmsg'></div></section>\n"
"<section><h2>Robot face</h2><div class='row' id='anims'></div><h2>Mode</h2><div class='row' id='modes'></div><h2>Idle mood group</h2><div class='row' id='groups'></div></section>\n"
"<section><h2>Internet Wi-Fi</h2><dl id='wifi'></dl><div class='row'><button id='scan'>Scan networks</button><button id='forget'>Forget Wi-Fi</button></div>\n"
"<div id='nets'></div><div id='join' hidden><input id='pass' type='password' placeholder='Password'><button id='connect'>Connect</button></div><div class='msg' id='wifiMsg'></div></section>\n"
"<section><h2>Radar</h2><dl id='radar'></dl></section>\n"
"<section><h2>This board</h2><dl id='board'></dl></section>\n"
"</main><script>\n"
"var $ = function(i){return document.getElementById(i)};\n"
"var api = function(u,o){return fetch(u,o).then(function(r){return r.json()})};\n"
"var rows = function(id,list){var d=$(id);d.textContent='';list.forEach(function(p){var t=document.createElement('dt'),v=document.createElement('dd');t.textContent=p[0];v.textContent=p[1];d.appendChild(t);d.appendChild(v)})};\n"
"var buttons = function(id,names,key,base){names.forEach(function(n,i){var b=document.createElement('button');b.textContent=n;b.onclick=function(){api('/face?'+key+'='+(i+base))};$(id).appendChild(b)})};\n"
"var mark = function(id,sel){var k=$(id).children;for(var i=0;i<k.length;i++)k[i].className=i==sel?'on':''};\n"
"buttons('anims',['Laugh','Confused','Wink','Surprised','Angry','Sleepy','Love','Sparkle','Curious','Nervous'],'anim',1);\n"
"buttons('modes',['Auto','Always awake','Always asleep'],'mode',0);\n"
"buttons('groups',['Mixed','Happy','Cute','Curious','Grumpy'],'group',0);\n"
"var playing=true,busy=false,flip=0,lastShot=0,chosen='';\n"
"var frame = function(){if(!playing||busy||document.hidden)return;busy=true;$('live').src='/photo?t='+Date.now()};\n"
"$('live').onload=function(){busy=false;setTimeout(frame,150)};\n"
"$('live').onerror=function(){busy=false;setTimeout(frame,1500)};\n"
"setInterval(frame,2000);\n"
"$('play').onclick=function(){playing=!playing;this.textContent=playing?'Pause video':'Play video';frame()};\n"
"$('size').onchange=function(){api('/cam-opt?size='+this.value)};\n"
"$('flip').onclick=function(){flip=flip?0:1;api('/cam-opt?flip='+flip)};\n"
"$('snap').onclick=function(){$('camMsg').textContent='Taking picture';api('/capture').then(function(r){$('camMsg').textContent=r.msg})};\n"
"$('alert').onclick=function(){api('/alert',{method:'POST'}).then(function(r){$('alertMsg').textContent=r.msg})};\n"
"var poll = function(){api('/status').then(function(s){\n"
"var l=$('lamps');l.textContent='';[['Reader link',s.link],['RFID',s.rfid],['Camera',s.cam],['Radar',s.radar]].forEach(function(p){var d=document.createElement('div');d.className='lamp'+(p[1]?' ok':'');d.textContent=p[0]+(p[1]?' OK':' down');l.appendChild(d)});\n"
"rows('rfid',[['Reader chip','0x'+s.ver.toString(16).toUpperCase()],['Last card',s.uid],['Card text',s.data||'none'],['Scans',s.scans],['Repeat-tap alerts',s.alerts],['Alerts handled here',s.hubAlerts],['Reader uptime',s.rup+' s'],['Last result',s.status],['Student',s.student],['Time',s.time],['Test mode',s.test?'on':'off'],['Alert photo',s.note]]);\n"
"rows('radar',[['Target state',['None','Moving','Still','Moving and still'][s.state]||s.state],['Moving',s.md+' cm, energy '+s.me],['Still',s.sd+' cm, energy '+s.se],['Detection distance',s.dd+' cm']]);\n"
"rows('wifi',[['Saved network',s.ssid||'none'],['Status',s.online?'connected':'offline'],['Address',s.ip],['Signal',s.online?s.rssi+' dBm':'-']]);\n"
"rows('board',[['Free memory',s.heap+' KB'],['Free PSRAM',s.psram+' KB'],['Uptime',s.up+' s'],['Devices on gate Wi-Fi',s.clients]]);\n"
"if(s.wstate==1)$('wmsg').textContent='Tap a card on the reader to write '+s.wtext;\n"
"if(s.wstate==2)$('wmsg').textContent='Written '+s.wtext+' to card '+s.wuid;\n"
"if(s.wstate==3)$('wmsg').textContent='Write failed on card '+s.wuid+'. Press Write card and try again.';\n"
"if(s.wstate==4)$('wmsg').textContent='No card tapped in 30 seconds.';\n"
"mark('modes',s.mode);mark('groups',s.group);flip=s.flip;\n"
"if(document.activeElement!=$('size'))$('size').value=s.size;\n"
"if(s.shot!=lastShot){lastShot=s.shot;$('shot').hidden=false;$('shot').src='/shot?t='+s.shot}\n"
"}).catch(function(){$('camMsg').textContent='Lost contact with the gate. Rejoin its Wi-Fi.'}).then(function(){setTimeout(poll,800)})};\n"
"var pick = function(n){chosen=n;$('join').hidden=false;$('wifiMsg').textContent='Password for '+n;$('pass').focus()};\n"
"var scanPoll = function(first){api('/scan-wifi'+(first?'?start=1':'')).then(function(r){\n"
"if(r.scanning){setTimeout(function(){scanPoll(false)},1000);return}\n"
"$('wifiMsg').textContent=r.nets.length?'Tap your network':'No networks found. Scan again.';\n"
"r.nets.forEach(function(n){var b=document.createElement('button');b.className='net';b.textContent=n.ssid+' ('+n.rssi+' dBm)';b.onclick=function(){pick(n.ssid)};$('nets').appendChild(b)})\n"
"}).catch(function(){setTimeout(function(){scanPoll(false)},2000)})};\n"
"$('scan').onclick=function(){$('nets').textContent='';$('wifiMsg').textContent='Scanning';scanPoll(true)};\n"
"$('connect').onclick=function(){var b=new URLSearchParams();b.append('ssid',chosen);b.append('pass',$('pass').value);api('/wifi-connect',{method:'POST',body:b}).then(function(r){$('wifiMsg').textContent=r.msg;$('pass').value='';$('join').hidden=true;$('nets').textContent=''})};\n"
"$('forget').onclick=function(){api('/wifi-forget',{method:'POST'}).then(function(r){$('wifiMsg').textContent=r.msg})};\n"
"$('wgo').onclick=function(){var b=new URLSearchParams();b.append('text',$('wtext').value);api('/write',{method:'POST',body:b}).then(function(r){$('wmsg').textContent=r.msg})};\n"
"$('wstop').onclick=function(){api('/write-cancel').then(function(r){$('wmsg').textContent=r.msg})};\n"
"frame();poll();\n"
"</script></body></html>\n";

// ---------------- Web handlers ----------------
void sendJson(int code, JsonDocument &doc) {
  String out;
  serializeJson(doc, out);
  server.sendHeader("Cache-Control", "no-store");
  server.send(code, "application/json", out);
}

void sendMessage(int code, const char *msg) {
  JsonDocument doc;
  doc["msg"] = msg;
  sendJson(code, doc);
}

void handleRoot() {
  server.send_P(200, "text/html", PAGE);
}

void handleStatus() {
  JsonDocument d;
  bool link = readerAlive();
  bool online = WiFi.status() == WL_CONNECTED;
  d["link"] = link;
  d["rfid"] = link && readerVer != 0 && readerVer != 0xFF;
  d["cam"] = camOk;
  d["radar"] = radarAlive();
  d["ver"] = readerVer;
  d["uid"] = readerUid;
  d["data"] = readerData;
  d["scans"] = readerScans;
  d["alerts"] = readerAlerts;
  d["hubAlerts"] = hubAlerts;
  d["rup"] = readerUptime;
  d["wstate"] = writeState;
  d["wtext"] = writeText;
  d["wuid"] = writeUid;
  xSemaphoreTake(dataMutex, portMAX_DELAY);
  d["status"] = String(resStatus);
  d["student"] = String(resStudent);
  d["time"] = String(resTime);
  d["note"] = String(uploadNote);
  xSemaphoreGive(dataMutex);
  d["test"] = (bool)backendTestMode;
  d["state"] = radarState;
  d["md"] = movDist;
  d["me"] = movEnergy;
  d["sd"] = statDist;
  d["se"] = statEnergy;
  d["dd"] = detDist;
  d["mode"] = faceMode;
  d["group"] = faceGroup;
  d["size"] = liveSize == FRAMESIZE_SVGA ? "svga" : (liveSize == FRAMESIZE_QVGA ? "qvga" : "vga");
  d["flip"] = camFlip ? 1 : 0;
  d["shot"] = shotId;
  d["ssid"] = staSsid;
  d["online"] = online;
  d["ip"] = online ? WiFi.localIP().toString() : String("-");
  d["rssi"] = online ? WiFi.RSSI() : 0;
  d["heap"] = ESP.getFreeHeap() / 1024;
  d["psram"] = ESP.getFreePsram() / 1024;
  d["up"] = millis() / 1000;
  d["clients"] = WiFi.softAPgetStationNum();
  sendJson(200, d);
}

void handleFace() {
  if (server.hasArg("mode")) faceMode = constrain((int)server.arg("mode").toInt(), 0, 2);
  if (server.hasArg("group")) faceGroup = constrain((int)server.arg("group").toInt(), 0, 4);
  if (server.hasArg("anim")) {
    animId = constrain((int)server.arg("anim").toInt(), 1, 10);
    animSeq++;
  }
  pushTelemetry();
  sendMessage(200, "OK");
}

void handlePhoto() {
  if (!camReady || xSemaphoreTake(camMutex, pdMS_TO_TICKS(200)) != pdTRUE) {
    sendMessage(503, "Camera unavailable");
    return;
  }
  camera_fb_t *fb = esp_camera_fb_get();
  noteFrame(fb != NULL);
  if (fb) {
    server.sendHeader("Cache-Control", "no-store");
    server.send_P(200, "image/jpeg", (const char *)fb->buf, fb->len);
    esp_camera_fb_return(fb);
  } else {
    sendMessage(503, "No frame");
  }
  xSemaphoreGive(camMutex);
}

void handleCapture() {
  if (photoPending) sendMessage(409, "An alert photo is uploading. Try again shortly.");
  else if (captureShot()) sendMessage(200, "Picture saved below");
  else sendMessage(503, "Could not take a picture");
}

void handleShot() {
  if (!shotBuf || shotLen == 0) {
    sendMessage(404, "No picture yet");
    return;
  }
  server.sendHeader("Cache-Control", "no-store");
  server.send_P(200, "image/jpeg", (const char *)shotBuf, shotLen);
}

void handleCamOpt() {
  if (!camReady || xSemaphoreTake(camMutex, pdMS_TO_TICKS(1000)) != pdTRUE) {
    sendMessage(503, "Camera unavailable");
    return;
  }
  sensor_t *s = esp_camera_sensor_get();
  if (server.hasArg("size")) {
    String v = server.arg("size");
    if (v == "qvga" || !hasPsram) liveSize = FRAMESIZE_QVGA;
    else if (v == "svga") liveSize = FRAMESIZE_SVGA;
    else liveSize = FRAMESIZE_VGA;
    s->set_framesize(s, liveSize);
  }
  if (server.hasArg("flip")) {
    camFlip = server.arg("flip").toInt() == 1;
    s->set_vflip(s, camFlip ? 1 : 0);
    s->set_hmirror(s, camFlip ? 1 : 0);
  }
  xSemaphoreGive(camMutex);
  sendMessage(200, "OK");
}

void handleAlert() {
  alertWanted = true;
  alertManual = true;
  strlcpy(alertUid, readerUid, sizeof(alertUid));
  strlcpy(alertData, readerData, sizeof(alertData));
  sendMessage(200, "Alert sent. Watch the Alert photo line.");
}

void handleWrite() {
  if (server.method() != HTTP_POST) {
    sendMessage(405, "Use POST");
    return;
  }
  String text = server.arg("text");
  char clean[20];
  cleanText(text.c_str(), clean, 17);
  if (text.length() == 0 || text.length() > 16 || text != clean) {
    sendMessage(400, "Use 1 to 16 English letters, numbers or symbols (no |)");
    return;
  }
  if (!readerAlive()) {
    sendMessage(503, "Card reader is not connected");
    return;
  }
  strlcpy(writeText, clean, sizeof(writeText));
  writeSeq++;
  writeState = 1;
  writeStart = millis();
  sendMessage(200, "Ready");
}

void handleWriteCancel() {
  writeState = 0;
  sendMessage(200, "Cancelled");
}

void handleScanCard() {             // HTTP fallback from Board 1 (GET or POST)
  if (!server.hasArg("uid")) {
    sendMessage(400, "uid required");
    return;
  }
  uint32_t boot = strtoul(server.arg("boot").c_str(), NULL, 10);
  uint32_t seq = strtoul(server.arg("seq").c_str(), NULL, 10);
  cleanText(server.arg("uid").c_str(), readerUid, sizeof(readerUid));
  cleanText(server.arg("data").c_str(), readerData, sizeof(readerData));
  uint32_t ticket = acceptScan(boot, seq, readerUid, readerData, server.arg("abuse") == "1");
  char msg[64];
  snprintf(msg, sizeof(msg), "ACK|%lu|%lu|%lu", (unsigned long)boot, (unsigned long)seq,
           (unsigned long)ticket);
  server.send(200, "text/plain", msg);
}

void handleScanWifi() {
  if (server.hasArg("start") && !wifiScanning) {
    if (staConnecting) {
      WiFi.disconnect();
      staConnecting = false;
      staNextTry = millis() + 60000;
    }
    WiFi.mode(WIFI_AP_STA);
    WiFi.scanNetworks(true);
    wifiScanning = true;
    scanStarted = millis();
  }
  JsonDocument d;
  int n = WiFi.scanComplete();
  if (wifiScanning && n == WIFI_SCAN_RUNNING) {
    d["scanning"] = true;
    sendJson(200, d);
    return;
  }
  d["scanning"] = false;
  JsonArray nets = d["nets"].to<JsonArray>();
  if (n > 0) {
    // Repeatedly take the strongest entry not yet listed (also drops duplicate names).
    bool used[64] = { false };
    if (n > 64) n = 64;
    for (int k = 0; k < n && nets.size() < 20; k++) {
      int best = -1;
      for (int i = 0; i < n; i++) {
        if (!used[i] && (best < 0 || WiFi.RSSI(i) > WiFi.RSSI(best))) best = i;
      }
      used[best] = true;
      String name = WiFi.SSID(best);
      bool dup = name.length() == 0 || name == AP_SSID;
      for (size_t j = 0; j < nets.size(); j++) {
        if (name == nets[j]["ssid"].as<const char *>()) dup = true;
      }
      if (dup) continue;
      JsonObject o = nets.add<JsonObject>();
      o["ssid"] = name;
      o["rssi"] = WiFi.RSSI(best);
    }
  }
  WiFi.scanDelete();
  wifiScanning = false;
  sendJson(200, d);
}

void handleWifiConnect() {
  String ssid = server.arg("ssid");
  String pass = server.arg("pass");
  if (server.method() != HTTP_POST || ssid.length() == 0 || ssid.length() > 32 || pass.length() > 64) {
    sendMessage(400, "Pick a network first");
    return;
  }
  strlcpy(staSsid, ssid.c_str(), sizeof(staSsid));
  strlcpy(staPass, pass.c_str(), sizeof(staPass));
  prefs.putString("ssid", staSsid);
  prefs.putString("pass", staPass);
  sendMessage(200, "Saved. Connecting; the gate Wi-Fi may drop for a moment.");
  WiFi.mode(WIFI_AP_STA);
  WiFi.disconnect();
  staConnecting = false;
  staNextTry = millis() + 500;
}

void handleWifiForget() {
  if (server.method() != HTTP_POST) {
    sendMessage(405, "Use POST");
    return;
  }
  prefs.remove("ssid");
  prefs.remove("pass");
  staSsid[0] = 0;
  staPass[0] = 0;
  staConnecting = false;
  WiFi.disconnect();
  sendMessage(200, "Wi-Fi forgotten");
}

// ---------------- Wi-Fi station ----------------
void maintainSta() {
  uint32_t now = millis();
  if (wifiScanning) {
    // Clean up if the browser closed before collecting the scan.
    if (now - scanStarted > 30000) {
      WiFi.scanDelete();
      wifiScanning = false;
    }
    return;
  }
  if (!staSsid[0]) return;
  if (WiFi.status() == WL_CONNECTED) {
    staConnecting = false;
    staNextTry = now + 5000;
  } else if (staConnecting) {
    if (now - staStarted > 15000) {
      WiFi.disconnect();                  // stop hunting so the SoftAP stays steady
      staConnecting = false;
      staNextTry = now + 60000;
    }
  } else if ((int32_t)(now - staNextTry) >= 0) {
    WiFi.begin(staSsid, staPass);
    staConnecting = true;
    staStarted = now;
  }
}

void pollSerial() {
  static char line[180];
  static int n = 0;
  while (Serial.available()) {
    char c = Serial.read();
    if (c == '\n' || c == '\r') {
      line[n] = 0;
      if (strncmp(line, "url https://", 12) == 0) {
        xSemaphoreTake(dataMutex, portMAX_DELAY);
        strlcpy(apiUrl, line + 4, sizeof(apiUrl));
        xSemaphoreGive(dataMutex);
        prefs.putString("url", line + 4);
        Serial.println("API URL saved");
      }
      n = 0;
    } else if (n < (int)sizeof(line) - 1) {
      line[n++] = c;
    }
  }
}

// ---------------- Setup / loop ----------------
void setup() {
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  Serial.begin(115200);
  camMutex = xSemaphoreCreateMutex();
  dataMutex = xSemaphoreCreateMutex();
  scanQueue = xQueueCreate(8, sizeof(ScanJob));

  prefs.begin("gate", false);
  strlcpy(apiUrl, prefs.getString("url", DEFAULT_URL).c_str(), sizeof(apiUrl));
  strlcpy(staSsid, prefs.getString("ssid", "").c_str(), sizeof(staSsid));
  strlcpy(staPass, prefs.getString("pass", "").c_str(), sizeof(staPass));

  WiFi.persistent(false);
  WiFi.mode(staSsid[0] ? WIFI_AP_STA : WIFI_AP);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(false);
  WiFi.softAP(AP_SSID, AP_PASS);
  staNextTry = millis() + 3500;            // let Board 1 associate first

  setupCamera();

  radar.setRxBufferSize(1024);
  radar.begin(256000, SERIAL_8N1, RADAR_RX, RADAR_TX);
  gate.setRxBufferSize(1024);
  gate.setTxBufferSize(1024);
  gate.begin(LINK_BAUD, SERIAL_8N1, LINK_RX, LINK_TX);
  writeSeq = esp_random() >> 1;           // so a reboot never reuses a number

  server.on("/", handleRoot);
  server.on("/status", handleStatus);
  server.on("/face", handleFace);
  server.on("/photo", handlePhoto);
  server.on("/capture", handleCapture);
  server.on("/shot", handleShot);
  server.on("/cam-opt", handleCamOpt);
  server.on("/alert", HTTP_POST, handleAlert);
  server.on("/scan-card", handleScanCard);
  server.on("/write", handleWrite);
  server.on("/write-cancel", handleWriteCancel);
  server.on("/scan-wifi", handleScanWifi);
  server.on("/wifi-connect", handleWifiConnect);
  server.on("/wifi-forget", handleWifiForget);
  server.begin();

  xTaskCreatePinnedToCore(workerTask, "worker", 16384, NULL, 1, NULL, 0);
  xTaskCreatePinnedToCore(buzzerTask, "buzzer", 2048, NULL, 2, NULL, 1);
  startBeep(1, 80, 50, false);              // wiring check at power-up
  Serial.println("Hub ready at http://192.168.4.1");
}

void loop() {
  static uint32_t lastCamCheck = 0;
  pollRadar();
  pollLink();
  server.handleClient();
  serviceAlert();
  maintainSta();
  pollSerial();

  uint32_t now = millis();
  if (writeState == 1 && now - writeStart > 30000) writeState = 4;
  if (resultChanged) {                     // heartbeats are answered in pollLink()
    resultChanged = false;
    if (resOk == 1) startBeep(1, 120, 80, false);        // recorded
    else if (resOk == 2) startBeep(2, 80, 80, false);    // already in
    else startBeep(3, 300, 120, false);                  // not recorded
    pushTelemetry();
  }
  // Grab a frame now and then so a dead camera is noticed even with no viewer.
  if (camReady && now - lastCamCheck >= 10000) {
    lastCamCheck = now;
    if (xSemaphoreTake(camMutex, 0) == pdTRUE) {
      camera_fb_t *fb = esp_camera_fb_get();
      noteFrame(fb != NULL);
      if (fb) esp_camera_fb_return(fb);
      xSemaphoreGive(camMutex);
    }
  }
  delay(2);
}
