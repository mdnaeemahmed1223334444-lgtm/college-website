#include <Arduino.h>
#include <SPI.h>
#include <Wire.h>
#include <math.h>
#include <MFRC522.h>
#include <U8g2lib.h>
#include <ESP8266WiFi.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClient.h>
#include <FluxGarage_RoboEyes.h> // Library Manager: "FluxGarage RoboEyes" (+ "Adafruit GFX Library")

// ==============================================================================
// HRMDC SMART RFID GATE — BOARD 1 (ESP8266 NodeMCU V3 CH340 + RC522 + SH1106)
// ==============================================================================
// Arduino IDE Settings:
//   - Board:     NodeMCU 1.0 (ESP-12E Module)
//   - Libraries: U8g2 by oliver, MFRC522 by GithubCommunity
//
// Exact Wiring (No Vibration Sensor, D4 & A0 Unused):
//   - 1.3" SH1106 OLED (3.3V): SCL -> D1, SDA -> D2
//   - MF RC522 RFID    (3.3V): SDA -> D3, RST -> D0, SCK -> D5, MISO -> D6, MOSI -> D7
//   - Alert Link OUT        : D8 -> 1kOhm -> ESP32-S3 IO21 (+ 10kOhm PD) + Shared GND
// ==============================================================================

const char* WIFI_SSID = "RFID-Gate-Test";
const char* WIFI_PASS = "12345678";
const char* GATE_HOST = "192.168.4.1";

// RC522 pins
const int SS_PIN  = D3;
const int RST_PIN = D0;
MFRC522 mfrc522(SS_PIN, RST_PIN);
MFRC522::MIFARE_Key defaultKey;
const byte TARGET_DATA_BLOCK = 4;

// Alert output (link to the ESP32-S3 IO21)
const int ALERT_OUT_PIN = D8;
const unsigned long ALERT_MS = 300;
bool alertActive = false;
unsigned long alertStart = 0;
unsigned long alertsSent = 0;
unsigned long lastSelfTest = 0;

// SH1106 OLED, hardware I2C (SDA = D2, SCL = D1)
U8G2_SH1106_128X64_NONAME_F_HW_I2C u8g2(U8G2_R0, U8X8_PIN_NONE);

// Non-blocking TCP client for 30 FPS OLED animations without HTTP blocking stalls
WiFiClient gateClient;
const IPAddress GATE_IP(192, 168, 4, 1);

// Scan & Submit Banner State (overlays cleanly WITHOUT removing the robot face!)
unsigned long scanCount = 0;
String lastUid = "none yet";
String lastCardData = "";
unsigned long lastDetectMs = 0;

enum SubmitBannerMode : uint8_t {
  SUB_IDLE = 0,
  SUB_SENDING,
  SUB_OK,
  SUB_DUP,
  SUB_WARN
};
SubmitBannerMode subBannerMode = SUB_IDLE;
unsigned long subBannerUntilMs = 0;
unsigned long subSendingStartMs = 0;
uint32_t lastHandledSubSeq = 0;
uint32_t latestGateSeq = 0;
uint32_t scanStartSeq = 0;
String bannerTopTxt = "";
String bannerBotTxt = "";
bool backendTestMode = false;

// Multi-scan abuse detector (pulses D8 -> IO21 when same card tapped >= 3x in 15s)
struct ScanStamp {
  char uid[20];
  unsigned long ms;
};
const uint8_t HIST_CAP = 8;
ScanStamp scanHist[HIST_CAP];
uint8_t histIdx = 0;
unsigned long lastAbuseAlertMs = 0;

// System Health Flags
byte readerVersion = 0;
unsigned long lastVersionCheck = 0;
unsigned long lastDraw = 0;
unsigned long lastReport = 0;
unsigned long lastWifiTry = 0;

bool linkOk    = false;
int  failCount = 3;
bool camFlag   = false;
bool radarFlag = false;
bool wireFlag  = false;
uint8_t lastSig = 255;

// Live HLK-LD2410C Radar Data (synced from ESP32-S3)
uint8_t  radarState      = 0;
uint16_t radarMovDist    = 0;
uint8_t  radarMovEnergy  = 0;
uint16_t radarStatDist   = 0;
uint8_t  radarStatEnergy = 0;
uint16_t radarDetDist    = 0;

// ------------------------------------------------------------------------------
// ROBOEYES FACE (FluxGarage) — driven by HLK-LD2410C distance
// ------------------------------------------------------------------------------
// Fast native C integer drawing adapter for FluxGarage_RoboEyes on U8g2 (zero sqrtf lag!)
struct EyeCanvas {
  void clearDisplay() {}
  void display() {}

  void fillRoundRect(int x, int y, int w, int h, int r, uint8_t color) {
    if (w <= 0 || h <= 0) return;
    r = max(0, min(r, min(w, h) / 2));
    u8g2.setDrawColor(color);
    if (r <= 1) {
      u8g2.drawBox((u8g2_int_t)x, (u8g2_int_t)y, (u8g2_uint_t)w, (u8g2_uint_t)h);
    } else {
      u8g2.drawRBox((u8g2_int_t)x, (u8g2_int_t)y, (u8g2_uint_t)w, (u8g2_uint_t)h, (u8g2_uint_t)r);
    }
    u8g2.setDrawColor(1);
  }

  void fillTriangle(int x0, int y0, int x1, int y1, int x2, int y2, uint8_t color) {
    u8g2.setDrawColor(color);
    u8g2.drawTriangle((u8g2_int_t)x0, (u8g2_int_t)y0, (u8g2_int_t)x1, (u8g2_int_t)y1, (u8g2_int_t)x2, (u8g2_int_t)y2);
    u8g2.setDrawColor(1);
  }
};

EyeCanvas eyeCanvas;
RoboEyes<EyeCanvas> eyes(eyeCanvas);

// Distances (change these to suit your desk)
const uint16_t WAKE_CM       = 150; // Wake up when a person is this near
const uint16_t CLOSE_CM      = 50;  // Wide "surprised" eyes
const uint16_t HYST_CM       = 30;  // Stops flickering at the boundaries
const uint8_t  MIN_ENERGY    = 20;

// Timings
const unsigned long WAKE_CONFIRM_MS = 300;  // Person must be near this long
const unsigned long AWAY_MS         = 5000; // Person gone this long -> get sleepy
const unsigned long DROWSY_MS       = 6000; // Length of falling-asleep animation
const unsigned long WAKING_MS       = 1600; // Length of wake-up animation

const int EYE_SIZE  = 34;
const int EYE_SPACE = 12;

enum RobotFaceState : uint8_t {
  FACE_SLEEPING = 0,
  FACE_WAKING,
  FACE_AWAKE,
  FACE_DROWSY
};
RobotFaceState faceState = FACE_SLEEPING;
unsigned long stateSince = 0;

bool personNear  = false;
bool personClose = false;
unsigned long nearSince = 0;
unsigned long lastNearMs = 0;
SubmitBannerMode prevBannerMode = SUB_IDLE;
unsigned long resultStartMs = 0;

// Animation numbers (must match the buttons on the 192.168.4.1 page)
enum FaceAnim : uint8_t {
  AN_NONE = 0, AN_HAPPY, AN_LAUGH, AN_LOVE, AN_WINK, AN_SURPRISED,
  AN_CONFUSED, AN_LOOK, AN_ANGRY, AN_SLEEPY, AN_SPARKLE
};
uint8_t  webMode     = 0; // 0 = auto (radar), 1 = always awake, 2 = always asleep
uint32_t lastAnimSeq = 0;
uint8_t  animGroup   = 0; // chosen on the web page
bool     animSeqSeen = false;

uint8_t anim = AN_NONE;          // animation playing now
unsigned long animStart = 0, animLen = 0;
unsigned long nextIdleAnimMs = 0;
uint8_t lastIdleAnim = AN_NONE;
uint8_t successAnim = AN_HAPPY;  // random one after each successful submit
unsigned long nextBlinkMs = 2000, blinkUntilMs = 0;

void playAnim(uint8_t id, unsigned long len) {
  anim = id;
  animStart = millis();
  animLen = len;
}

// Random pick from a list, never the same as last time
uint8_t pickAnim(const uint8_t* list, uint8_t count, uint8_t last) {
  uint8_t a;
  do { a = list[random(count)]; } while (a == last);
  return a;
}

// ------------------------------------------------------------------------------
// HARDWARE & RFID HELPERS
// ------------------------------------------------------------------------------
String versionText() {
  char buf[8];
  snprintf(buf, sizeof(buf), "0x%02X", readerVersion);
  return String(buf);
}

bool versionOk() {
  return readerVersion != 0x00 && readerVersion != 0xFF;
}

void checkReader() {
  readerVersion = mfrc522.PCD_ReadRegister(MFRC522::VersionReg);
  if (!versionOk()) {
    mfrc522.PCD_Init();
  }
}

String uidToString() {
  String s = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (i > 0) s += " ";
    if (mfrc522.uid.uidByte[i] < 0x10) s += "0";
    s += String(mfrc522.uid.uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

String parseBlockAscii(const byte* buf, byte len) {
  char clean[17];
  size_t pos = 0;
  for (byte i = 0; i < len && pos < 16; i++) {
    if (buf[i] >= 32 && buf[i] <= 126) clean[pos++] = (char)buf[i];
  }
  clean[pos] = '\0';
  String r(clean);
  r.trim();
  return r;
}

String readOptionalCardData() {
  byte buffer[18];
  byte byteCount = sizeof(buffer);
  // NTAG / MIFARE Ultralight (SAK 0x00)
  if (mfrc522.uid.sak == 0x00) {
    if (mfrc522.MIFARE_Read(4, buffer, &byteCount) == MFRC522::STATUS_OK) {
      return parseBlockAscii(buffer, 16);
    }
    return "";
  }
  // MIFARE Classic Sector 1 Block 4
  if (mfrc522.uid.sak == 0x08 || mfrc522.uid.sak == 0x18 || mfrc522.uid.sak == 0x09) {
    byte trailer = 7;
    if (mfrc522.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, trailer, &defaultKey, &(mfrc522.uid)) == MFRC522::STATUS_OK) {
      byteCount = sizeof(buffer);
      if (mfrc522.MIFARE_Read(TARGET_DATA_BLOCK, buffer, &byteCount) == MFRC522::STATUS_OK) {
        return parseBlockAscii(buffer, 16);
      }
    }
  }
  return "";
}

String urlEncode(const String& s) {
  String out = "";
  const char hex[] = "0123456789ABCDEF";
  for (size_t i = 0; i < s.length(); i++) {
    char c = s[i];
    if (isalnum((unsigned char)c) || c == '-' || c == '_' || c == '.') {
      out += c;
    } else if (c == ' ') {
      out += "%20";
    } else {
      out += '%';
      out += hex[(c >> 4) & 0x0F];
      out += hex[c & 0x0F];
    }
  }
  return out;
}

bool allOk() {
  return linkOk && versionOk() && camFlag && radarFlag && wireFlag;
}

const char* okTxt(bool b) {
  return b ? "OK" : "--";
}

// ------------------------------------------------------------------------------
// NON-BLOCKING D8 -> IO21 PULSE
// ------------------------------------------------------------------------------
void startAlert(bool countIt) {
  if (!alertActive) {
    alertActive = true;
    alertStart = millis();
    if (countIt) alertsSent++;
    digitalWrite(ALERT_OUT_PIN, HIGH);
  }
}

void serviceAlert() {
  if (alertActive && (millis() - alertStart >= ALERT_MS)) {
    digitalWrite(ALERT_OUT_PIN, LOW);
    alertActive = false;
  }
}

bool recordAndCheckAbuse(const String& uid) {
  if (backendTestMode) return false;
  unsigned long now = millis();
  strncpy(scanHist[histIdx].uid, uid.c_str(), sizeof(scanHist[histIdx].uid) - 1);
  scanHist[histIdx].uid[sizeof(scanHist[histIdx].uid) - 1] = '\0';
  scanHist[histIdx].ms = now;
  histIdx = (uint8_t)((histIdx + 1) % HIST_CAP);

  uint8_t sameIn15s = 0;
  for (uint8_t i = 0; i < HIST_CAP; i++) {
    if (scanHist[i].ms > 0 && (now - scanHist[i].ms <= 15000UL) && uid.equals(scanHist[i].uid)) {
      sameIn15s++;
    }
  }
  if (sameIn15s >= 3 && (lastAbuseAlertMs == 0 || now - lastAbuseAlertMs > 12000UL)) {
    lastAbuseAlertMs = now;
    startAlert(true); // Pulse D8 -> ESP32-S3 IO21 for security photo!
    return true;
  }
  return false;
}

// ------------------------------------------------------------------------------
// ROBOT EYE STATE MACHINE (DRIVEN BY HLK-LD2410C)
// ------------------------------------------------------------------------------
void setFaceState(uint8_t s, unsigned long now) {
  faceState = (RobotFaceState)s;
  stateSince = now;
}

// Nearest valid radar target in cm (0xFFFF = nobody)
uint16_t nearestPersonCm() {
  uint16_t cm = 0xFFFF;
  if (!linkOk || !radarFlag) return cm;
  if ((radarState & 0x01) && radarMovEnergy >= MIN_ENERGY && radarMovDist > 0) cm = radarMovDist;
  if ((radarState & 0x02) && radarStatEnergy >= MIN_ENERGY && radarStatDist > 0 && radarStatDist < cm) cm = radarStatDist;
  if (cm == 0xFFFF && radarState != 0 && radarDetDist > 0) cm = radarDetDist;
  return cm;
}

void updateRobotEyesState(unsigned long now) {
  uint16_t cm = nearestPersonCm();

  bool nearNow = cm <= (personNear ? WAKE_CM + HYST_CM : WAKE_CM);
  if (nearNow) {
    if (!personNear) { personNear = true; nearSince = now; }
    lastNearMs = now;
  } else if (personNear && now - lastNearMs > 1000) {
    personNear = false;
  }
  personClose = cm <= (personClose ? CLOSE_CM + HYST_CM : CLOSE_CM);

  // A card tap always means someone is here
  if (subBannerMode != SUB_IDLE) {
    lastNearMs = now;
    if (faceState != FACE_AWAKE) setFaceState(FACE_AWAKE, now);
    return;
  }

  if (webMode == 1) {
    if (faceState != FACE_AWAKE) setFaceState(FACE_AWAKE, now);
    return;
  }
  if (webMode == 2) {
    if (faceState != FACE_SLEEPING) setFaceState(FACE_SLEEPING, now);
    return;
  }

  switch (faceState) {
    case FACE_SLEEPING:
      if (personNear && now - nearSince >= WAKE_CONFIRM_MS) setFaceState(FACE_WAKING, now);
      break;
    case FACE_WAKING:
      if (now - stateSince >= WAKING_MS) setFaceState(FACE_AWAKE, now);
      break;
    case FACE_AWAKE:
      if (!personNear && now - lastNearMs >= AWAY_MS) setFaceState(FACE_DROWSY, now);
      break;
    case FACE_DROWSY:
      if (personNear) setFaceState(FACE_AWAKE, now);
      else if (now - stateSince >= DROWSY_MS) setFaceState(FACE_SLEEPING, now);
      break;
  }
}

// ------------------------------------------------------------------------------
// ROBOEYES ANIMATION
// ------------------------------------------------------------------------------
// Set eye openness directly (used for sleeping / waking / drowsy)
void holdEyes(int height) {
  eyes.eyeL_open = 0;
  eyes.eyeR_open = 0;
  eyes.eyeLheightNext = height;
  eyes.eyeRheightNext = height;
}

// Move both eyes, as an offset from the screen centre
void lookAt(int dx, int dy) {
  int width = eyes.eyeLwidthDefault * 2 + EYE_SPACE;
  eyes.eyeLxNext = (128 - width) / 2 + dx;
  eyes.eyeLyNext = (64 - eyes.eyeLheightDefault) / 2 + dy;
}

void openEyes(int size) {
  eyes.setWidth(size, size);
  eyes.setHeight(size, size);
  eyes.open();
}

void drawHeart(int cx, int cy, int s) {
  u8g2.drawDisc(cx - s, cy - s / 2, s);
  u8g2.drawDisc(cx + s, cy - s / 2, s);
  u8g2.drawTriangle(cx - 2 * s, cy - s / 2 + 1, cx + 2 * s, cy - s / 2 + 1, cx, cy + 2 * s);
}

void drawSparkle(int cx, int cy, int r) {
  u8g2.drawTriangle(cx - r, cy, cx, cy - 5, cx + r, cy);
  u8g2.drawTriangle(cx - r, cy, cx, cy + 5, cx + r, cy);
  u8g2.drawTriangle(cx, cy - r, cx - 5, cy, cx, cy + r);
  u8g2.drawTriangle(cx, cy - r, cx + 5, cy, cx, cy + r);
}

// Draws one named animation; t = ms since it started
void drawAnim(uint8_t id, unsigned long t) {
  if (id == AN_LOVE || id == AN_SPARKLE) { // custom shapes, not part of RoboEyes
    u8g2.setDrawColor(1);
    bool beat = (t / 250) % 2;
    if (id == AN_LOVE) {
      drawHeart(38, 30, beat ? 9 : 7);
      drawHeart(90, 30, beat ? 9 : 7);
    } else {
      drawSparkle(38, 32, beat ? 17 : 12);
      drawSparkle(90, 32, beat ? 12 : 17);
    }
    return;
  }

  int size = EYE_SIZE, dx = 0, dy = 0;
  unsigned char mood = DEFAULT;
  if (id == AN_SURPRISED) size = EYE_SIZE + 8;
  openEyes(size);

  switch (id) {
    case AN_HAPPY:    mood = HAPPY; dy = (int)(3.0f * sinf((float)t / 110.0f)); break;
    case AN_LAUGH:    mood = HAPPY; if (!eyes.laugh) eyes.anim_laugh(); break;
    case AN_CONFUSED: if ((t % 1000) < 100) eyes.anim_confused(); break;
    case AN_ANGRY:    mood = ANGRY; break;
    case AN_SLEEPY:   mood = TIRED; holdEyes(14); dy = 5; break;
    case AN_LOOK:     dx = (int)(20.0f * sinf((float)t / 350.0f)); break;
    case AN_WINK:
      if ((t % 1100) < 450) { eyes.eyeR_open = 0; eyes.eyeRheightNext = 3; }
      break;
  }
  eyes.setMood(mood);
  lookAt(dx, dy);
  eyes.drawEyes();
  u8g2.setDrawColor(1);
}

void drawAnimatedRobotFace(unsigned long now) {
  unsigned long t = now - stateSince;

  if (anim != AN_NONE && now - animStart >= animLen) anim = AN_NONE;
  if (anim != AN_NONE && subBannerMode == SUB_IDLE) {
    drawAnim(anim, now - animStart);
    return;
  }

  unsigned char mood = DEFAULT;
  bool canBlink = false;
  int dx = 0, dy = 0;

  if (subBannerMode == SUB_SENDING) {          // Watching the upload
    openEyes(EYE_SIZE);
    dx = (int)(14.0f * sinf((float)now / 250.0f));
  } else {
    switch (faceState) {
      case FACE_SLEEPING: {                    // Closed eyes, slow breathing
        float breath = sinf((float)now / 900.0f);
        holdEyes(4 + (breath > 0.3f ? 1 : 0));
        dy = 4 + (int)(2.0f * breath);
        break;
      }
      case FACE_WAKING:                        // Peek, close, then open
        if (t < 600)      { holdEyes(12); mood = TIRED; }
        else if (t < 950) { holdEyes(4); }
        else              { openEyes(EYE_SIZE); }
        break;

      case FACE_AWAKE: {
        openEyes(personClose ? EYE_SIZE + 4 : EYE_SIZE);
        canBlink = true;
        if (t < 2000) {
          mood = HAPPY;                        // Short greeting after waking
          nextIdleAnimMs = now + 5000;
        } else if ((long)(now - nextIdleAnimMs) >= 0) {
          // One row per group, same order as the web page buttons (0 ends a row)
          static const uint8_t GROUPS[][6] = {
            { AN_HAPPY, AN_LAUGH, AN_WINK, AN_LOOK, AN_LOVE, 0 },  // 0 Mixed
            { AN_HAPPY, AN_LAUGH, 0 },                             // 1 Happy
            { AN_LOVE, AN_WINK, AN_SPARKLE, 0 },                   // 2 Cute
            { AN_LOOK, AN_SURPRISED, AN_CONFUSED, 0 },             // 3 Curious
            { AN_ANGRY, AN_CONFUSED, AN_SLEEPY, 0 }                // 4 Grumpy
          };
          uint8_t count = 0;
          while (GROUPS[animGroup][count]) count++;
          lastIdleAnim = pickAnim(GROUPS[animGroup], count, lastIdleAnim);
          playAnim(lastIdleAnim, 2200);
          nextIdleAnimMs = now + 2200 + random(4000, 7000); // calm gap between animations
        }
        break;
      }
      case FACE_DROWSY: {                      // Heavy lids, two nods, asleep
        mood = TIRED;
        int h = EYE_SIZE - (int)((EYE_SIZE - 6) * min(t, DROWSY_MS) / DROWSY_MS);
        bool nod = (t > 2000 && t < 2600) || (t > 4200 && t < 5000);
        if (nod) { h = 5; dy = 8; }
        holdEyes(h);
        break;
      }
    }
  }

  // Blink: close the eyes for a few frames
  if (canBlink) {
    if ((long)(now - nextBlinkMs) >= 0) {
      blinkUntilMs = now + 140;
      nextBlinkMs = now + random(2500, 5000);
    }
    if ((long)(blinkUntilMs - now) > 0) holdEyes(1);
  }

  eyes.setMood(mood);
  lookAt(dx, dy);
  eyes.drawEyes();
  u8g2.setDrawColor(1);
}

void drawCentered(const char* txt, int y, const uint8_t* font) {
  u8g2.setFont(font);
  int x = (128 - u8g2.getStrWidth(txt)) / 2;
  u8g2.drawStr(x < 0 ? 0 : x, y, txt);
}

// Full-screen result so the user knows clearly what happened
void drawResultScreen() {
  u8g2.setDrawColor(1);
  u8g2.drawDisc(64, 13, 13);
  u8g2.setDrawColor(0);
  if (subBannerMode == SUB_OK) {          // tick
    for (int i = 0; i < 3; i++) {
      u8g2.drawLine(57, 12 + i, 62, 17 + i);
      u8g2.drawLine(62, 17 + i, 72, 7 + i);
    }
  } else if (subBannerMode == SUB_DUP) {  // !
    u8g2.drawBox(62, 5, 4, 11);
    u8g2.drawBox(62, 18, 4, 4);
  } else {                                // cross
    for (int i = -1; i <= 1; i++) {
      u8g2.drawLine(58 + i, 7, 70 + i, 19);
      u8g2.drawLine(70 + i, 7, 58 + i, 19);
    }
  }
  u8g2.setDrawColor(1);

  const char* title = (subBannerMode == SUB_OK) ? "SUCCESSFUL" :
                      (subBannerMode == SUB_DUP) ? "ALREADY IN" : "NOT CONFIRMED";
  drawCentered(title, 42, u8g2_font_helvB10_tr);

  if (subBannerMode == SUB_WARN) drawCentered(bannerTopTxt.c_str(), 53, u8g2_font_5x7_tr);
  else if (bannerTopTxt.endsWith(")")) drawCentered(bannerTopTxt.endsWith("(LATE)") ? "LATE" : "EXIT", 53, u8g2_font_5x7_tr);
  drawCentered(bannerBotTxt.c_str(), 63, u8g2_font_5x7_tr);
}

void drawProblems() {
  char line[32];
  u8g2.setDrawColor(1);
  u8g2.setFont(u8g2_font_6x12_tr);
  snprintf(line, sizeof(line), "WiFi link: %s", okTxt(linkOk));
  u8g2.drawStr(0, 10, line);
  snprintf(line, sizeof(line), "RFID reader: %s", versionOk() ? "OK" : "FAULT");
  u8g2.drawStr(0, 23, line);
  snprintf(line, sizeof(line), "Camera: %s", okTxt(linkOk && camFlag));
  u8g2.drawStr(0, 36, line);
  snprintf(line, sizeof(line), "Radar: %s", okTxt(linkOk && radarFlag));
  u8g2.drawStr(0, 49, line);
  snprintf(line, sizeof(line), "Wire D8-IO21: %s", okTxt(linkOk && wireFlag));
  u8g2.drawStr(0, 62, line);
}

void drawScreen() {
  unsigned long now = millis();
  if (subBannerMode == SUB_SENDING && (now - subSendingStartMs >= 12000UL)) {
    subBannerMode = SUB_WARN;
    bannerTopTxt = "SUBMIT TIMEOUT";
    bannerBotTxt = "Check AP / Net";
    subBannerUntilMs = now + 3000UL;
  } else if (subBannerMode != SUB_IDLE && subBannerMode != SUB_SENDING && (long)(now - subBannerUntilMs) >= 0) {
    subBannerMode = SUB_IDLE;
  }

  bool showBanner = (subBannerMode != SUB_IDLE);

  u8g2.clearBuffer();
  u8g2.setDrawColor(1);

  if (!allOk() && !showBanner) {
    drawProblems();
    u8g2.sendBuffer();
    return;
  }

  if (subBannerMode != prevBannerMode) {
    prevBannerMode = subBannerMode;
    resultStartMs = now;
  }

  if (showBanner && subBannerMode != SUB_SENDING) {
    // Success: full-screen text first, then a random animation
    if (subBannerMode == SUB_OK && now - resultStartMs >= 2500) drawAnim(successAnim, now - resultStartMs - 2500);
    else drawResultScreen();
    u8g2.sendBuffer();
    return;
  }

  drawAnimatedRobotFace(now);

  if (showBanner) {
    // Top inverted status pill (e.g. "OK! PRESENT OK", "ALREADY IN", "SENDING...")
    u8g2.setDrawColor(1);
    u8g2.drawBox(0, 0, 128, 11);
    u8g2.setDrawColor(0);
    u8g2.setFont(u8g2_font_5x7_tr);
    String top = bannerTopTxt;
    if (subBannerMode == SUB_SENDING) {
      uint8_t dots = (uint8_t)((now / 250) % 4);
      for (uint8_t i = 0; i < dots; i++) top += ".";
    }
    int tx = (128 - u8g2.getStrWidth(top.c_str())) / 2;
    if (tx < 2) tx = 2;
    u8g2.drawStr(tx, 8, top.c_str());

    // Bottom student/time bar
    u8g2.setDrawColor(1);
    u8g2.drawHLine(0, 53, 128);
    int bx = (128 - u8g2.getStrWidth(bannerBotTxt.c_str())) / 2;
    if (bx < 2) bx = 2;
    u8g2.drawStr(bx, 62, bannerBotTxt.c_str());
  }

  u8g2.sendBuffer();
}

// ------------------------------------------------------------------------------
// ESP32-S3 GATE COMMUNICATION (WIFI + NON-BLOCKING /nodemcu + /scan-card)
// ------------------------------------------------------------------------------
bool pollActive = false;
unsigned long pollStartMs = 0;
String pollRxBuf = "";

void keepWifi() {
  if (WiFi.status() == WL_CONNECTED) return;
  linkOk = false;
  failCount = 3;
  if (pollActive) {
    gateClient.stop();
    pollActive = false;
  }
  if (millis() - lastWifiTry >= 7000) {
    lastWifiTry = millis();
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASS);
  }
}

void parseGateSyncReply(const String& body) {
  if (body.length() < 4) return;

  if (body[0] == 'A') startAlert(true);
  camFlag   = (body[1] == '1');
  radarFlag = (body[2] == '1');
  wireFlag  = (body[3] == '1');

  int p = body.indexOf('|');
  if (p < 0) return;

  // Split remaining pipe fields cleanly
  String fields[16];
  int fCount = 0;
  int start = p + 1;
  while (start <= (int)body.length() && fCount < 16) {
    int next = body.indexOf('|', start);
    if (next < 0) {
      fields[fCount++] = body.substring(start);
      break;
    }
    fields[fCount++] = body.substring(start, next);
    start = next + 1;
  }

  if (fCount >= 6) {
    radarState      = (uint8_t)fields[0].toInt();
    radarMovDist    = (uint16_t)fields[1].toInt();
    radarMovEnergy  = (uint8_t)fields[2].toInt();
    radarStatDist   = (uint16_t)fields[3].toInt();
    radarStatEnergy = (uint8_t)fields[4].toInt();
    radarDetDist    = (uint16_t)fields[5].toInt();
  }

  // Animation commands from the 192.168.4.1 page
  if (fCount >= 15) {
    webMode = (uint8_t)fields[12].toInt();
    uint32_t aSeq = (uint32_t)fields[13].toInt();
    if (animSeqSeen && aSeq != lastAnimSeq && aSeq > 0) playAnim((uint8_t)fields[14].toInt(), 4000);
    lastAnimSeq = aSeq;
    animSeqSeen = true;
  }

  if (fCount >= 16) {
    uint8_t g = (uint8_t)constrain(fields[15].toInt(), 0, 4);
    if (g != animGroup) {
      animGroup = g;
      nextIdleAnimMs = millis(); // show the new group straight away
    }
  }

  if (fCount >= 11) {
    uint32_t seq = (uint32_t)fields[6].toInt();
    uint8_t ok   = (uint8_t)fields[7].toInt();
    String sStat = fields[8];
    String sStud = fields[9];
    String sTime = fields[10];
    if (fCount >= 12) backendTestMode = (fields[11].toInt() != 0);
    latestGateSeq = seq;

    // Update OLED toast immediately when a new website submit result arrives!
    bool newResult = (seq > 0) && ((seq != lastHandledSubSeq) || (subBannerMode == SUB_SENDING && seq != scanStartSeq));
    if (newResult) {
      lastHandledSubSeq = seq;
      if (ok == 1) {
        subBannerMode = SUB_OK;
        bannerTopTxt = "SUCCESSFUL";
        if (sStat.startsWith("LATE")) bannerTopTxt += " (LATE)";
        if (sStat.startsWith("EXIT")) bannerTopTxt += " (EXIT)";
      } else if (ok == 2) {
        subBannerMode = SUB_DUP;
        bannerTopTxt = sStat;
      } else {
        subBannerMode = SUB_WARN;
        bannerTopTxt = sStat;
      }
      if (sStud.length() > 0 && sTime.length() > 0) {
        bannerBotTxt = sStud.substring(0, 12) + " " + sTime;
      } else if (sStud.length() > 0) {
        bannerBotTxt = sStud.substring(0, 21);
      } else {
        bannerBotTxt = lastUid.substring(0, 21);
      }
      subBannerUntilMs = millis() + 4500;
      prevBannerMode = SUB_IDLE; // restart the result screen timer
      anim = AN_NONE;
      if (ok == 1) {
        static const uint8_t OK_LIST[] = { AN_HAPPY, AN_LAUGH, AN_LOVE, AN_WINK, AN_SPARKLE };
        successAnim = pickAnim(OK_LIST, sizeof(OK_LIST), successAnim);
      }
    }
  }
}

void finishGatePoll(bool good, const String& body) {
  if (good && body.length() >= 4) {
    parseGateSyncReply(body);
    failCount = 0;
    bool wasLinked = linkOk;
    linkOk = true;
    // Immediately send first D8->IO21 verification pulse on connect, retry every 1.5s until confirmed
    if (!wireFlag && (!wasLinked || (millis() - lastSelfTest >= 1500))) {
      lastSelfTest = millis();
      startAlert(false);
    }
  } else {
    if (failCount < 10) failCount++;
    if (failCount >= 3) linkOk = false;
  }
}

void serviceGatePollAsync(unsigned long now) {
  if (WiFi.status() != WL_CONNECTED) {
    linkOk = false;
    return;
  }

  if (pollActive) {
    while (gateClient.available()) {
      char ch = (char)gateClient.read();
      if (pollRxBuf.length() < 380) pollRxBuf += ch;
    }

    bool done = (!gateClient.connected() && !gateClient.available());
    if (done || (now - pollStartMs >= 750UL)) {
      gateClient.stop();
      pollActive = false;
      int hdrEnd = pollRxBuf.indexOf("\r\n\r\n");
      if (hdrEnd >= 0) {
        String hdr = pollRxBuf.substring(0, hdrEnd);
        if (hdr.startsWith("HTTP/1.") && hdr.indexOf(" 200") > 0) {
          String body = pollRxBuf.substring(hdrEnd + 4);
          body.trim();
          finishGatePoll(body.length() >= 4, body);
          return;
        }
      }
      finishGatePoll(false, "");
    }
    return;
  }

  if (now - lastReport < 190UL) return;
  lastReport = now;

  String u = lastUid;
  u.replace(" ", "-");
  String path = String("/nodemcu?ver=") + versionText() +
                "&uid=" + u + "&scans=" + String(scanCount) +
                "&sent=" + String(alertsSent) +
                "&up=" + String(now / 1000);

  gateClient.setTimeout(250);
  if (!gateClient.connect(GATE_IP, 80)) {
    finishGatePoll(false, "");
    return;
  }
  gateClient.setNoDelay(true);
  gateClient.print(String("GET ") + path + " HTTP/1.0\r\nHost: " + GATE_HOST + "\r\nConnection: close\r\n\r\n");
  pollRxBuf = "";
  pollStartMs = now;
  pollActive = true;
}

bool sendCardToGate(const String& uid, const String& cardData, bool isAbuse) {
  if (WiFi.status() != WL_CONNECTED) {
    subBannerMode = SUB_WARN;
    bannerTopTxt = "CARD SCANNED (NO AP)";
    bannerBotTxt = uid.substring(0, 21);
    subBannerUntilMs = millis() + 3000;
    return false;
  }
  if (pollActive) {
    gateClient.stop();
    pollActive = false;
  }
  String cleanUid = uid;
  cleanUid.replace(" ", "");
  String url = String("http://") + GATE_HOST + "/scan-card?uid=" + urlEncode(cleanUid) +
               "&data=" + urlEncode(cardData) +
               "&abuse=" + (isAbuse ? "1" : "0");

  for (int attempt = 0; attempt < 2; attempt++) {
    WiFiClient scanCli;
    HTTPClient scanHttp;
    scanHttp.setReuse(false);
    scanHttp.setTimeout(1500);
    if (scanHttp.begin(scanCli, url)) {
      int code = scanHttp.GET();
      scanHttp.end();
      if (code == 200) {
        return true;
      }
    }
    delay(25);
  }

  subBannerMode = SUB_WARN;
  bannerTopTxt = "GATE LINK ERR";
  bannerBotTxt = "Retry Card Tap";
  subBannerUntilMs = millis() + 3000;
  return false;
}

// ------------------------------------------------------------------------------
// SETUP & MAIN LOOP
// ------------------------------------------------------------------------------
void setup() {
  pinMode(ALERT_OUT_PIN, OUTPUT);
  digitalWrite(ALERT_OUT_PIN, LOW);

  for (byte i = 0; i < 6; i++) defaultKey.keyByte[i] = 0xFF;

  Wire.begin();
  Wire.setClock(400000UL); // Crisp 400 kHz I2C for silky 30 FPS robot eye animation!
  u8g2.begin();
  eyes.begin(128, 64, 30);
  eyes.setBorderradius(8, 8);
  eyes.setSpacebetween(EYE_SPACE);
  drawScreen();

  SPI.begin();
  mfrc522.PCD_Init();
  delay(50);
  checkReader();

  WiFi.mode(WIFI_STA);
  WiFi.persistent(false);
  WiFi.setSleepMode(WIFI_NONE_SLEEP);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  lastWifiTry = millis();
}

void loop() {
  unsigned long now = millis();
  serviceAlert();
  keepWifi();

  // Non-blocking async telemetry poll (~5x/sec) so OLED animations stay silky-smooth at 30 FPS!
  serviceGatePollAsync(now);
  serviceAlert();

  if (now - lastVersionCheck > 2000) {
    lastVersionCheck = now;
    checkReader();
  }

  // RFID Card detection with 2000 ms double-scan fix + multi-scan abuse check
  // Checked every 80 ms: each check takes a while and would slow the animation
  static unsigned long lastCardPoll = 0;
  bool pollCard = millis() - lastCardPoll >= 80;
  if (pollCard) lastCardPoll = millis();
  if (pollCard && mfrc522.PICC_IsNewCardPresent() && mfrc522.PICC_ReadCardSerial()) {
    String uid = uidToString();
    now = millis();
    bool repeat = (uid == lastUid) && (now - lastDetectMs < 2000);
    lastDetectMs = now;

    if (!repeat) {
      String cData = readOptionalCardData();
      lastUid = uid;
      lastCardData = cData;
      scanCount++;

      bool abused = recordAndCheckAbuse(uid);

      // Show "SUBMITTING..." banner immediately while keeping the robot face active!
      scanStartSeq = latestGateSeq;
      subBannerMode = SUB_SENDING;
      subSendingStartMs = now;
      bannerTopTxt = abused ? "MULTI-SCAN ALERT!" : "SUBMITTING";
      bannerBotTxt = (cData.length() > 0) ? cData.substring(0, 21) : uid.substring(0, 21);
      subBannerUntilMs = now + 12000UL;

      mfrc522.PICC_HaltA();
      mfrc522.PCD_StopCrypto1();

      sendCardToGate(uid, cData, abused);
    } else {
      mfrc522.PICC_HaltA();
      mfrc522.PCD_StopCrypto1();
    }
  }

  uint8_t sig = (linkOk ? 1 : 0) | (versionOk() ? 2 : 0) | (camFlag ? 4 : 0) |
                (radarFlag ? 8 : 0) | (wireFlag ? 16 : 0);
  if (sig != lastSig) {
    lastSig = sig;
  }

  // Smooth ~25 FPS OLED animation frame tick
  updateRobotEyesState(now);
  if (now - lastDraw >= 33) {
    lastDraw = now;
    drawScreen();
  }
}
