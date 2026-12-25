/*
 * HRMDC Smart RFID Gate - Board 1 (front unit)
 * Board:   ESP32 Dev Module (ESP-WROOM-32 DevKit)
 * Parts:   SH1106 128x64 I2C OLED (SDA 21, SCL 22)
 *          MFRC522 (SCK 18, MISO 19, MOSI 23, SS 26, RST 27, 3.3V only)
 * Link:    Wired UART2 to the ESP32-S3. RX 16, TX 17, 115200, common GND.
 *          Wi-Fi is never started on this board.
 * Libs:    MFRC522 (GithubCommunity), U8g2 (oliver), FluxGarage RoboEyes 1.1.x
 */

#include <Arduino.h>
#include <Wire.h>
#include <SPI.h>
#include <MFRC522.h>
#include <U8g2lib.h>

// ---------------- Configuration ----------------
const int LINK_RX = 16;                    // from S3 GPIO 47
const int LINK_TX = 17;                    // to S3 GPIO 14
const uint32_t LINK_BAUD = 115200;

const int SS_PIN = 26;
const int RST_PIN = 27;

const int WAKE_CM = 150;
const int CLOSE_CM = 50;
const int HYST_CM = 30;
const int MIN_ENERGY = 20;

const uint32_t HEARTBEAT_MS = 80;
const uint32_t LINK_TIMEOUT_MS = 2000;
const uint32_t SAME_UID_MS = 2000;
const uint32_t ABUSE_WINDOW_MS = 15000;
const uint32_t SUBMIT_TIMEOUT_MS = 12000;
const uint32_t AWAY_MS = 5000;

U8G2_SH1106_128X64_NONAME_F_HW_I2C u8g2(U8G2_R0, U8X8_PIN_NONE);
MFRC522 rfid(SS_PIN, RST_PIN);
HardwareSerial hub(2);

void drawOverlay();   // hearts, sparkles and "z" drawn on top of each eye frame

// ---------------- RoboEyes -> U8g2 adapter ----------------
// Integer only. RoboEyes calls these Adafruit-GFX style methods.
class EyeCanvas {
public:
  void clearDisplay() {
    u8g2.clearBuffer();
  }
  void display() {
    drawOverlay();
    u8g2.sendBuffer();
  }
  void fillRoundRect(int x, int y, int w, int h, int r, uint8_t color) {
    if (x < 0) { w += x; x = 0; }
    if (y < 0) { h += y; y = 0; }
    if (x + w > 128) w = 128 - x;
    if (y + h > 64) h = 64 - y;
    if (w <= 0 || h <= 0) return;
    int shortSide = (w < h) ? w : h;
    if (r > (shortSide - 2) / 2) r = (shortSide - 2) / 2;
    u8g2.setDrawColor(color);
    if (r > 0) u8g2.drawRBox(x, y, w, h, r);
    else u8g2.drawBox(x, y, w, h);
    u8g2.setDrawColor(1);
  }
  void fillTriangle(int x0, int y0, int x1, int y1, int x2, int y2, uint8_t color) {
    u8g2.setDrawColor(color);
    u8g2.drawTriangle(x0, y0, x1, y1, x2, y2);
    u8g2.setDrawColor(1);
  }
};

// Included last on purpose: it defines short macros (N, E, S, W, ON, OFF...).
#include <FluxGarage_RoboEyes.h>

EyeCanvas canvas;
RoboEyes<EyeCanvas> eyes(canvas);

// ---------------- State ----------------
enum { FACE_SLEEPING, FACE_WAKING, FACE_AWAKE, FACE_DROWSY };
enum { BAN_NONE, BAN_SUBMITTING, BAN_SUCCESS, BAN_DUPLICATE, BAN_ERROR, BAN_NOWIFI, BAN_TIMEOUT, BAN_WRITE_OK, BAN_WRITE_FAIL, BAN_NOLINK };
enum { ANIM_NONE, ANIM_LAUGH, ANIM_CONFUSED, ANIM_WINK, ANIM_SURPRISED, ANIM_ANGRY,
       ANIM_SLEEPY, ANIM_LOVE, ANIM_SPARKLE, ANIM_CURIOUS, ANIM_NERVOUS };

uint32_t bootId = 0;

// Telemetry from the hub
uint32_t lastHubMs = 0;
bool camOk = false, radarOk = false, hubOnline = false;
int radarState = 0, movDist = 0, movE = 0, statDist = 0, statE = 0, detDist = 0;
bool backendTestMode = false;
int faceMode = 0, faceGroup = 0;
uint32_t lastAnimSeq = 0;
bool haveAnimSeq = false;

// Face
int faceState = FACE_SLEEPING;
uint32_t faceSince = 0, lastSeenMs = 0, nextIdleAnimMs = 0;
int activeAnim = ANIM_NONE;
uint32_t animStart = 0, animDur = 0;
int animStep = 0;
bool closeUp = false;

// RFID
uint8_t readerVersion = 0;
char lastUid[24] = "-";
char lastData[20] = "";
uint32_t lastTapMs = 0;
uint32_t scanCount = 0, alertsSent = 0;
const int HIST = 12;
char histUid[HIST][24];
uint32_t histMs[HIST];
int histPos = 0;

// Banner
int banner = BAN_NONE;
uint32_t bannerSince = 0, bannerDrawnMs = 0;
char bannerName[44] = "";
char bannerTime[20] = "";
char bannerStatus[20] = "";

// Event delivery
uint32_t eventSeq = 0;
bool evAwaitAck = false;
char evPacket[160];
int evTries = 0;
uint32_t evSentMs = 0;
uint32_t myTicket = 0;

// Card writing (requested from the website through the hub)
char writeText[20] = "";
uint32_t writeSeq = 0, writeSeenMs = 0, doneSeq = 0;
int doneOk = 0;
char doneUid[24] = "";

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

long fieldNum(const char *line, int index) {
  char tmp[16];
  getField(line, index, tmp, sizeof(tmp));
  return strtol(tmp, NULL, 10);
}

bool linkOk() {
  return lastHubMs != 0 && millis() - lastHubMs < LINK_TIMEOUT_MS;
}

bool rfidOk() {
  return readerVersion != 0x00 && readerVersion != 0xFF;
}

void showBanner(int type) {
  banner = type;
  bannerSince = millis();
  bannerDrawnMs = 0;
}

// ---------------- UART link ----------------
// Each message on the wire is  $payload*XX  where XX is an XOR checksum.
uint8_t checksum(const char *s) {
  uint8_t c = 0;
  while (*s) c ^= (uint8_t)*s++;
  return c;
}

void sendLink(const char *msg) {
  char frame[300];
  snprintf(frame, sizeof(frame), "$%s*%02X\n", msg, checksum(msg));
  hub.print(frame);
}

void sendHeartbeat() {
  char msg[120];
  snprintf(msg, sizeof(msg), "HB|%lu|%u|%s|%lu|%lu|%lu",
           (unsigned long)bootId, (unsigned)readerVersion, lastUid,
           (unsigned long)scanCount, (unsigned long)alertsSent,
           (unsigned long)(millis() / 1000));
  sendLink(msg);
}

void handleAck(const char *line) {
  // ACK|bootId|eventSeq|ticket
  char tmp[16];
  getField(line, 1, tmp, sizeof(tmp));
  if (strtoul(tmp, NULL, 10) != bootId) return;
  if ((uint32_t)fieldNum(line, 2) != eventSeq) return;
  myTicket = (uint32_t)fieldNum(line, 3);
  evAwaitAck = false;
}

void handleTelemetry(const char *line) {
  // <A/N><cam><radar>|state|movD|movE|statD|statE|detD|subSeq|subOk|status|student|time|test|face|animSeq|animId|group
  if ((line[0] != 'A' && line[0] != 'N') || strlen(line) < 4) return;
  lastHubMs = millis();
  hubOnline = line[0] == 'A';
  camOk = line[1] == '1';
  radarOk = line[2] == '1';
  radarState = fieldNum(line, 1);
  movDist = fieldNum(line, 2);
  movE = fieldNum(line, 3);
  statDist = fieldNum(line, 4);
  statE = fieldNum(line, 5);
  detDist = fieldNum(line, 6);
  uint32_t subSeq = (uint32_t)fieldNum(line, 7);
  int subOk = fieldNum(line, 8);
  backendTestMode = fieldNum(line, 12) == 1;
  faceMode = fieldNum(line, 13);
  uint32_t animSeq = (uint32_t)fieldNum(line, 14);
  int animId = fieldNum(line, 15);
  faceGroup = constrain((int)fieldNum(line, 16), 0, 4);

  if (haveAnimSeq && animSeq != lastAnimSeq && animId >= ANIM_LAUGH && animId <= ANIM_NERVOUS) {
    startAnim(animId, 2200);
  }
  lastAnimSeq = animSeq;
  haveAnimSeq = true;

  if (myTicket != 0 && subSeq == myTicket) {
    myTicket = 0;
    getField(line, 9, bannerStatus, sizeof(bannerStatus));
    getField(line, 10, bannerName, sizeof(bannerName));
    getField(line, 11, bannerTime, sizeof(bannerTime));
    if (subOk == 1) showBanner(BAN_SUCCESS);
    else if (subOk == 2) showBanner(BAN_DUPLICATE);
    else if (subOk == 3) showBanner(BAN_NOWIFI);
    else showBanner(BAN_ERROR);
  }
}

bool writeArmed() {
  return writeSeq != 0 && writeSeq != doneSeq && millis() - writeSeenMs < 1000;
}

void sendWriteResult() {
  char msg[80];
  snprintf(msg, sizeof(msg), "WDONE|%lu|%d|%s", (unsigned long)doneSeq, doneOk, doneUid);
  sendLink(msg);
}

void handleWrite(const char *line) {
  // WRITE|seq|text   (repeated by the hub while it is waiting)
  char tmp[16];
  getField(line, 1, tmp, sizeof(tmp));
  uint32_t seq = strtoul(tmp, NULL, 10);
  if (seq == doneSeq) {          // hub missed our answer
    sendWriteResult();
    return;
  }
  writeSeq = seq;
  writeSeenMs = millis();
  getField(line, 2, writeText, 17);
}

void pollLink() {
  static char line[300];
  static int n = 0;
  int budget = 600;
  while (hub.available() && budget-- > 0) {
    char c = hub.read();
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
    const char *msg = start + 1;
    if (strncmp(msg, "ACK|", 4) == 0) handleAck(msg);
    else if (strncmp(msg, "WRITE|", 6) == 0) handleWrite(msg);
    else handleTelemetry(msg);
  }
}

// ---------------- Event delivery ----------------
void sendScanEvent(bool abuse) {
  eventSeq++;
  myTicket = 0;
  snprintf(evPacket, sizeof(evPacket), "%s|%lu|%lu|%s|%s|%d",
           abuse ? "ALERT" : "SCAN", (unsigned long)bootId, (unsigned long)eventSeq,
           lastUid, lastData, abuse ? 1 : 0);
  evAwaitAck = true;
  evTries = 1;
  evSentMs = millis();
  sendLink(evPacket);
}

// Resend until the hub confirms. It ignores repeats, so nothing is recorded twice.
void serviceEvent() {
  if (!evAwaitAck || millis() - evSentMs < 250) return;
  if (evTries >= 12) {
    evAwaitAck = false;
    showBanner(BAN_NOLINK);
    return;
  }
  sendLink(evPacket);
  evSentMs = millis();
  evTries++;
}

// ---------------- RFID ----------------
void rfidSetup() {
  rfid.PCD_Init();
  readerVersion = rfid.PCD_ReadRegister(MFRC522::VersionReg);
}

void readCardText() {
  lastData[0] = 0;
  byte buf[18];
  byte len = sizeof(buf);
  bool got = false;
  MFRC522::PICC_Type type = rfid.PICC_GetType(rfid.uid.sak);

  if (type == MFRC522::PICC_TYPE_MIFARE_UL) {
    got = rfid.MIFARE_Read(4, buf, &len) == MFRC522::STATUS_OK;
  } else if (type == MFRC522::PICC_TYPE_MIFARE_MINI || type == MFRC522::PICC_TYPE_MIFARE_1K ||
             type == MFRC522::PICC_TYPE_MIFARE_4K) {
    MFRC522::MIFARE_Key key;
    for (byte i = 0; i < 6; i++) key.keyByte[i] = 0xFF;
    if (rfid.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, 4, &key, &rfid.uid) == MFRC522::STATUS_OK) {
      got = rfid.MIFARE_Read(4, buf, &len) == MFRC522::STATUS_OK;
    }
  }
  if (!got) return;

  int n = 0;
  for (int i = 0; i < 16; i++) {
    if (buf[i] == 0 && n > 0) break;
    if (buf[i] >= 32 && buf[i] < 127 && buf[i] != '|') lastData[n++] = (char)buf[i];
  }
  lastData[n] = 0;
}

// Writes up to 16 characters: NTAG pages 4-7, or MIFARE Classic block 4. Reads back to verify.
bool writeCardText(const char *text) {
  byte data[16] = { 0 };
  memcpy(data, text, strnlen(text, 16));
  MFRC522::PICC_Type type = rfid.PICC_GetType(rfid.uid.sak);
  bool ok = false;

  if (type == MFRC522::PICC_TYPE_MIFARE_UL) {
    ok = true;
    for (byte i = 0; i < 4 && ok; i++) {
      ok = rfid.MIFARE_Ultralight_Write(4 + i, data + i * 4, 4) == MFRC522::STATUS_OK;
    }
  } else if (type == MFRC522::PICC_TYPE_MIFARE_MINI || type == MFRC522::PICC_TYPE_MIFARE_1K ||
             type == MFRC522::PICC_TYPE_MIFARE_4K) {
    MFRC522::MIFARE_Key key;
    for (byte i = 0; i < 6; i++) key.keyByte[i] = 0xFF;
    if (rfid.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, 4, &key, &rfid.uid) == MFRC522::STATUS_OK) {
      ok = rfid.MIFARE_Write(4, data, 16) == MFRC522::STATUS_OK;
    }
  }
  if (ok) {
    byte back[18];
    byte len = sizeof(back);
    ok = rfid.MIFARE_Read(4, back, &len) == MFRC522::STATUS_OK && memcmp(back, data, 16) == 0;
  }
  return ok;
}

bool checkAbuse(uint32_t now) {
  strlcpy(histUid[histPos], lastUid, sizeof(histUid[0]));
  histMs[histPos] = now;
  histPos = (histPos + 1) % HIST;
  int hits = 0;
  for (int i = 0; i < HIST; i++) {
    if (strcmp(histUid[i], lastUid) == 0 && now - histMs[i] <= ABUSE_WINDOW_MS) hits++;
  }
  if (backendTestMode || hits < 3) return false;
  for (int i = 0; i < HIST; i++) {
    if (strcmp(histUid[i], lastUid) == 0) histUid[i][0] = 0;   // start counting again
  }
  return true;
}

void pollRfid() {
  static uint32_t lastPoll = 0, lastHealth = 0;
  uint32_t now = millis();
  if (now - lastHealth > 2000) {
    lastHealth = now;
    readerVersion = rfid.PCD_ReadRegister(MFRC522::VersionReg);
    // A power dip can leave the chip answering but with its antenna switched off.
    bool antennaOn = (rfid.PCD_ReadRegister(MFRC522::TxControlReg) & 0x03) == 0x03;
    if (!rfidOk() || !antennaOn) rfidSetup();
  }
  if (now - lastPoll < 120) return;
  lastPoll = now;
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;

  char uid[24] = "";
  for (byte i = 0; i < rfid.uid.size && i < 10; i++) {
    snprintf(uid + i * 2, 3, "%02X", rfid.uid.uidByte[i]);
  }
  if (writeArmed()) {            // write instead of recording attendance
    doneOk = writeCardText(writeText) ? 1 : 0;
    doneSeq = writeSeq;
    strlcpy(doneUid, uid, sizeof(doneUid));
    strlcpy(lastUid, uid, sizeof(lastUid));
    lastTapMs = millis();
    rfid.PICC_HaltA();
    rfid.PCD_StopCrypto1();
    sendWriteResult();
    showBanner(doneOk ? BAN_WRITE_OK : BAN_WRITE_FAIL);
    return;
  }
  bool repeat = strcmp(uid, lastUid) == 0 && now - lastTapMs < SAME_UID_MS;
  if (!repeat) {
    strlcpy(lastUid, uid, sizeof(lastUid));
    lastTapMs = now;
    scanCount++;
    readCardText();
  }
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  if (repeat) return;

  Serial.printf("Card %s data \"%s\"\n", lastUid, lastData);
  bool abuse = checkAbuse(now);
  if (!linkOk()) {
    myTicket = 0;
    evAwaitAck = false;
    showBanner(BAN_NOLINK);
    return;
  }
  if (abuse) alertsSent++;
  showBanner(BAN_SUBMITTING);
  sendScanEvent(abuse);
}

// ---------------- Extra drawings ----------------
void drawHeart(int cx, int cy, int r) {
  u8g2.drawDisc(cx - r + 1, cy, r);
  u8g2.drawDisc(cx + r - 1, cy, r);
  u8g2.drawTriangle(cx - 2 * r + 1, cy + 2, cx + 2 * r, cy + 2, cx, cy + 2 * r + 3);
}

void drawSparkle(int cx, int cy, int r) {
  u8g2.drawLine(cx - r, cy, cx + r, cy);
  u8g2.drawLine(cx, cy - r, cx, cy + r);
  int d = r / 2;
  u8g2.drawPixel(cx - d, cy - d);
  u8g2.drawPixel(cx + d, cy - d);
  u8g2.drawPixel(cx - d, cy + d);
  u8g2.drawPixel(cx + d, cy + d);
}

void drawOverlay() {
  uint32_t t = millis();
  if (activeAnim == ANIM_LOVE) {
    u8g2.clearBuffer();
    int r = ((t / 250) % 2) ? 11 : 9;
    drawHeart(36, 24, r);
    drawHeart(92, 24, r);
  } else if (activeAnim == ANIM_SPARKLE) {
    int p = (t / 150) % 4;
    drawSparkle(9, 10, 3 + p);
    drawSparkle(119, 14, 6 - p);
    drawSparkle(64, 6, 2 + ((p + 2) % 4));
    drawSparkle(116, 54, 3 + p);
  } else if (activeAnim == ANIM_NONE && faceState == FACE_SLEEPING) {
    int p = (t / 600) % 3;
    u8g2.setFont(u8g2_font_6x10_tr);
    u8g2.drawStr(100, 22, "z");
    if (p > 0) u8g2.drawStr(108, 15, "z");
    if (p > 1) u8g2.drawStr(116, 9, "Z");
  }
}

// ---------------- Face engine ----------------
void eyesNeutral() {
  eyes.setMood(DEFAULT);
  eyes.setWidth(36, 36);
  eyes.setHeight(36, 36);
  eyes.setBorderradius(8, 8);
  eyes.setSpacebetween(10);
  eyes.setCuriosity(false);
  eyes.setSweat(false);
  eyes.setHFlicker(false, 0);
  eyes.setVFlicker(false, 0);
  eyes.setIdleMode(false);
  eyes.setAutoblinker(false);
  eyes.setPosition(DEFAULT);
  eyes.open();
}

void applyAwakeLook() {
  eyesNeutral();
  eyes.setAutoblinker(true, 2, 3);
  if (closeUp) {
    eyes.setWidth(42, 42);
    eyes.setHeight(48, 48);
    eyes.setBorderradius(18, 18);
  } else {
    eyes.setIdleMode(true, 1, 3);
  }
}

void startAnim(int id, uint32_t duration) {
  eyesNeutral();
  activeAnim = id;
  animStart = millis();
  animDur = duration;
  animStep = 0;
  if (id == ANIM_LAUGH) { eyes.setMood(HAPPY); eyes.anim_laugh(); }
  else if (id == ANIM_CONFUSED) { eyes.anim_confused(); }
  else if (id == ANIM_WINK) { eyes.setMood(HAPPY); eyes.close(true, false); }
  else if (id == ANIM_SURPRISED) { eyes.setWidth(30, 30); eyes.setHeight(48, 48); eyes.setBorderradius(15, 15); }
  else if (id == ANIM_ANGRY) { eyes.setMood(ANGRY); eyes.setHFlicker(true, 1); }
  else if (id == ANIM_SLEEPY) { eyes.setMood(TIRED); eyes.setHeight(24, 24); }
  else if (id == ANIM_SPARKLE) { eyes.setMood(HAPPY); }
  else if (id == ANIM_CURIOUS) { eyes.setCuriosity(true); eyes.setPosition(W); }
  else if (id == ANIM_NERVOUS) { eyes.setSweat(true); eyes.setWidth(30, 30); eyes.setHeight(30, 30); }
}

void setFaceState(int s) {
  faceState = s;
  faceSince = millis();
  activeAnim = ANIM_NONE;
  eyesNeutral();
  if (s == FACE_SLEEPING) {
    eyes.close();
  } else if (s == FACE_AWAKE) {
    applyAwakeLook();
    nextIdleAnimMs = millis() + random(4000, 8000);
  } else if (s == FACE_DROWSY) {
    eyes.setMood(TIRED);
  }
}

int nearestPersonCm() {
  int best = 9999;
  if (!radarOk) return best;
  if ((radarState & 0x01) && movE >= MIN_ENERGY && movDist < best) best = movDist;
  if ((radarState & 0x02) && statE >= MIN_ENERGY && statDist < best) best = statDist;
  return best;
}

int pickGroupAnim() {
  static const uint8_t mixed[] = { ANIM_LAUGH, ANIM_CONFUSED, ANIM_WINK, ANIM_LOVE, ANIM_SPARKLE, ANIM_CURIOUS };
  static const uint8_t happyG[] = { ANIM_LAUGH, ANIM_SPARKLE, ANIM_WINK };
  static const uint8_t cute[] = { ANIM_LOVE, ANIM_SPARKLE, ANIM_WINK };
  static const uint8_t curiousG[] = { ANIM_CURIOUS, ANIM_CONFUSED, ANIM_SURPRISED };
  static const uint8_t grumpy[] = { ANIM_ANGRY, ANIM_SLEEPY, ANIM_NERVOUS };
  if (faceGroup == 1) return happyG[random(3)];
  if (faceGroup == 2) return cute[random(3)];
  if (faceGroup == 3) return curiousG[random(3)];
  if (faceGroup == 4) return grumpy[random(3)];
  return mixed[random(6)];
}

void updateFace() {
  uint32_t now = millis();
  int dist = nearestPersonCm();
  bool present = dist <= ((faceState == FACE_SLEEPING) ? WAKE_CM : WAKE_CM + HYST_CM);
  if (present) lastSeenMs = now;
  if (faceMode == 1) { present = true; lastSeenMs = now; }
  if (faceMode == 2) { present = false; }

  bool wasClose = closeUp;
  if (!closeUp && dist < CLOSE_CM) closeUp = true;
  else if (closeUp && dist > CLOSE_CM + HYST_CM) closeUp = false;

  if (faceMode == 2) {
    if (faceState != FACE_SLEEPING && activeAnim == ANIM_NONE) setFaceState(FACE_SLEEPING);
  } else if (faceState == FACE_SLEEPING) {
    if (present) setFaceState(FACE_WAKING);
  } else if (faceState == FACE_WAKING) {
    if (now - faceSince >= 1600) setFaceState(FACE_AWAKE);
  } else if (faceState == FACE_AWAKE) {
    if (now - lastSeenMs >= AWAY_MS) setFaceState(FACE_DROWSY);
  } else if (faceState == FACE_DROWSY) {
    if (present) setFaceState(FACE_AWAKE);
    else if (now - faceSince >= 4200) setFaceState(FACE_SLEEPING);
  }

  if (activeAnim != ANIM_NONE) {
    uint32_t t = now - animStart;
    if (activeAnim == ANIM_LAUGH && t / 600 != (uint32_t)animStep) { animStep = t / 600; eyes.anim_laugh(); }
    if (activeAnim == ANIM_CONFUSED && t / 700 != (uint32_t)animStep) { animStep = t / 700; eyes.anim_confused(); }
    if (activeAnim == ANIM_WINK && t > 450) eyes.open(true, false);
    if (activeAnim == ANIM_CURIOUS && animStep == 0 && t > animDur / 2) { animStep = 1; eyes.setPosition(E); }
    if (t >= animDur) {
      int s = faceState;
      uint32_t since = faceSince;
      setFaceState(s);
      faceSince = since;
    }
    return;
  }

  if (faceState == FACE_SLEEPING) {
    int phase = (now / 40) % 100;                      // 4 s breathing cycle
    int tri = (phase < 50) ? phase : 100 - phase;      // 0..50
    eyes.eyeLheightNext = eyes.eyeRheightNext = 2 + tri / 12;
    eyes.eyeLyNext = 14 + tri / 10;
  } else if (faceState == FACE_WAKING) {
    uint32_t t = now - faceSince;
    int h = 36;
    if (t < 450) h = 3 + t / 60;
    else if (t < 700) h = 2;
    else if (t < 1100) h = 20;
    else if (t < 1250) h = 3;
    if (t >= 1250) eyes.open();
    else { eyes.eyeL_open = 0; eyes.eyeR_open = 0; eyes.eyeLheightNext = eyes.eyeRheightNext = h; }
  } else if (faceState == FACE_DROWSY) {
    int phase = (now - faceSince) % 1400;
    int nod = (phase < 1000) ? phase : 0;              // slow dip, then jerk up
    eyes.eyeL_open = 0;
    eyes.eyeR_open = 0;
    eyes.eyeLheightNext = eyes.eyeRheightNext = 22 - nod / 60;
    eyes.eyeLyNext = 14 + nod / 80;
  } else {
    if (wasClose != closeUp) applyAwakeLook();
    if (!closeUp && (int32_t)(now - nextIdleAnimMs) >= 0) {
      nextIdleAnimMs = now + random(5000, 9000);
      startAnim(pickGroupAnim(), 1800);
    }
  }
}

// ---------------- Screens ----------------
void drawCentered(const char *s, int y) {
  int x = (128 - (int)u8g2.getStrWidth(s)) / 2;
  u8g2.drawStr(x < 0 ? 0 : x, y, s);
}

void drawBanner() {
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_7x14B_tr);
  if (banner == BAN_SUBMITTING) {
    drawCentered("SUBMITTING...", 30);
    int p = (millis() / 150) % 5;
    for (int i = 0; i < 5; i++) {
      if (i == p) u8g2.drawDisc(44 + i * 10, 46, 3);
      else u8g2.drawCircle(44 + i * 10, 46, 2);
    }
  } else if (banner == BAN_SUCCESS) {
    u8g2.drawStr(30, 14, "SUCCESSFUL");
    for (int i = 0; i < 3; i++) {                       // thick check mark
      u8g2.drawLine(5, 8 + i, 11, 14 + i);
      u8g2.drawLine(11, 14 + i, 23, 2 + i);
    }
    u8g2.drawHLine(0, 20, 128);
    u8g2.setFont(u8g2_font_6x10_tr);
    char line[22];
    strlcpy(line, bannerName, sizeof(line));
    drawCentered(line, 34);
    if (strlen(bannerName) > 21) {
      strlcpy(line, bannerName + 21, sizeof(line));
      drawCentered(line, 44);
    }
    drawCentered(bannerStatus, 54);
    drawCentered(bannerTime, 64);
  } else if (banner == BAN_DUPLICATE) {
    drawCentered("ALREADY IN", 22);
    u8g2.setFont(u8g2_font_6x10_tr);
    char line[22];
    strlcpy(line, bannerName, sizeof(line));
    drawCentered(line, 40);
    drawCentered(bannerTime, 54);
  } else if (banner == BAN_ERROR) {
    drawCentered("NOT RECORDED", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered(bannerStatus, 40);
    drawCentered("Tap again or ask staff", 56);
  } else if (banner == BAN_NOWIFI) {
    drawCentered("NO WIFI", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered("Scan was not saved", 40);
    drawCentered("Please tell staff", 54);
  } else if (banner == BAN_NOLINK) {
    drawCentered("NO BOARD LINK", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered("Scan not confirmed", 40);
    drawCentered("Please tell staff", 54);
  } else if (banner == BAN_WRITE_OK) {
    drawCentered("CARD WRITTEN", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered(writeText, 44);
  } else if (banner == BAN_WRITE_FAIL) {
    drawCentered("WRITE FAILED", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered("Try again from web", 44);
  } else {
    drawCentered("SUBMIT TIMEOUT", 24);
    u8g2.setFont(u8g2_font_6x10_tr);
    drawCentered("Result unknown", 40);
    drawCentered("Please tell staff", 54);
  }
  u8g2.sendBuffer();
}

void drawStatusScreen() {
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_6x10_tr);
  char line[28];
  bool link = linkOk();
  snprintf(line, sizeof(line), "ESP32-S3 : %s", link ? "OK" : "NO LINK");
  u8g2.drawStr(4, 13, line);
  snprintf(line, sizeof(line), "RFID     : %s 0x%02X", rfidOk() ? "OK" : "FAIL", readerVersion);
  u8g2.drawStr(4, 29, line);
  snprintf(line, sizeof(line), "Camera   : %s", !link ? "?" : (camOk ? "OK" : "FAIL"));
  u8g2.drawStr(4, 45, line);
  snprintf(line, sizeof(line), "Radar    : %s", !link ? "?" : (radarOk ? "OK" : "FAIL"));
  u8g2.drawStr(4, 61, line);
  u8g2.sendBuffer();
}

void updateBanner() {
  uint32_t age = millis() - bannerSince;
  if (banner == BAN_SUBMITTING && age >= SUBMIT_TIMEOUT_MS) {
    evAwaitAck = false;
    myTicket = 0;
    showBanner(BAN_TIMEOUT);
    return;
  }
  if (banner == BAN_SUCCESS && age >= 2800) {
    banner = BAN_NONE;
    static const uint8_t cheer[] = { ANIM_LAUGH, ANIM_LOVE, ANIM_SPARKLE };
    if (faceState != FACE_AWAKE) setFaceState(FACE_AWAKE);
    lastSeenMs = millis();
    startAnim(cheer[random(3)], 2200);
  } else if ((banner == BAN_DUPLICATE && age >= 2500) ||
             ((banner == BAN_ERROR || banner == BAN_NOWIFI || banner == BAN_TIMEOUT || banner == BAN_WRITE_OK || banner == BAN_WRITE_FAIL || banner == BAN_NOLINK) && age >= 3000)) {
    banner = BAN_NONE;
  }
}

void render() {
  static uint32_t lastStatus = 0;
  uint32_t now = millis();
  if (banner != BAN_NONE) {
    if (bannerDrawnMs == 0 || (banner == BAN_SUBMITTING && now - bannerDrawnMs >= 100)) {
      drawBanner();
      bannerDrawnMs = now ? now : 1;
    }
  } else if (writeArmed()) {
    if (now - lastStatus >= 250) {
      lastStatus = now;
      u8g2.clearBuffer();
      u8g2.setFont(u8g2_font_7x14B_tr);
      drawCentered("TAP A CARD", 18);
      u8g2.setFont(u8g2_font_6x10_tr);
      drawCentered("to write:", 36);
      drawCentered(writeText, 52);
      u8g2.sendBuffer();
    }
  } else if (!linkOk() || !rfidOk() || !camOk || !radarOk) {
    if (now - lastStatus >= 250) {
      lastStatus = now;
      drawStatusScreen();
    }
  } else {
    eyes.update();
  }
}

void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.printf("\n1 gate sketch started, reset reason %d\n", (int)esp_reset_reason());
  bootId = esp_random();

  Wire.begin(21, 22);
  Wire.setClock(400000UL);
  u8g2.setBusClock(400000UL);
  u8g2.begin();

  // Show a start-up message before the reader and UART link are started.
  u8g2.clearBuffer();
  u8g2.setFont(u8g2_font_7x14B_tr);
  drawCentered("STARTING...", 28);
  u8g2.setFont(u8g2_font_6x10_tr);
  if (esp_reset_reason() == ESP_RST_BROWNOUT) drawCentered("Last reset: LOW POWER", 50);
  u8g2.sendBuffer();
  delay(1500);
  Serial.println("2 screen drawn, starting reader");

  SPI.begin(18, 19, 23, SS_PIN);
  rfidSetup();
  Serial.printf("3 reader version 0x%02X, starting UART link\n", readerVersion);

  hub.setRxBufferSize(1024);
  hub.setTxBufferSize(512);
  hub.begin(LINK_BAUD, SERIAL_8N1, LINK_RX, LINK_TX);

  eyes.begin(128, 64, 42);
  setFaceState(FACE_SLEEPING);

  Serial.println("4 setup finished");
}

void loop() {
  static uint32_t lastBeat = 0;
  pollLink();
  if (millis() - lastBeat >= HEARTBEAT_MS) {
    lastBeat = millis();
    sendHeartbeat();
  }
  pollRfid();
  serviceEvent();
  updateBanner();
  updateFace();
  render();
  delay(1);
}
