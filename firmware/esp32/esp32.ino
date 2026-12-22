#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <WebServer.h>
#include <Preferences.h>
#include <ArduinoJson.h>
#include "esp_camera.h"

// ==============================================================================
// HRMDC SMART RFID GATE — BOARD 2 (ESP32-S3 CAM N16R8 + HLK-LD2410C + GATEWAY)
// ==============================================================================
// Arduino IDE Settings:
//   - Board:            ESP32S3 Dev Module
//   - USB CDC On Boot:  Disabled  (upload via UART USB-C port)
//   - Flash Size:       16MB (128Mb)
//   - Partition Scheme: 16M Flash (3MB APP/9.9MB FATFS)
//   - PSRAM:            OPI PSRAM
// ==============================================================================

const char* AP_SSID = "RFID-Gate-Test";
const char* AP_PASS = "12345678";

static const char* DEFAULT_DEVICE_ID    = "GATE-01";
static const char* DEFAULT_DEVICE_TOKEN = "dmc_gate01_secret_key_2026";
static const char* DEFAULT_SCAN_URL     = "https://hrmdc.vercel.app/api/attendance/scan";

// Pins (Exact match to your tested Breadboard 2 wiring)
const int ALERT_PIN = 21; // <- 1kOhm <- NodeMCU D8 (+ 10kOhm pull-down to GND)
const int RADAR_RX  = 1;  // <- HLK-LD2410C TX
const int RADAR_TX  = 42; // -> HLK-LD2410C RX

// Common N16R8 ESP32-S3 CAM Pins
#define CAM_PWDN  -1
#define CAM_RESET -1
#define CAM_XCLK  15
#define CAM_SIOD  4
#define CAM_SIOC  5
#define CAM_Y9    16
#define CAM_Y8    17
#define CAM_Y7    18
#define CAM_Y6    12
#define CAM_Y5    10
#define CAM_Y4    8
#define CAM_Y3    9
#define CAM_Y2    11
#define CAM_VSYNC 6
#define CAM_HREF  7
#define CAM_PCLK  13

HardwareSerial radar(1);
WebServer server(80);
Preferences prefs;

// Router Wi-Fi (STA) for submitting RFID scans & security photos to college website
String staSsid = "";
String staPass = "";
String scanApiUrl = DEFAULT_SCAN_URL;
unsigned long lastStaAttemptMs = 0;
unsigned long bootMs = 0;
bool bootStaPending = false;
const unsigned long STA_RETRY_MS = 60000UL;
bool wifiScanActive = false;

// HLK-LD2410C Radar telemetry (256000 baud)
const uint8_t HDR[4] = {0xF4, 0xF3, 0xF2, 0xF1};
uint8_t f[64];
int idx = 0;
uint32_t totalBytes = 0, frames = 0;
uint32_t lastRadarMs = 0;
uint8_t state = 0;
uint16_t movDist = 0, statDist = 0, detDist = 0;
uint8_t  movEnergy = 0, statEnergy = 0;

// Alert input (IO21)
volatile uint32_t alertCount = 0;
volatile uint32_t lastAlertMs = 0;
volatile uint32_t lastEdgeIsrMs = 0;
volatile bool wireSeen = false;
volatile bool alertPhotoFlag = false;

// OV2640 Camera
bool camOk = false;
int camErr = 0;
uint32_t camShots = 0;
uint32_t camFails = 0;
uint8_t liveResMode = 1; // 0=QVGA(320x240), 1=VGA(640x480), 2=SVGA(800x600)
bool camFlip = false;
framesize_t maxCamFrame = FRAMESIZE_QVGA;

const size_t SHOT_MAX = 250000;
uint8_t* shotBuf = nullptr;
size_t shotCap = 0;
size_t shotLen = 0;
uint32_t capCount = 0;
SemaphoreHandle_t camMutex = nullptr;

// NodeMCU telemetry
bool nodeSeen = false;
uint32_t nodeLastMs = 0;
uint32_t nodeUp = 0;
char nodeVer[12] = "-";
char nodeUid[32] = "-";
uint32_t nodeScans = 0;
uint32_t nodeSent = 0;
volatile bool pendingAlert = false;

// Core-0 Async Website Attendance & Security Photo Queue (no custom struct params!)
SemaphoreHandle_t syncMutex = nullptr;
SemaphoreHandle_t workerSem = nullptr;
TaskHandle_t workerTaskHandle = nullptr;

volatile bool scanJobPending = false;
char queuedScanUid[32]  = "";
char queuedScanData[24] = "";
bool queuedScanAbuse    = false;

volatile bool photoJobPending = false;
char queuedPhotoEvent[20]  = "ALERT";
char queuedPhotoUid[32]    = "";
char queuedPhotoData[24]   = "";
char queuedPhotoReason[64] = "";

// Latest website attendance submit outcome (sent back to NodeMCU OLED!)
uint32_t subSeq = 0;
uint8_t  subOk = 0; // 0=none/err, 1=submitted ok, 2=already scanned, 3=no internet wifi
int      lastHttpCode = 0;
char     subStatus[24]  = "READY";
char     subStudent[28] = "";
char     subTime[16]    = "";
char     lastUploadStatus[32] = "IDLE";
bool     backendTestMode = false;

// Robot face commands from the web page (passed on to the NodeMCU)
uint8_t  faceMode    = 0; // 0 = auto, 1 = always awake, 2 = always asleep
uint32_t faceAnimSeq = 0;
uint8_t  faceAnimId  = 0;
uint8_t  faceGroup   = 0;

// The first pulse after NodeMCU boots proves the D8->IO21 wire without counting as an alert.
void IRAM_ATTR onAlert() {
  uint32_t now = millis();
  if (now - lastEdgeIsrMs < 100) return; // debounce contact bounce
  lastEdgeIsrMs = now;
  if (!wireSeen) {
    wireSeen = true;
  } else {
    alertCount = alertCount + 1;
    alertPhotoFlag = true;
  }
  lastAlertMs = now;
}

void cleanAsciiField(const char* src, char* dst, size_t maxLen) {
  size_t j = 0;
  if (src) {
    for (size_t i = 0; src[i] != '\0' && j + 1 < maxLen; i++) {
      char c = src[i];
      if (c >= 32 && c <= 126 && c != '|' && c != '\r' && c != '\n') {
        dst[j++] = c;
      }
    }
  }
  dst[j] = '\0';
}

void cleanCopy(const String& in, char* out, size_t n) {
  size_t j = 0;
  for (size_t i = 0; i < in.length() && j < n - 1; i++) {
    char ch = in[i];
    if (isalnum((unsigned char)ch) || ch == '-' || ch == '_' || ch == ' ') out[j++] = ch;
  }
  out[j] = 0;
}

String extractOrigin(const String& url) {
  int schemeEnd = url.indexOf("://");
  if (schemeEnd < 0) return "";
  int pathStart = url.indexOf('/', schemeEnd + 3);
  if (pathStart < 0) return url;
  return url.substring(0, pathStart);
}

String buildSecurityUrl(const String& scanUrl) {
  int scanPos = scanUrl.indexOf("/scan");
  if (scanPos > 0) return scanUrl.substring(0, scanPos) + "/security";
  String origin = extractOrigin(scanUrl);
  return origin.length() > 0 ? (origin + "/api/attendance/security") : "https://hrmdc.vercel.app/api/attendance/security";
}

// ------------------------------------------------------------------------------
// CAMERA HELPERS (PSRAM SVGA/VGA/QVGA + OV2640 Auto-Exposure & Mutex Safety)
// ------------------------------------------------------------------------------
framesize_t desiredLiveFrameSize() {
  framesize_t target = FRAMESIZE_VGA;
  if (liveResMode == 0) target = FRAMESIZE_QVGA;
  else if (liveResMode == 2) target = FRAMESIZE_SVGA;
  if ((int)target > (int)maxCamFrame) target = maxCamFrame;
  return target;
}

void applyCameraTuning(sensor_t* s, framesize_t fsize, int jpegQuality) {
  if (!s) return;
  if ((int)fsize > (int)maxCamFrame) fsize = maxCamFrame;
  s->set_framesize(s, fsize);
  s->set_quality(s, jpegQuality);
  s->set_whitebal(s, 1);
  s->set_awb_gain(s, 1);
  s->set_wb_mode(s, 0);
  s->set_exposure_ctrl(s, 1);
  s->set_aec2(s, 1);
  s->set_ae_level(s, 0);
  s->set_gain_ctrl(s, 1);
  s->set_lenc(s, 1);
  s->set_raw_gma(s, 1);
  s->set_bpc(s, 1);
  s->set_wpc(s, 1);
  s->set_vflip(s, camFlip ? 1 : 0);
  s->set_hmirror(s, camFlip ? 1 : 0);
}

esp_err_t initCameraFreq(uint32_t xclkHz) {
  camera_config_t c = {};
  c.ledc_channel = LEDC_CHANNEL_0;
  c.ledc_timer = LEDC_TIMER_0;
  c.pin_d0 = CAM_Y2;
  c.pin_d1 = CAM_Y3;
  c.pin_d2 = CAM_Y4;
  c.pin_d3 = CAM_Y5;
  c.pin_d4 = CAM_Y6;
  c.pin_d5 = CAM_Y7;
  c.pin_d6 = CAM_Y8;
  c.pin_d7 = CAM_Y9;
  c.pin_xclk = CAM_XCLK;
  c.pin_pclk = CAM_PCLK;
  c.pin_vsync = CAM_VSYNC;
  c.pin_href = CAM_HREF;
  c.pin_sccb_sda = CAM_SIOD;
  c.pin_sccb_scl = CAM_SIOC;
  c.pin_pwdn = CAM_PWDN;
  c.pin_reset = CAM_RESET;
  c.xclk_freq_hz = xclkHz;
  c.pixel_format = PIXFORMAT_JPEG;
  if (psramFound()) {
    // Allocate frame buffers for SVGA in PSRAM so live & photo capture can use VGA/SVGA crisply.
    c.frame_size = FRAMESIZE_SVGA;
    c.jpeg_quality = 10;
    c.fb_count = 2;
    c.fb_location = CAMERA_FB_IN_PSRAM;
    c.grab_mode = CAMERA_GRAB_LATEST;
    maxCamFrame = FRAMESIZE_SVGA;
  } else {
    c.frame_size = FRAMESIZE_VGA;
    c.jpeg_quality = 12;
    c.fb_count = 1;
    c.fb_location = CAMERA_FB_IN_DRAM;
    c.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
    maxCamFrame = FRAMESIZE_VGA;
  }
  esp_err_t err = esp_camera_init(&c);
  if (err != ESP_OK && !psramFound()) {
    esp_camera_deinit();
    delay(50);
    c.frame_size = FRAMESIZE_QVGA;
    c.jpeg_quality = 10;
    maxCamFrame = FRAMESIZE_QVGA;
    err = esp_camera_init(&c);
  }
  return err;
}

esp_err_t initCamera() {
  esp_err_t err = initCameraFreq(20000000);
  if (err != ESP_OK) {
    esp_camera_deinit();
    delay(100);
    err = initCameraFreq(10000000);
  }
  return err;
}

void dropFrames(int n) {
  for (int i = 0; i < n; i++) {
    camera_fb_t* t = esp_camera_fb_get();
    if (t) esp_camera_fb_return(t);
  }
}

bool captureShotVgaLocked() {
  if (!camOk || !shotBuf || shotCap == 0) return false;
  if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(1500)) != pdTRUE) return false;

  sensor_t* s = esp_camera_sensor_get();
  framesize_t liveTarget = desiredLiveFrameSize();
  framesize_t snapTarget = psramFound() ? FRAMESIZE_SVGA : maxCamFrame;
  bool switched = (s != nullptr && snapTarget != liveTarget);
  if (s) {
    s->set_framesize(s, snapTarget);
    s->set_quality(s, psramFound() ? 9 : 11);
  }
  if (switched) {
    delay(140);
    dropFrames(2);
  } else {
    dropFrames(1);
  }

  bool ok = false;
  for (int tries = 0; tries < 2 && !ok; tries++) {
    camera_fb_t* fb = esp_camera_fb_get();
    if (fb) {
      if (fb->len > 0 && fb->len <= shotCap) {
        if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
          memcpy(shotBuf, fb->buf, fb->len);
          shotLen = fb->len;
          capCount++;
          ok = true;
          xSemaphoreGive(syncMutex);
        }
      }
      esp_camera_fb_return(fb);
    }
    if (!ok) delay(40);
  }

  if (switched && s) {
    s->set_framesize(s, liveTarget);
    s->set_quality(s, (liveTarget == FRAMESIZE_SVGA) ? 12 : 10);
    dropFrames(1);
  }

  if (camMutex) xSemaphoreGive(camMutex);
  return ok;
}

// ------------------------------------------------------------------------------
// CORE-0 BACKGROUND HTTPS WORKER (SUBMITS RFID SCANS + UPLOADS ALERT PHOTOS)
// ------------------------------------------------------------------------------
bool readHttpLine(Client* cli, char* out, size_t maxLen, uint32_t timeoutMs) {
  size_t pos = 0;
  unsigned long start = millis();
  while ((millis() - start) < timeoutMs) {
    while (cli->available()) {
      int c = cli->read();
      if (c < 0) break;
      if (c == '\n') {
        if (pos > 0 && out[pos - 1] == '\r') pos--;
        out[pos] = '\0';
        return true;
      }
      if (pos + 1 < maxLen) out[pos++] = (char)c;
    }
    if (!cli->connected() && !cli->available()) break;
    vTaskDelay(pdMS_TO_TICKS(5));
  }
  out[pos] = '\0';
  return (pos > 0);
}

void appendFormField(String& head, const String& boundary, const char* name, const String& val) {
  head += "--";
  head += boundary;
  head += "\r\nContent-Disposition: form-data; name=\"";
  head += name;
  head += "\"\r\n\r\n";
  head += val;
  head += "\r\n";
}

int postAlertPhotoMultipart(const String& url, const uint8_t* jpeg, size_t jpegLen,
                            const char* ev, const char* uid, const char* cardData, const char* reason) {
  if (!jpeg || jpegLen == 0) return -1;
  bool isHttps = url.startsWith("https://");
  int schemeEnd = url.indexOf("://");
  if (schemeEnd < 0) return -1;

  String rest = url.substring(schemeEnd + 3);
  int slashIdx = rest.indexOf('/');
  String hostPort = (slashIdx >= 0) ? rest.substring(0, slashIdx) : rest;
  String path     = (slashIdx >= 0) ? rest.substring(slashIdx) : "/";

  String host = hostPort;
  uint16_t port = isHttps ? 443 : 80;
  int colonIdx = hostPort.indexOf(':');
  if (colonIdx > 0) {
    host = hostPort.substring(0, colonIdx);
    port = (uint16_t)hostPort.substring(colonIdx + 1).toInt();
  }

  const String boundary = "----HRMDCGateS3Cam2026";
  String head;
  head.reserve(512);
  appendFormField(head, boundary, "folder", "gate-security");
  appendFormField(head, boundary, "device_id", DEFAULT_DEVICE_ID);
  appendFormField(head, boundary, "token", DEFAULT_DEVICE_TOKEN);
  appendFormField(head, boundary, "event_type", ev);
  appendFormField(head, boundary, "reason", reason);
  appendFormField(head, boundary, "uid", uid);
  appendFormField(head, boundary, "card_data", cardData);

  String filename = String("gate_") + String(millis()) + ".jpg";
  head += "--" + boundary + "\r\n";
  head += "Content-Disposition: form-data; name=\"file\"; filename=\"" + filename + "\"\r\n";
  head += "Content-Type: image/jpeg\r\n\r\n";

  String tail = "\r\n--" + boundary + "--\r\n";
  size_t contentLen = head.length() + jpegLen + tail.length();

  WiFiClientSecure secCli;
  WiFiClient plainCli;
  Client* cli = nullptr;
  if (isHttps) {
    secCli.setInsecure();
    if (!secCli.connect(host.c_str(), port)) return -2;
    cli = &secCli;
  } else {
    if (!plainCli.connect(host.c_str(), port)) return -2;
    cli = &plainCli;
  }

  String hdr;
  hdr.reserve(280);
  hdr += "POST " + path + " HTTP/1.1\r\n";
  hdr += "Host: " + hostPort + "\r\n";
  hdr += "X-Device-Id: " + String(DEFAULT_DEVICE_ID) + "\r\n";
  hdr += "X-Device-Token: " + String(DEFAULT_DEVICE_TOKEN) + "\r\n";
  hdr += "Content-Type: multipart/form-data; boundary=" + boundary + "\r\n";
  hdr += "Content-Length: " + String(contentLen) + "\r\n";
  hdr += "Connection: close\r\n\r\n";

  cli->print(hdr);
  cli->print(head);

  size_t sent = 0;
  while (sent < jpegLen) {
    size_t chunk = min<size_t>(2048, jpegLen - sent);
    size_t w = cli->write(jpeg + sent, chunk);
    if (w == 0) { cli->stop(); return -3; }
    sent += w;
    vTaskDelay(1);
  }
  cli->print(tail);

  char lineBuf[192];
  if (!readHttpLine(cli, lineBuf, sizeof(lineBuf), 10000)) {
    cli->stop();
    return -4;
  }
  int httpCode = -5;
  char* sp1 = strchr(lineBuf, ' ');
  if (sp1) httpCode = atoi(sp1 + 1);
  cli->stop();
  return httpCode;
}

void processScanJob(const char* uid, const char* cardData, bool isAbuse) {
  String targetUrl;
  bool staReady = (WiFi.status() == WL_CONNECTED && staSsid.length() > 0);
  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
    targetUrl = scanApiUrl;
    xSemaphoreGive(syncMutex);
  } else {
    targetUrl = DEFAULT_SCAN_URL;
  }

  if (!staReady) {
    if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
      subSeq++;
      subOk = 3; // Offline (Router WiFi not connected)
      cleanAsciiField(isAbuse ? "ABUSE (NO NET)" : "NO WIFI", subStatus, sizeof(subStatus));
      cleanAsciiField((strlen(cardData) > 0) ? cardData : uid, subStudent, sizeof(subStudent));
      cleanAsciiField("Set WiFi @4.1", subTime, sizeof(subTime));
      xSemaphoreGive(syncMutex);
    }
    return;
  }

  JsonDocument reqDoc;
  reqDoc["device_id"] = DEFAULT_DEVICE_ID;
  reqDoc["token"]     = DEFAULT_DEVICE_TOKEN;
  reqDoc["card_uid"]  = uid;
  reqDoc["card_data"] = cardData;
  String bodyJson;
  serializeJson(reqDoc, bodyJson);

  WiFiClientSecure secClient;
  secClient.setInsecure();
  HTTPClient http;
  http.setReuse(false);
  http.setTimeout(9000);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);
  int httpCode = -1;
  String resp;

  if (http.begin(secClient, targetUrl)) {
    http.addHeader("Content-Type", "application/json");
    http.addHeader("X-Device-Id", DEFAULT_DEVICE_ID);
    http.addHeader("X-Device-Token", DEFAULT_DEVICE_TOKEN);
    httpCode = http.POST(bodyJson);
    if (httpCode > 0) resp = http.getString();
    http.end();
  }
  lastHttpCode = httpCode;

  uint8_t nextOk = 0;
  char nextStat[24] = "NET ERROR";
  char nextStud[28] = "";
  char nextTime[16] = "";
  bool nextTest = backendTestMode;

  if (httpCode > 0 && httpCode < 500) {
    JsonDocument doc;
    if (!deserializeJson(doc, resp)) {
      const char* st   = doc["status"] | "UNKNOWN";
      const char* name = doc["student_name"] | "";
      const char* tm   = doc["time"] | "";
      bool dup         = (doc["duplicate_ignored"] | false) || (doc["already_scanned"] | false) || (strcmp(st, "ACTIVITY_SESSION") == 0);
      bool okFlag      = (doc["success"] == true) || (strcmp(st, "PRESENT") == 0) || (strcmp(st, "LATE") == 0) ||
                         (strcmp(st, "DEPARTED") == 0) || (strcmp(st, "LEFT_EARLY") == 0);
      nextTest         = doc["test_mode"] | false;

      if (dup) {
        nextOk = 2;
        cleanAsciiField("ALREADY IN", nextStat, sizeof(nextStat));
      } else if (okFlag) {
        nextOk = 1;
        if (strcmp(st, "DEPARTED") == 0 || strcmp(st, "LEFT_EARLY") == 0) cleanAsciiField("EXIT OK", nextStat, sizeof(nextStat));
        else if (strcmp(st, "LATE") == 0) cleanAsciiField("LATE OK", nextStat, sizeof(nextStat));
        else cleanAsciiField("PRESENT OK", nextStat, sizeof(nextStat));
      } else {
        nextOk = 0;
        cleanAsciiField(st, nextStat, sizeof(nextStat));
      }

      if (strlen(name) > 0) cleanAsciiField(name, nextStud, sizeof(nextStud));
      else cleanAsciiField((strlen(cardData) > 0) ? cardData : uid, nextStud, sizeof(nextStud));
      cleanAsciiField(tm, nextTime, sizeof(nextTime));
    } else {
      cleanAsciiField("BAD REPLY", nextStat, sizeof(nextStat));
    }
  } else {
    snprintf(nextStat, sizeof(nextStat), "HTTP %d", httpCode);
    cleanAsciiField((strlen(cardData) > 0) ? cardData : uid, nextStud, sizeof(nextStud));
  }

  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
    subSeq++;
    subOk = nextOk;
    backendTestMode = nextTest;
    cleanAsciiField(nextStat, subStatus, sizeof(subStatus));
    cleanAsciiField(nextStud, subStudent, sizeof(subStudent));
    cleanAsciiField(nextTime, subTime, sizeof(subTime));
    xSemaphoreGive(syncMutex);
  }
}

void processPhotoUploadJob(const char* ev, const char* uid, const char* cardData, const char* reason) {
  if (WiFi.status() != WL_CONNECTED || staSsid.length() == 0) {
    if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(200)) == pdTRUE) {
      cleanAsciiField("SAVED LOCAL (NO NET)", lastUploadStatus, sizeof(lastUploadStatus));
      xSemaphoreGive(syncMutex);
    }
    return;
  }

  uint8_t* copyBuf = nullptr;
  size_t copyLen = 0;
  String secUrl;
  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
    secUrl = buildSecurityUrl(scanApiUrl);
    if (shotBuf && shotLen > 0) {
      copyBuf = (uint8_t*)(psramFound() ? ps_malloc(shotLen) : malloc(shotLen));
      if (copyBuf) {
        memcpy(copyBuf, shotBuf, shotLen);
        copyLen = shotLen;
      }
    }
    xSemaphoreGive(syncMutex);
  }
  if (!copyBuf || copyLen == 0) return;

  int code = postAlertPhotoMultipart(secUrl, copyBuf, copyLen, ev, uid, cardData, reason);
  if (code == 404) {
    String origin = extractOrigin(secUrl);
    if (origin.length() > 0) {
      code = postAlertPhotoMultipart(origin + "/api/upload", copyBuf, copyLen, ev, uid, cardData, reason);
    }
  }
  free(copyBuf);

  char stBuf[32];
  if (code >= 200 && code < 300) snprintf(stBuf, sizeof(stBuf), "UPLOADED (%d)", code);
  else snprintf(stBuf, sizeof(stBuf), "UPLOAD ERR (%d)", code);

  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(200)) == pdTRUE) {
    cleanAsciiField(stBuf, lastUploadStatus, sizeof(lastUploadStatus));
    xSemaphoreGive(syncMutex);
  }
}

void workerTask(void* param) {
  (void)param;
  for (;;) {
    if (xSemaphoreTake(workerSem, portMAX_DELAY) == pdTRUE) {
      bool doScan = false, doPhoto = false;
      char u[32] = "", d[24] = "";
      bool ab = false;
      char pev[20] = "", puid[32] = "", pdat[24] = "", prs[64] = "";

      if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
        if (scanJobPending) {
          doScan = true;
          scanJobPending = false;
          strncpy(u, queuedScanUid, sizeof(u) - 1);
          strncpy(d, queuedScanData, sizeof(d) - 1);
          ab = queuedScanAbuse;
        }
        if (photoJobPending) {
          doPhoto = true;
          photoJobPending = false;
          strncpy(pev, queuedPhotoEvent, sizeof(pev) - 1);
          strncpy(puid, queuedPhotoUid, sizeof(puid) - 1);
          strncpy(pdat, queuedPhotoData, sizeof(pdat) - 1);
          strncpy(prs, queuedPhotoReason, sizeof(prs) - 1);
        }
        xSemaphoreGive(syncMutex);
      }

      if (doScan)  processScanJob(u, d, ab);
      if (doPhoto) processPhotoUploadJob(pev, puid, pdat, prs);
    }
  }
}

// ------------------------------------------------------------------------------
// WEB DASHBOARD HTML (AT http://192.168.4.1)
// ------------------------------------------------------------------------------
const char PAGE[] PROGMEM =
"<!DOCTYPE html>\n"
"<html>\n"
"<head>\n"
"<meta charset=\"UTF-8\">\n"
"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
"<title>HRMDC RFID Gate</title>\n"
"<style>\n"
"  body { font-family: Arial, sans-serif; background: #fff; color: #111; margin: 16px; max-width: 720px; }\n"
"  h1 { font-size: 24px; }\n"
"  h2 { font-size: 19px; margin: 0 0 8px 0; }\n"
"  .card { border: 2px solid #333; border-radius: 10px; padding: 14px; margin-bottom: 16px; }\n"
"  .row { font-size: 18px; margin: 6px 0; }\n"
"  .big { font-size: 24px; font-weight: bold; }\n"
"  button, a.btn { font-size: 18px; padding: 9px 14px; border-radius: 8px; border: 2px solid #333; background: #eee; color: #111; text-decoration: none; display: inline-block; margin: 4px 4px 4px 0; cursor: pointer; }\n"
"  select, input { font-size: 17px; padding: 8px 10px; border: 2px solid #555; border-radius: 6px; width: 100%; box-sizing: border-box; margin: 4px 0 10px 0; background: #fff; }\n"
"  .wlist { margin: 8px 0; display: flex; flex-direction: column; gap: 6px; }\n"
"  .witem { width: 100%; text-align: left; font-size: 16px; padding: 10px 12px; border: 2px solid #888; border-radius: 8px; background: #fafafa; margin: 0; }\n"
"  .witem.sel { border-color: #0b5; background: #e8f8ef; font-weight: bold; }\n"
"  .pill { display: inline-block; font-size: 14px; padding: 3px 8px; border-radius: 6px; background: #e5e7eb; margin: 4px 0 8px 0; }\n"
"  img { width: 100%; max-width: 640px; border: 2px solid #333; background: #ddd; display: block; margin: 8px 0; min-height: 60px; }\n"
"</style>\n"
"</head>\n"
"<body>\n"
"<h1>HRMDC RFID Gate Hub</h1>\n"
"<div class=\"card\">\n"
"  <h2>System Check</h2>\n"
"  <div class=\"row big\" id=\"sys\">-</div>\n"
"  <div class=\"row\">NodeMCU link: <span id=\"c_node\">-</span></div>\n"
"  <div class=\"row\">RFID reader: <span id=\"c_read\">-</span></div>\n"
"  <div class=\"row\">Camera: <span id=\"c_cam\">-</span></div>\n"
"  <div class=\"row\">Radar: <span id=\"c_rad\">-</span></div>\n"
"  <div class=\"row\">Wire D8 to IO21: <span id=\"c_wire\">-</span></div>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>Robot Face Controls</h2>\n"
"  <button onclick=\"face('a=1')\">Happy</button>\n"
"  <button onclick=\"face('a=2')\">Laugh</button>\n"
"  <button onclick=\"face('a=3')\">Love</button>\n"
"  <button onclick=\"face('a=4')\">Wink</button>\n"
"  <button onclick=\"face('a=5')\">Surprised</button>\n"
"  <button onclick=\"face('a=6')\">Confused</button>\n"
"  <button onclick=\"face('a=7')\">Look around</button>\n"
"  <button onclick=\"face('a=8')\">Angry</button>\n"
"  <button onclick=\"face('a=9')\">Sleepy</button>\n"
"  <button onclick=\"face('a=10')\">Sparkle</button>\n"
"  <hr>\n"
"  <button onclick=\"face('m=0')\">Auto (radar)</button>\n"
"  <button onclick=\"face('m=1')\">Always awake</button>\n"
"  <button onclick=\"face('m=2')\">Always asleep</button>\n"
"  <hr>\n"
"  <div class=\"row\">Animation group (plays while someone is near):</div>\n"
"  <button onclick=\"face('g=0')\">Mixed</button>\n"
"  <button onclick=\"face('g=1')\">Happy</button>\n"
"  <button onclick=\"face('g=2')\">Cute</button>\n"
"  <button onclick=\"face('g=3')\">Curious</button>\n"
"  <button onclick=\"face('g=4')\">Grumpy</button>\n"
"  <div class=\"row\" id=\"facemsg\"></div>\n"
"</div>\n"
"<script>var face = function(c){var m=document.getElementById('facemsg');fetch('/face?'+c).then(function(r){return r.text();}).then(function(t){m.textContent=t;}).catch(function(){m.textContent='Failed';});};</script>\n"
"<div class=\"card\">\n"
"  <h2>Internet Wi-Fi &amp; Website Attendance</h2>\n"
"  <div class=\"row big\" id=\"webst\">-</div>\n"
"  <div class=\"row\">Saved Wi-Fi: <span id=\"stast\">-</span></div>\n"
"  <div class=\"row\">Last Submit: <span id=\"submsg\">-</span> (HTTP <span id=\"httpcode\">-</span>)</div>\n"
"  <div class=\"row\">Student: <span id=\"substud\">-</span> (<span id=\"subtime\">-</span>)</div>\n"
"  <div class=\"row\">Photo Upload: <span id=\"upst\">-</span></div>\n"
"  <hr>\n"
"  <button onclick=\"scanWifi()\">Scan Nearby Wi-Fi</button>\n"
"  <div class=\"row\" id=\"scanst\" style=\"font-size:15px;color:#555\">Tap Scan or pick a Wi-Fi below:</div>\n"
"  <div id=\"wlist\" class=\"wlist\"></div>\n"
"  <div class=\"pill\">Selected Wi-Fi: <strong id=\"wsel\">None</strong> &nbsp; <a href=\"#\" onclick=\"toggleManualSsid();return false;\">Type manually</a></div>\n"
"  <div id=\"manualbox\" style=\"display:none\">\n"
"    <label>Manual Wi-Fi Name (SSID)</label>\n"
"    <input id=\"w_ssid\" placeholder=\"Wi-Fi Name\">\n"
"  </div>\n"
"  <label>Wi-Fi Password (remembered &amp; auto-connects on boot)</label>\n"
"  <input id=\"w_pass\" type=\"password\" placeholder=\"Enter Wi-Fi password (blank if Open)\">\n"
"  <details style=\"margin:6px 0 10px 0\"><summary style=\"cursor:pointer;font-size:15px;color:#444\">Advanced: Website Scan URL</summary>\n"
"    <input id=\"w_url\" placeholder=\"https://hrmdc.vercel.app/api/attendance/scan\">\n"
"  </details>\n"
"  <button onclick=\"saveWifi()\">Connect &amp; Remember Wi-Fi</button>\n"
"  <button onclick=\"forgetWifi()\">Forget Wi-Fi</button>\n"
"  <div class=\"row\" id=\"wifimsg\"></div>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>Camera (OV2640)</h2>\n"
"  <div class=\"row big\" id=\"camst\">-</div>\n"
"  <div style=\"display:flex;gap:8px;flex-wrap:wrap;margin:6px 0\">\n"
"    <select id=\"camres\" onchange=\"setCamOpt()\" style=\"flex:1;min-width:170px\">\n"
"      <option value=\"1\">VGA 640x480 (Sharp Default)</option>\n"
"      <option value=\"2\">SVGA 800x600 (HD - needs PSRAM)</option>\n"
"      <option value=\"0\">QVGA 320x240 (Fastest)</option>\n"
"    </select>\n"
"    <button onclick=\"flipCam()\" style=\"margin:4px 0\">Flip 180&deg;</button>\n"
"  </div>\n"
"  <img id=\"cam\" alt=\"camera picture\">\n"
"  <button id=\"livebtn\" onclick=\"toggleLive()\">Start live video</button>\n"
"  <button onclick=\"takePic()\">Take picture</button>\n"
"  <div class=\"row\" id=\"capmsg\"></div>\n"
"</div>\n"
"<div class=\"card\" id=\"shotcard\" style=\"display:none\">\n"
"  <h2>Captured picture</h2>\n"
"  <img id=\"shot\" alt=\"captured picture\">\n"
"  <a class=\"btn\" href=\"/shot\" download=\"gate-picture.jpg\">Save picture</a>\n"
"  <div class=\"row\">Pictures captured: <span id=\"cap\">-</span></div>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>Human presence (HLK-LD2410C Radar)</h2>\n"
"  <div class=\"row big\" id=\"pres\">-</div>\n"
"  <div class=\"row\">Radar state: <span id=\"state\">-</span></div>\n"
"  <div class=\"row\">Moving: <span id=\"move\">-</span> cm (Energy: <span id=\"me\">-</span>)</div>\n"
"  <div class=\"row\">Static: <span id=\"stat\">-</span> cm (Energy: <span id=\"se\">-</span>)</div>\n"
"  <div class=\"row\">Frames decoded: <span id=\"frames\">-</span></div>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>NodeMCU and RFID</h2>\n"
"  <div class=\"row\">Reader version: <span id=\"nver\">-</span> (0x91 or 0x92 is normal)</div>\n"
"  <div class=\"row\">Last card UID: <span id=\"nuid\">-</span></div>\n"
"  <div class=\"row\">Cards scanned: <span id=\"nscans\">-</span></div>\n"
"  <div class=\"row\">Alerts sent by NodeMCU: <span id=\"nsent\">-</span></div>\n"
"  <button onclick=\"fetch('/sendalert')\">Send alert</button>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>Alert input (IO21)</h2>\n"
"  <div class=\"row big\" id=\"alert\">-</div>\n"
"  <div class=\"row\">Pulses counted: <span id=\"count\">-</span></div>\n"
"  <div class=\"row\">Last pulse: <span id=\"last\">-</span></div>\n"
"  <button onclick=\"fetch('/reset')\">Reset counter</button>\n"
"</div>\n"
"<div class=\"card\">\n"
"  <h2>Board</h2>\n"
"  <div class=\"row\">Uptime: <span id=\"uptime\">-</span> s</div>\n"
"  <div class=\"row\">Free heap: <span id=\"heap\">-</span> bytes</div>\n"
"  <div class=\"row\">PSRAM: <span id=\"psram\">-</span> bytes</div>\n"
"</div>\n"
"<script>\n"
"var setText = function(id, v) { document.getElementById(id).textContent = v; };\n"
"var yn = function(b) { return b ? 'OK' : '--'; };\n"
"var loadedInputs = false;\n"
"var selectedSsid = '';\n"
"var curFlip = false;\n"
"var selectNet = function(ssid) {\n"
"  selectedSsid = ssid;\n"
"  document.getElementById('w_ssid').value = ssid;\n"
"  setText('wsel', ssid || 'None');\n"
"  var btns = document.querySelectorAll('.witem');\n"
"  for (var i = 0; i < btns.length; i++) {\n"
"    if (btns[i].getAttribute('data-ssid') === ssid) btns[i].classList.add('sel');\n"
"    else btns[i].classList.remove('sel');\n"
"  }\n"
"  var p = document.getElementById('w_pass');\n"
"  if (p) p.focus();\n"
"};\n"
"var toggleManualSsid = function() {\n"
"  var mb = document.getElementById('manualbox');\n"
"  mb.style.display = (mb.style.display === 'none') ? 'block' : 'none';\n"
"};\n"
"var scanTimer = null;\n"
"var scanWifi = function() {\n"
"  setText('scanst', 'Scanning nearby Wi-Fi...');\n"
"  fetch('/scan-wifi').then(function(r){ return r.json(); }).then(function(res) {\n"
"    if (res.scanning) {\n"
"      if (scanTimer) clearTimeout(scanTimer);\n"
"      scanTimer = setTimeout(scanWifi, 600);\n"
"      return;\n"
"    }\n"
"    var list = document.getElementById('wlist');\n"
"    list.innerHTML = '';\n"
"    var nets = res.networks || [];\n"
"    setText('scanst', nets.length ? 'Tap a Wi-Fi network, type password, then Connect:' : 'No Wi-Fi found. Tap Scan again.');\n"
"    nets.forEach(function(n) {\n"
"      var b = document.createElement('button');\n"
"      b.type = 'button';\n"
"      b.className = 'witem' + (selectedSsid === n.ssid ? ' sel' : '');\n"
"      b.setAttribute('data-ssid', n.ssid);\n"
"      b.textContent = (n.open ? '[OPEN] ' : '[LOCK] ') + n.ssid + ' (' + n.rssi + ' dBm)';\n"
"      b.onclick = function() { selectNet(n.ssid); };\n"
"      list.appendChild(b);\n"
"    });\n"
"  }).catch(function() { setText('scanst', 'Scan failed - tap Scan again'); });\n"
"};\n"
"var refresh = function() {\n"
"  fetch('/status').then(function(r){ return r.json(); }).then(function(d) {\n"
"    var up = d.node >= 0 && d.node <= 3;\n"
"    var readOk = up && d.nver !== '-' && d.nver !== '0x00' && d.nver !== '0xFF';\n"
"    var all = up && readOk && d.cam && d.radarok && d.wire;\n"
"    var s = document.getElementById('sys');\n"
"    s.textContent = all ? ':-) ALL OK' : 'Something is not OK';\n"
"    s.style.color = all ? '#080' : '#c00';\n"
"    setText('c_node', yn(up));\n"
"    setText('c_read', yn(readOk));\n"
"    setText('c_cam', yn(d.cam));\n"
"    setText('c_rad', yn(d.radarok));\n"
"    setText('c_wire', yn(d.wire));\n"
"    var w = document.getElementById('webst');\n"
"    w.textContent = d.sta_ok ? ('ONLINE (' + d.sta_ip + ')') : (d.sta_ssid ? 'Connecting to ' + d.sta_ssid + '...' : 'Offline - Pick Wi-Fi below');\n"
"    w.style.color = d.sta_ok ? '#080' : '#b45309';\n"
"    setText('stast', d.sta_ssid || 'None');\n"
"    setText('submsg', d.sub_status || 'READY');\n"
"    setText('httpcode', d.http_code !== undefined ? d.http_code : '-');\n"
"    setText('substud', d.sub_student || '-');\n"
"    setText('subtime', d.sub_time || '-');\n"
"    setText('upst', d.upload_st || 'IDLE');\n"
"    if (!loadedInputs) {\n"
"      if (d.sta_ssid) selectNet(d.sta_ssid);\n"
"      document.getElementById('w_url').value = d.scan_url || '';\n"
"      if (d.cam_res !== undefined) document.getElementById('camres').value = String(d.cam_res);\n"
"      curFlip = !!d.cam_flip;\n"
"      loadedInputs = true;\n"
"    }\n"
"    var c = document.getElementById('camst');\n"
"    c.textContent = d.cam ? 'Camera OK' : 'Camera ERROR (0x' + d.camerr.toString(16) + ')';\n"
"    c.style.color = d.cam ? '#080' : '#c00';\n"
"    setText('cap', d.cap);\n"
"    var p = document.getElementById('pres');\n"
"    var here = d.state !== 'none';\n"
"    p.textContent = here ? 'PERSON DETECTED' : 'Nobody';\n"
"    p.style.color = here ? '#c00' : '#080';\n"
"    setText('state', d.state);\n"
"    setText('move', d.move);\n"
"    setText('me', d.me);\n"
"    setText('stat', d.stat);\n"
"    setText('se', d.se);\n"
"    setText('frames', d.frames);\n"
"    setText('nver', d.nver);\n"
"    setText('nuid', d.nuid);\n"
"    setText('nscans', d.nscans);\n"
"    setText('nsent', d.nsent);\n"
"    var a = document.getElementById('alert');\n"
"    a.textContent = d.alert ? 'HIGH (alert)' : 'LOW (idle)';\n"
"    a.style.color = d.alert ? '#c00' : '#080';\n"
"    setText('count', d.count);\n"
"    setText('last', d.last);\n"
"    setText('uptime', d.uptime);\n"
"    setText('heap', d.heap);\n"
"    setText('psram', d.psram);\n"
"  }).catch(function() {});\n"
"};\n"
"setInterval(refresh, 750);\n"
"refresh();\n"
"setTimeout(scanWifi, 400);\n"
"var live = false;\n"
"var img = document.getElementById('cam');\n"
"var frame = function() { if (live) img.src = '/photo?t=' + Date.now(); };\n"
"img.onload = function() { if (live) setTimeout(frame, 60); };\n"
"img.onerror = function() { if (live) setTimeout(frame, 800); };\n"
"var toggleLive = function() {\n"
"  live = !live;\n"
"  document.getElementById('livebtn').textContent = live ? 'Stop live video' : 'Start live video';\n"
"  if (live) frame();\n"
"};\n"
"img.src = '/photo?t=' + Date.now();\n"
"var setCamOpt = function() {\n"
"  var res = document.getElementById('camres').value;\n"
"  fetch('/cam-opt?res=' + encodeURIComponent(res) + '&flip=' + (curFlip ? '1' : '0'))\n"
"    .then(function(){ if (!live) img.src = '/photo?t=' + Date.now(); });\n"
"};\n"
"var flipCam = function() { curFlip = !curFlip; setCamOpt(); };\n"
"var takePic = function() {\n"
"  var wasLive = live;\n"
"  live = false;\n"
"  setText('capmsg', 'Taking picture...');\n"
"  fetch('/capture').then(function(r) {\n"
"    return r.text().then(function(txt) {\n"
"      if (r.ok) {\n"
"        document.getElementById('shot').src = '/shot?t=' + Date.now();\n"
"        document.getElementById('shotcard').style.display = 'block';\n"
"        setText('capmsg', 'Picture saved below (' + txt + ' bytes).');\n"
"      } else {\n"
"        setText('capmsg', 'Picture failed: ' + txt);\n"
"      }\n"
"      if (wasLive) { live = true; frame(); }\n"
"    });\n"
"  }).catch(function() { setText('capmsg', 'Picture failed (network).'); if (wasLive) { live = true; frame(); } });\n"
"};\n"
"var saveWifi = function() {\n"
"  var ssidVal = document.getElementById('w_ssid').value || selectedSsid;\n"
"  if (!ssidVal) { setText('wifimsg', 'Please select or enter a Wi-Fi network first.'); return; }\n"
"  var body = new URLSearchParams({\n"
"    ssid: ssidVal,\n"
"    pass: document.getElementById('w_pass').value,\n"
"    url:  document.getElementById('w_url').value\n"
"  });\n"
"  setText('wifimsg', 'Connecting...');\n"
"  fetch('/set-wifi', { method: 'POST', body: body })\n"
"    .then(function(r){ return r.text(); })\n"
"    .then(function(t){ setText('wifimsg', t); refresh(); })\n"
"    .catch(function(){ setText('wifimsg', 'Save failed'); });\n"
"};\n"
"var forgetWifi = function() {\n"
"  fetch('/forget-wifi', { method: 'POST' })\n"
"    .then(function(r){ return r.text(); })\n"
"    .then(function(t){ selectNet(''); document.getElementById('w_pass').value = ''; setText('wifimsg', t); refresh(); })\n"
"    .catch(function(){});\n"
"};\n"
"</script>\n"
"</body>\n"
"</html>\n";

// ------------------------------------------------------------------------------
// HLK-LD2410C UART1 PARSER
// ------------------------------------------------------------------------------
void pollRadar() {
  while (radar.available()) {
    uint8_t b = radar.read();
    totalBytes++;
    if (idx < 4) {
      if (b == HDR[idx]) {
        f[idx++] = b;
      } else if (b == HDR[0]) {
        f[0] = b;
        idx = 1;
      } else {
        idx = 0;
      }
    } else {
      f[idx++] = b;
      if (idx >= 6) {
        int len = f[4] | (f[5] << 8);
        if (len < 6 || len > 50) {
          idx = 0;
          continue;
        }
        if (idx == len + 10) {
          if ((f[6] == 0x02 || f[6] == 0x01) && f[7] == 0xAA) {
            state      = f[8];
            movDist    = f[9] | (f[10] << 8);
            movEnergy  = f[11];
            statDist   = f[12] | (f[13] << 8);
            statEnergy = f[14];
            detDist    = f[15] | (f[16] << 8);
            frames++;
            lastRadarMs = millis();
          }
          idx = 0;
        }
      }
    }
    if (idx >= (int)sizeof(f)) idx = 0;
  }
}

bool radarOk() {
  return frames > 0 && (millis() - lastRadarMs) < 2000;
}

// ------------------------------------------------------------------------------
// HTTP HANDLERS
// ------------------------------------------------------------------------------
void handleRoot() {
  server.send_P(200, "text/html", PAGE);
}

void handlePhoto() {
  if (!camOk) {
    server.send(503, "text/plain", "camera not ready");
    return;
  }
  if (camMutex && xSemaphoreTake(camMutex, pdMS_TO_TICKS(600)) != pdTRUE) {
    server.send(503, "text/plain", "camera busy");
    return;
  }
  camera_fb_t* fb = esp_camera_fb_get();
  if (!fb) {
    if (camMutex) xSemaphoreGive(camMutex);
    camFails++;
    server.send(500, "text/plain", "capture failed");
    return;
  }
  camShots++;
  server.sendHeader("Cache-Control", "no-store");
  server.send_P(200, "image/jpeg", (const char*)fb->buf, fb->len);
  esp_camera_fb_return(fb);
  if (camMutex) xSemaphoreGive(camMutex);
}

void handleCapture() {
  if (!camOk) {
    server.send(503, "text/plain", "camera error");
    return;
  }
  if (!shotBuf || shotCap == 0) {
    server.send(503, "text/plain", "no buffer");
    return;
  }
  bool ok = captureShotVgaLocked();
  if (ok) {
    server.send(200, "text/plain", String((unsigned long)shotLen));
  } else {
    server.send(500, "text/plain", "capture failed");
  }
}

void handleCamOpt() {
  if (server.hasArg("res")) {
    int r = server.arg("res").toInt();
    if (r >= 0 && r <= 2) liveResMode = (uint8_t)r;
  }
  if (server.hasArg("flip")) {
    camFlip = (server.arg("flip").toInt() != 0);
  }
  prefs.begin("rfid_gate", false);
  prefs.putUChar("cam_res", liveResMode);
  prefs.putBool("cam_flip", camFlip);
  prefs.end();

  if (camOk && (!camMutex || xSemaphoreTake(camMutex, pdMS_TO_TICKS(800)) == pdTRUE)) {
    sensor_t* s = esp_camera_sensor_get();
    framesize_t target = desiredLiveFrameSize();
    applyCameraTuning(s, target, (target == FRAMESIZE_SVGA) ? 12 : 10);
    dropFrames(1);
    if (camMutex) xSemaphoreGive(camMutex);
  }
  server.send(200, "text/plain", "ok");
}

void handleShot() {
  if (!shotBuf || shotLen == 0) {
    server.send(404, "text/plain", "no picture yet");
    return;
  }
  server.sendHeader("Cache-Control", "no-store");
  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(500)) == pdTRUE) {
    server.send_P(200, "image/jpeg", (const char*)shotBuf, shotLen);
    xSemaphoreGive(syncMutex);
  } else {
    server.send(503, "text/plain", "busy");
  }
}

void handleStatus() {
  const char* names[] = {"none", "moving", "static", "moving+static"};
  String lastTxt = (alertCount == 0) ? "never" : (String((unsigned long)((millis() - lastAlertMs) / 1000)) + " s ago");
  long nodeAge = nodeSeen ? (long)((millis() - nodeLastMs) / 1000) : -1;

  JsonDocument doc;
  doc["alert"]   = digitalRead(ALERT_PIN) ? 1 : 0;
  doc["count"]   = (unsigned long)alertCount;
  doc["last"]    = lastTxt;
  doc["frames"]  = (unsigned long)frames;
  doc["state"]   = names[state & 3];
  doc["move"]    = (unsigned)movDist;
  doc["me"]      = (unsigned)movEnergy;
  doc["stat"]    = (unsigned)statDist;
  doc["se"]      = (unsigned)statEnergy;
  doc["det"]     = (unsigned)detDist;
  doc["radarok"] = radarOk() ? 1 : 0;
  doc["wire"]    = wireSeen ? 1 : 0;
  doc["cam"]     = camOk ? 1 : 0;
  doc["camerr"]  = camErr;
  doc["shots"]   = (unsigned long)camShots;
  doc["cap"]     = (unsigned long)capCount;
  doc["node"]    = nodeAge;
  doc["nver"]    = nodeVer;
  doc["nuid"]    = nodeUid;
  doc["nscans"]  = (unsigned long)nodeScans;
  doc["nsent"]   = (unsigned long)nodeSent;
  doc["uptime"]  = (unsigned long)(millis() / 1000);
  doc["heap"]    = (unsigned)ESP.getFreeHeap();
  doc["psram"]   = (unsigned)ESP.getPsramSize();
  doc["sta_ssid"]= staSsid;
  doc["sta_ok"]  = (staSsid.length() > 0 && WiFi.status() == WL_CONNECTED);
  doc["sta_ip"]  = (WiFi.status() == WL_CONNECTED) ? WiFi.localIP().toString() : "";
  doc["scan_url"]= scanApiUrl;
  doc["cam_res"] = (unsigned)liveResMode;
  doc["cam_flip"]= camFlip;
  doc["http_code"] = lastHttpCode;

  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(100)) == pdTRUE) {
    doc["sub_status"]  = subStatus;
    doc["sub_student"] = subStudent;
    doc["sub_time"]    = subTime;
    doc["upload_st"]   = lastUploadStatus;
    xSemaphoreGive(syncMutex);
  }

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleReset() {
  alertCount = 0;
  lastAlertMs = 0;
  server.send(200, "text/plain", "ok");
}

void handleSendAlert() {
  pendingAlert = true;
  server.send(200, "text/plain", "ok");
}

void handleScanWifi() {
  int st = WiFi.scanComplete();
  if (st == WIFI_SCAN_RUNNING) {
    wifiScanActive = true;
    server.send(200, "application/json", "{\"scanning\":true,\"networks\":[]}");
    return;
  }
  if (st == WIFI_SCAN_FAILED) {
    wifiScanActive = true;
    if (WiFi.status() != WL_CONNECTED) {
      WiFi.disconnect();            // a pending connection attempt blocks scanning
      lastStaAttemptMs = millis();  // retry the saved network later
    }
    WiFi.scanNetworks(true, false);
    server.send(200, "application/json", "{\"scanning\":true,\"networks\":[]}");
    return;
  }

  // st >= 0: scan completed! Deduplicate by strongest RSSI and exclude our own SoftAP.
  wifiScanActive = false;
  JsonDocument doc;
  doc["scanning"] = false;
  JsonArray arr = doc["networks"].to<JsonArray>();

  const int MAX_UNIQUE = 16;
  String bestSsid[MAX_UNIQUE];
  int32_t bestRssi[MAX_UNIQUE];
  bool bestOpen[MAX_UNIQUE];
  int uniqueCnt = 0;

  for (int i = 0; i < st; i++) {
    String ss = WiFi.SSID(i);
    if (ss.length() == 0 || ss == AP_SSID) continue;
    int32_t rs = WiFi.RSSI(i);
    bool op = (WiFi.encryptionType(i) == WIFI_AUTH_OPEN);
    int found = -1;
    for (int k = 0; k < uniqueCnt; k++) {
      if (bestSsid[k] == ss) { found = k; break; }
    }
    if (found >= 0) {
      if (rs > bestRssi[found]) {
        bestRssi[found] = rs;
        bestOpen[found] = op;
      }
    } else if (uniqueCnt < MAX_UNIQUE) {
      bestSsid[uniqueCnt] = ss;
      bestRssi[uniqueCnt] = rs;
      bestOpen[uniqueCnt] = op;
      uniqueCnt++;
    }
  }
  WiFi.scanDelete();

  // Sort strongest signal first
  for (int a = 0; a < uniqueCnt; a++) {
    for (int b = a + 1; b < uniqueCnt; b++) {
      if (bestRssi[b] > bestRssi[a]) {
        String ts = bestSsid[a]; bestSsid[a] = bestSsid[b]; bestSsid[b] = ts;
        int32_t tr = bestRssi[a]; bestRssi[a] = bestRssi[b]; bestRssi[b] = tr;
        bool to = bestOpen[a]; bestOpen[a] = bestOpen[b]; bestOpen[b] = to;
      }
    }
  }

  for (int i = 0; i < uniqueCnt; i++) {
    JsonObject o = arr.add<JsonObject>();
    o["ssid"] = bestSsid[i];
    o["rssi"] = bestRssi[i];
    o["open"] = bestOpen[i];
  }

  String out;
  serializeJson(doc, out);
  server.send(200, "application/json", out);
}

void handleSetWifi() {
  String s = server.arg("ssid"); s.trim();
  String p = server.arg("pass");
  String u = server.arg("url");  u.trim();

  prefs.begin("rfid_gate", false);
  prefs.putString("ssid", s);
  prefs.putString("pass", p);
  if (u.startsWith("http://") || u.startsWith("https://")) {
    prefs.putString("url", u);
  }
  prefs.end();

  staSsid = s;
  staPass = p;
  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(200)) == pdTRUE) {
    if (u.startsWith("http://") || u.startsWith("https://")) scanApiUrl = u;
    xSemaphoreGive(syncMutex);
  }

  WiFi.mode(WIFI_AP_STA);
  if (staSsid.length() > 0) {
    WiFi.begin(staSsid.c_str(), staPass.length() > 0 ? staPass.c_str() : nullptr);
    lastStaAttemptMs = millis();
    server.send(200, "text/plain", "Saved! Connecting to " + staSsid + "...");
  } else {
    WiFi.disconnect(false);
    server.send(200, "text/plain", "Saved URL.");
  }
}

void handleForgetWifi() {
  prefs.begin("rfid_gate", false);
  prefs.putString("ssid", "");
  prefs.putString("pass", "");
  prefs.end();
  staSsid = "";
  staPass = "";
  WiFi.disconnect(false);
  server.send(200, "text/plain", "Saved Wi-Fi forgotten. Scanner ready.");
}

// Triggered by NodeMCU immediately when a card is scanned -> queues Core-0 HTTPS POST
void handleScanCard() {
  String uid = server.arg("uid");
  String data = server.arg("data");
  bool isAbuse = (server.arg("abuse") == "1");

  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(300)) == pdTRUE) {
    cleanAsciiField(uid.c_str(), queuedScanUid, sizeof(queuedScanUid));
    cleanAsciiField(data.c_str(), queuedScanData, sizeof(queuedScanData));
    queuedScanAbuse = isAbuse;
    scanJobPending = true;
    if (isAbuse) {
      cleanAsciiField("MULTI_SCAN", queuedPhotoEvent, sizeof(queuedPhotoEvent));
      cleanAsciiField(uid.c_str(), queuedPhotoUid, sizeof(queuedPhotoUid));
      cleanAsciiField(data.c_str(), queuedPhotoData, sizeof(queuedPhotoData));
      cleanAsciiField("Multi-scan card abuse", queuedPhotoReason, sizeof(queuedPhotoReason));
      photoJobPending = true;
    }
    xSemaphoreGive(syncMutex);
  }

  if (isAbuse) {
    captureShotVgaLocked();
  }
  if (workerSem) xSemaphoreGive(workerSem);
  server.send(200, "text/plain", "queued");
}

void handleFace() {
  if (server.hasArg("m")) faceMode = constrain(server.arg("m").toInt(), 0, 2);
  if (server.hasArg("g")) {
    faceGroup = constrain(server.arg("g").toInt(), 0, 4);
    prefs.begin("rfid_gate", false);
    prefs.putUChar("face_grp", faceGroup);
    prefs.end();
  }
  if (server.hasArg("a")) {
    faceAnimId = constrain(server.arg("a").toInt(), 1, 10);
    faceAnimSeq++;
  }
  server.send(200, "text/plain", "Sent to robot face");
}

// NodeMCU polls this ~6-7x/sec for instant animated robot eyes + submit toast sync!
// Reply format:
//   <A/N><cam><radar><wire>|<state>|<movDist>|<movE>|<statDist>|<statE>|<detDist>|<subSeq>|<subOk>|<subStatus>|<subStudent>|<subTime>|<testMode>|<faceMode>|<animSeq>|<animId>|<group>
void handleNode() {
  cleanCopy(server.arg("ver"), nodeVer, sizeof(nodeVer));
  cleanCopy(server.arg("uid"), nodeUid, sizeof(nodeUid));
  nodeScans = server.arg("scans").toInt();
  nodeSent  = server.arg("sent").toInt();
  uint32_t up = server.arg("up").toInt();
  if (up + 2 < nodeUp) {
    wireSeen = false; // NodeMCU restarted: verify wire again
  }
  if (!wireSeen && digitalRead(ALERT_PIN) == HIGH) {
    wireSeen = true; // Level fallback if D8 rose right before attachInterrupt()
  }
  nodeUp = up;
  nodeLastMs = millis();
  nodeSeen = true;

  char r[192];
  uint32_t sSeq = 0;
  uint8_t  sOk  = 0;
  char sStat[24] = "READY";
  char sStud[28] = "";
  char sTm[16]   = "";
  bool sTest     = false;

  if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
    sSeq  = subSeq;
    sOk   = subOk;
    sTest = backendTestMode;
    strncpy(sStat, subStatus, sizeof(sStat) - 1);
    strncpy(sStud, subStudent, sizeof(sStud) - 1);
    strncpy(sTm, subTime, sizeof(sTm) - 1);
    xSemaphoreGive(syncMutex);
  }

  snprintf(r, sizeof(r), "%c%c%c%c|%u|%u|%u|%u|%u|%u|%lu|%u|%s|%s|%s|%d|%u|%lu|%u|%u",
           pendingAlert ? 'A' : 'N',
           camOk ? '1' : '0',
           radarOk() ? '1' : '0',
           wireSeen ? '1' : '0',
           (unsigned)state,
           (unsigned)movDist,
           (unsigned)movEnergy,
           (unsigned)statDist,
           (unsigned)statEnergy,
           (unsigned)detDist,
           (unsigned long)sSeq,
           (unsigned)sOk,
           sStat,
           sStud,
           sTm,
           sTest ? 1 : 0,
           (unsigned)faceMode,
           (unsigned long)faceAnimSeq,
           (unsigned)faceAnimId,
           (unsigned)faceGroup);

  pendingAlert = false;
  server.send(200, "text/plain", r);
}

// ------------------------------------------------------------------------------
// SETUP & LOOP
// ------------------------------------------------------------------------------
void setup() {
  bootMs = millis();
  Serial.begin(115200);
  // Active internal pull-down keeps IO21 firmly LOW during boot and never floats if unplugged
  pinMode(ALERT_PIN, INPUT_PULLDOWN);
  attachInterrupt(digitalPinToInterrupt(ALERT_PIN), onAlert, RISING);

  radar.setRxBufferSize(1024);
  radar.begin(256000, SERIAL_8N1, RADAR_RX, RADAR_TX);

  syncMutex = xSemaphoreCreateMutex();
  camMutex  = xSemaphoreCreateMutex();
  workerSem = xSemaphoreCreateBinary();

  prefs.begin("rfid_gate", false);
  staSsid     = prefs.getString("ssid", "");
  staPass     = prefs.getString("pass", "");
  scanApiUrl  = prefs.getString("url", DEFAULT_SCAN_URL);
  liveResMode = prefs.getUChar("cam_res", 1);
  faceGroup   = constrain(prefs.getUChar("face_grp", 0), 0, 4);
  camFlip     = prefs.getBool("cam_flip", false);
  prefs.end();
  if (liveResMode > 2) liveResMode = 1;

  // Start the SoftAP immediately BEFORE camera init so NodeMCU connects without waiting!
  WiFi.persistent(false);
  WiFi.setSleep(false);
  WiFi.setAutoReconnect(false); // nonstop retries disturb our own hotspot; loop() retries every 60s
  WiFi.mode(WIFI_AP_STA);
  WiFi.softAPConfig(IPAddress(192, 168, 4, 1), IPAddress(192, 168, 4, 1), IPAddress(255, 255, 255, 0));
  WiFi.softAP(AP_SSID, AP_PASS, 1, 0, 4);

  if (psramFound()) {
    shotBuf = (uint8_t*)ps_malloc(SHOT_MAX);
    shotCap = shotBuf ? SHOT_MAX : 0;
  }
  if (!shotBuf) {
    shotBuf = (uint8_t*)malloc(65000);
    shotCap = shotBuf ? 65000 : 0;
  }

  esp_err_t err = initCamera();
  camErr = (int)err;
  camOk = (err == ESP_OK);
  if (camOk) {
    sensor_t* s = esp_camera_sensor_get();
    framesize_t target = desiredLiveFrameSize();
    applyCameraTuning(s, target, (target == FRAMESIZE_SVGA) ? 12 : 10);
    dropFrames(3);
  }

  // 16 KB stack so mbedTLS HTTPS handshake to college website never overflows
  xTaskCreatePinnedToCore(workerTask, "GateNetWorker", 16384, nullptr, 1, &workerTaskHandle, 0);

  // Defer router STA scan slightly until NodeMCU finishes initial SoftAP association + self-test
  if (staSsid.length() > 0) {
    bootStaPending = true;
    lastStaAttemptMs = millis();
  }

  server.enableCORS(true);
  server.on("/", handleRoot);
  server.on("/status", handleStatus);
  server.on("/photo", handlePhoto);
  server.on("/capture", handleCapture);
  server.on("/shot", handleShot);
  server.on("/cam-opt", handleCamOpt);
  server.on("/reset", handleReset);
  server.on("/sendalert", handleSendAlert);
  server.on("/scan-wifi", handleScanWifi);
  server.on("/set-wifi", HTTP_POST, handleSetWifi);
  server.on("/forget-wifi", HTTP_POST, handleForgetWifi);
  server.on("/scan-card", handleScanCard);
  server.on("/nodemcu", handleNode);
  server.on("/face", handleFace);
  server.begin();
}

void loop() {
  pollRadar();
  server.handleClient();

  if (bootStaPending && (millis() - bootMs >= 3500UL)) {
    bootStaPending = false;
    if (staSsid.length() > 0) {
      WiFi.begin(staSsid.c_str(), staPass.length() > 0 ? staPass.c_str() : nullptr);
      lastStaAttemptMs = millis();
    }
  }

  // If hardware alert pulse arrived on IO21, capture high-res shot & queue upload on Core 0
  if (alertPhotoFlag) {
    alertPhotoFlag = false;
    captureShotVgaLocked();
    if (syncMutex && xSemaphoreTake(syncMutex, pdMS_TO_TICKS(200)) == pdTRUE) {
      cleanAsciiField("ALERT_PULSE", queuedPhotoEvent, sizeof(queuedPhotoEvent));
      cleanAsciiField(nodeUid, queuedPhotoUid, sizeof(queuedPhotoUid));
      queuedPhotoData[0] = '\0';
      cleanAsciiField("Hardware IO21 alert pulse", queuedPhotoReason, sizeof(queuedPhotoReason));
      photoJobPending = true;
      xSemaphoreGive(syncMutex);
    }
    if (workerSem) xSemaphoreGive(workerSem);
  }

  // Gentle auto-reconnect backoff (every 60s) when disconnected and not scanning
  if (!bootStaPending && staSsid.length() > 0 && WiFi.status() != WL_CONNECTED && !wifiScanActive && (millis() - lastStaAttemptMs >= STA_RETRY_MS)) {
    lastStaAttemptMs = millis();
    WiFi.begin(staSsid.c_str(), staPass.length() > 0 ? staPass.c_str() : nullptr);
  }
}
