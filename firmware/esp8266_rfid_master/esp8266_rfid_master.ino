/**
 * ==============================================================================
 * DHAKA MODEL COLLEGE — RFID ATTENDANCE & WEB CARD WRITER MASTER FIRMWARE
 * ==============================================================================
 * Hardware:
 *   - ESP8266 NodeMCU V3 (CH340)
 *   - MFRC522 RC522 13.56 MHz RFID Reader
 *   - 13.56 MHz RFID Cards (Mifare Classic 1K)
 *   - USB Cable (Serial Monitor at 115200 baud)
 *   - Status LEDs (EXISTING WIRING PRESERVED):
 *       * Green LED on D0 (GPIO16): Active HIGH
 *       * Blue LED  on D3 (GPIO0):  Active LOW
 *       * Red LED   on D4 (GPIO2):  Active LOW
 *
 * Wiring Connections:
 *   RC522 SDA / SS -> ESP8266 D2 (GPIO4)
 *   RC522 SCK      -> ESP8266 D5 (GPIO14)
 *   RC522 MOSI     -> ESP8266 D7 (GPIO13)
 *   RC522 MISO     -> ESP8266 D6 (GPIO12)
 *   RC522 RST      -> ESP8266 D1 (GPIO5)
 *   RC522 3.3V     -> ESP8266 3V3 (3.3V ONLY! Never connect to 5V or VIN!)
 *   RC522 GND      -> ESP8266 GND
 *
 * Status LEDs Wiring:
 *   Green LED: D0  -> 220Ω resistor -> LED Anode (+) -> LED Cathode (-) -> GND (Active HIGH)
 *   Blue LED:  3V3 -> 220Ω resistor -> LED Anode (+) -> LED Cathode (-) -> D3  (Active LOW)
 *   Red LED:   3V3 -> 220Ω resistor -> LED Anode (+) -> LED Cathode (-) -> D4  (Active LOW)
 *
 * KEY FEATURES (v2.0):
 *   1. Fast RFID scanning & Keep-Alive HTTPS submission with BearSSL TLS session
 *      resumption, WIFI_NONE_SLEEP low-latency radio, and non-intrusive write polling.
 *   2. Persistent multi-Wi-Fi memory in CRC32-protected EEPROM (up to 5 networks)
 *      with automatic reconnect on every reboot + UI to forget one or all networks.
 *   3. Always-reachable Access Point ("College-RFID-AP" at 192.168.4.1) with
 *      non-blocking async Wi-Fi scanning.
 *   4. Crisp non-blocking Tri-Color LED engine (Ticker-driven) showing Wi-Fi state,
 *      instant card-tap/submit dance, accepted, duplicate, error, writer, & fault.
 *   5. Auto-healing MFRC522 SPI watchdog (recovers automatically from glitches).
 * ==============================================================================
 */

#include <Arduino.h>
#include <SPI.h>
#include <MFRC522.h>
#include <ESP8266WiFi.h>
#include <ESP8266WebServer.h>
#include <ESP8266HTTPClient.h>
#include <WiFiClientSecure.h>
#include <WiFiClient.h>
#include <ArduinoJson.h>
#include <EEPROM.h>
#include <Ticker.h>
#include "web_page.h"

// ------------------------------------------------------------------------------
// ARDUINOJSON V6 / V7 COMPATIBILITY HELPERS
// ------------------------------------------------------------------------------
#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
  #define JSON_ADD_OBJECT(arr)      ((arr).add<JsonObject>())
  #define JSON_CREATE_ARRAY(doc, k) ((doc)[k].to<JsonArray>())
#else
  #define JSON_ADD_OBJECT(arr)      ((arr).createNestedObject())
  #define JSON_CREATE_ARRAY(doc, k) ((doc).createNestedArray(k))
#endif

// ------------------------------------------------------------------------------
// HARDWARE PIN DEFINITIONS (PRESERVED EXACTLY)
// ------------------------------------------------------------------------------
#define SS_PIN    D2   // GPIO4  - RC522 SDA/SS
#define RST_PIN   D1   // GPIO5  - RC522 RST
const byte TARGET_DATA_BLOCK = 4; // Sector 1, Block 0 (Block 4)

// Three External Status LEDs
#define LED_GREEN D0   // GPIO16 - Active HIGH
#define LED_BLUE  D3   // GPIO0  - Active LOW
#define LED_RED   D4   // GPIO2  - Active LOW

// Logic Levels for Active HIGH / Active LOW wiring
#define LED_GREEN_ON   HIGH
#define LED_GREEN_OFF  LOW
#define LED_BLUE_ON    LOW
#define LED_BLUE_OFF   HIGH
#define LED_RED_ON     LOW
#define LED_RED_OFF    HIGH

// ------------------------------------------------------------------------------
// TIMING & PERFORMANCE CONSTANTS
// ------------------------------------------------------------------------------
const unsigned long SCAN_DEBOUNCE_MS          = 1500;  // Prevents accidental double-tap on same card
const unsigned long WRITE_POLL_INTERVAL_MS    = 15000; // Background check for website card-write queue
const unsigned long WRITE_POLL_AFTER_SCAN_MS  = 12000; // Never stall active gate queue after a scan
const unsigned long RFID_HEALTH_INTERVAL_MS   = 2000;  // Periodic RC522 SPI health check
const unsigned long WIFI_CONNECT_TIMEOUT_MS   = 12000; // Max wait per SSID connection attempt
const unsigned long WIFI_RETRY_BACKOFF_MS     = 30000; // Wait before auto-rescanning so AP stays rock-solid
const uint16_t      HTTP_SCAN_TIMEOUT_MS      = 6000;  // Snappy timeout for attendance POST
const uint16_t      HTTP_POLL_TIMEOUT_MS      = 3000;  // Fast timeout for background write poll

// ------------------------------------------------------------------------------
// EEPROM SETTINGS STORAGE (VERSIONED + CRC32 + UP TO 5 SAVED WI-FI NETWORKS)
// ------------------------------------------------------------------------------
#define EEPROM_SIZE        1024
#define EEPROM_MAGIC_V2    0x444D4332UL // "DMC2"
#define EEPROM_VERSION_V2  2
#define LEGACY_MAGIC_V1    0x56
#define MAX_WIFI_NETWORKS  5

struct LegacyDeviceSettingsV1 {
    uint8_t magic;
    char ssid[33];
    char pass[65];
    char backendUrl[160];
};

struct WifiCredential {
    char ssid[33];
    char pass[65];
    uint8_t used;
    uint32_t priority; // Higher = more recently used
};

// RF Receiver Gain Modes (stored in 2-byte rfGainMode field — backwards compatible with v2 EEPROM!)
enum RfGainMode : uint16_t {
    RF_GAIN_AUTO = 0, // Cycles 33dB -> 23dB -> 38dB -> 18dB -> 43dB (prevents close-card saturation & reads weak fobs!)
    RF_GAIN_18DB = 1,
    RF_GAIN_23DB = 2,
    RF_GAIN_33DB = 3, // MFRC522 datasheet default
    RF_GAIN_38DB = 4,
    RF_GAIN_43DB = 5,
    RF_GAIN_48DB = 6
};

struct DeviceSettings {
    uint32_t magic;
    uint16_t version;
    uint16_t rfGainMode; // Reuses previous 2-byte reserved field (was 0 == RF_GAIN_AUTO) — preserves all saved Wi-Fi!
    char backendUrl[160];
    WifiCredential networks[MAX_WIFI_NETWORKS];
    uint32_t nextPriority;
    uint32_t crc32;
};

static_assert(sizeof(DeviceSettings) <= EEPROM_SIZE, "DeviceSettings exceeds EEPROM_SIZE");

DeviceSettings settings;

// Defaults
const char* AP_SSID         = "College-RFID-AP";
const char* DEFAULT_BACKEND = "https://hrmdc.vercel.app/api/attendance/scan";
const char* DEVICE_ID       = "GATE-01";
const char* DEVICE_TOKEN    = "dmc_gate01_secret_key_2026";

// ------------------------------------------------------------------------------
// GLOBAL INSTANCES
// ------------------------------------------------------------------------------
MFRC522 rfid(SS_PIN, RST_PIN);
MFRC522::MIFARE_Key defaultKey;
ESP8266WebServer server(80);

// Persistent HTTP/HTTPS Clients for Keep-Alive + TLS Session Resumption
BearSSL::Session tlsSession;
BearSSL::WiFiClientSecure persistentSecureClient;
WiFiClient persistentPlainClient;
HTTPClient persistentHttp;
String lastHttpOrigin = "";

// ------------------------------------------------------------------------------
// APPLICATION STATE
// ------------------------------------------------------------------------------
volatile bool isWriteArmPending = false;
bool writeArmedFromWebsite = false;
String pendingWriteData = "";
String lastWriteStatus = "IDLE";
String lastWriteError = "";
String lastWrittenUID = "";
String lastWrittenData = "";

String lastScannedUID = "";
String lastScannedData = "";
String lastScanStatus = "READY";
String lastStudentName = "";
String lastCardType = "--";
String lastCardSak = "--";
unsigned long lastScanMillis = 0;
unsigned long lastLatencyMs = 0;

unsigned long lastWebPollMillis = 0;
unsigned long lastRFIDCheckMillis = 0;
uint8_t rfidConsecutiveFails = 0;
byte rfidChipVersion = 0x00;

// Smart Auto-Gain state (prevents 43dB close-card saturation while still reading weak keyfobs!)
const byte AUTO_GAIN_STEPS[] = {
    MFRC522::RxGain_33dB, // Standard MFRC522 default (checked first!)
    MFRC522::RxGain_23dB, // Anti-saturation for strong/close PVC cards
    MFRC522::RxGain_38dB, // Gentle boost for weak/tiny keyfobs
    MFRC522::RxGain_18dB, // Ultra-close / very high-Q cards
    MFRC522::RxGain_43dB  // High boost for very weak/detuned cards
};
const uint8_t AUTO_GAIN_STEP_COUNT = sizeof(AUTO_GAIN_STEPS) / sizeof(AUTO_GAIN_STEPS[0]);
const unsigned long AUTO_GAIN_DWELL_MS = 85;
byte currentRxGainMask = MFRC522::RxGain_33dB;
uint8_t autoGainIdx = 0;
unsigned long lastAutoGainStepMs = 0;

// ------------------------------------------------------------------------------
// NON-BLOCKING WI-FI MANAGER STATE MACHINE
// ------------------------------------------------------------------------------
enum WifiMgrState : uint8_t {
    WM_IDLE_NO_CREDS = 0,
    WM_CONNECTING,
    WM_CONNECTED,
    WM_SCANNING_SAVED,
    WM_WAIT_RETRY
};

WifiMgrState wifiState = WM_IDLE_NO_CREDS;
unsigned long wifiStateStartMs = 0;
String currentTargetSsid = "";
String lastFailedSsid = "";
bool manualDisconnect = false;
bool webScanRequested = false;

// ------------------------------------------------------------------------------
// NON-BLOCKING TRI-COLOR LED STATE ENGINE (TICKER-DRIVEN)
// ------------------------------------------------------------------------------
enum LedMode : uint8_t {
    LED_MODE_IDLE = 0,
    LED_MODE_SUBMITTING,         // Card tapped & sending over Wi-Fi (fast Blue <-> Green dance)
    LED_MODE_WRITING,            // Quiet steady Blue during physical RF EEPROM write (clean 3.3V rail)
    LED_MODE_SUCCESS,            // Attendance accepted (vivid Green double-pulse + hold)
    LED_MODE_DUPLICATE,          // Duplicate / already logged (Green + Blue 2x blink)
    LED_MODE_ERROR,              // Rejected / unregistered / network fail (3x rapid Red)
    LED_MODE_WIFI_CONNECTED,     // Chime when Wi-Fi connects (Blue + Green 2x flash)
    LED_MODE_WRITE_SUCCESS       // Card write verified (Blue -> Green -> Solid Green)
};

volatile LedMode ledMode = LED_MODE_IDLE;
volatile unsigned long ledModeStartMs = 0;
volatile bool rfidHealthy = false;
volatile bool wifiOnline = false;
volatile bool wifiConnectingFlag = false;

Ticker ledTicker;

// ------------------------------------------------------------------------------
// CRC32 HELPER FOR EEPROM INTEGRITY
// ------------------------------------------------------------------------------
uint32_t computeCRC32(const uint8_t* data, size_t len) {
    uint32_t crc = 0xFFFFFFFFUL;
    for (size_t i = 0; i < len; i++) {
        crc ^= data[i];
        for (uint8_t bit = 0; bit < 8; bit++) {
            if (crc & 1) {
                crc = (crc >> 1) ^ 0xEDB88320UL;
            } else {
                crc >>= 1;
            }
        }
    }
    return ~crc;
}

void copyStrSafe(char* dst, size_t dstSize, const char* src) {
    memset(dst, 0, dstSize);
    if (src && dstSize > 1) {
        strncpy(dst, src, dstSize - 1);
        dst[dstSize - 1] = '\0';
    }
}

bool isValidHttpUrl(const char* url) {
    if (!url || strlen(url) < 10) return false;
    return (strncmp(url, "http://", 7) == 0) || (strncmp(url, "https://", 8) == 0);
}

// ------------------------------------------------------------------------------
// STATUS LED ENGINE
// ------------------------------------------------------------------------------
inline void applyLedOutputs(bool greenOn, bool blueOn, bool redOn) {
    digitalWrite(LED_GREEN, greenOn ? LED_GREEN_ON : LED_GREEN_OFF);
    digitalWrite(LED_BLUE,  blueOn  ? LED_BLUE_ON  : LED_BLUE_OFF);
    digitalWrite(LED_RED,   redOn   ? LED_RED_ON   : LED_RED_OFF);
}

void initStatusLEDs() {
    // Write safe inactive levels BEFORE setting pinMode to protect GPIO0/GPIO2 boot pins
    applyLedOutputs(false, false, false);
    pinMode(LED_GREEN, OUTPUT);
    pinMode(LED_BLUE, OUTPUT);
    pinMode(LED_RED, OUTPUT);
    applyLedOutputs(false, false, false);
}

void playBootLedChase() {
    // Visual self-test proving Red, Blue, and Green LEDs are wired properly
    applyLedOutputs(false, false, true);  delay(110);
    applyLedOutputs(false, true,  false); delay(110);
    applyLedOutputs(true,  false, false); delay(110);
    applyLedOutputs(true,  true,  true);  delay(110);
    applyLedOutputs(false, false, false);
}

void setLedMode(LedMode newMode) {
    // Set timestamp BEFORE mode so Ticker never sees newMode with stale timestamp
    ledModeStartMs = millis();
    ledMode = newMode;
}

void ledStartSubmitting()  { setLedMode(LED_MODE_SUBMITTING); }
void ledStartWriting()     { setLedMode(LED_MODE_WRITING); }
void ledShowSuccess()      { setLedMode(LED_MODE_SUCCESS); }
void ledShowDuplicate()    { setLedMode(LED_MODE_DUPLICATE); }
void ledShowError()        { setLedMode(LED_MODE_ERROR); }
void ledShowWifiJoined()   { setLedMode(LED_MODE_WIFI_CONNECTED); }
void ledShowWriteSuccess() { setLedMode(LED_MODE_WRITE_SUCCESS); }

/**
 * Runs every 20ms via ledTicker — even while an HTTPS request is in progress!
 * Uses ONLY volatile variables, millis(), and digitalWrite() (no SPI, no Serial, no heap).
 */
void updateStatusLEDs() {
    unsigned long now = millis();
    LedMode mode = ledMode;
    unsigned long startMs = ledModeStartMs;
    long diff = (long)(now - startMs);
    unsigned long elapsed = (diff >= 0) ? (unsigned long)diff : 0UL;

    switch (mode) {
        case LED_MODE_SUBMITTING: {
            // Fast Blue <-> Green alternating dance (every 90ms) while card submits over Wi-Fi!
            bool phase = ((elapsed / 90) % 2) == 0;
            applyLedOutputs(!phase, phase, false);
            return;
        }

        case LED_MODE_WRITING: {
            // Quiet steady Blue while MFRC522 writes card EEPROM (avoids 3.3V switching ripple)
            applyLedOutputs(false, true, false);
            return;
        }

        case LED_MODE_SUCCESS: {
            // Vivid Green celebration (Blue paused so Green pops clearly):
            // 0-100ms ON, 100-170ms OFF, 170-950ms solid bright ON
            if (elapsed < 100) {
                applyLedOutputs(true, false, false);
            } else if (elapsed < 170) {
                applyLedOutputs(false, false, false);
            } else if (elapsed < 950) {
                applyLedOutputs(true, false, false);
            } else {
                ledMode = LED_MODE_IDLE;
            }
            return;
        }

        case LED_MODE_DUPLICATE: {
            // Distinct Green + Blue simultaneous 2x blink (already logged / activity session)
            if (elapsed < 180) {
                applyLedOutputs(true, true, false);
            } else if (elapsed < 300) {
                applyLedOutputs(false, false, false);
            } else if (elapsed < 480) {
                applyLedOutputs(true, true, false);
            } else if (elapsed < 620) {
                applyLedOutputs(false, false, false);
            } else {
                ledMode = LED_MODE_IDLE;
            }
            return;
        }

        case LED_MODE_ERROR: {
            // Unmistakable 3x rapid Red blinks (Blue & Green paused)
            // 3 cycles of (130ms ON + 110ms OFF) = 720ms
            if (elapsed < 720) {
                unsigned long phase = elapsed % 240;
                applyLedOutputs(false, false, phase < 130);
            } else {
                ledMode = LED_MODE_IDLE;
            }
            return;
        }

        case LED_MODE_WIFI_CONNECTED: {
            // Cheerful Blue + Green 2x flash when Wi-Fi connects
            if (elapsed < 440) {
                unsigned long phase = elapsed % 220;
                bool on = phase < 120;
                applyLedOutputs(on, on, false);
            } else {
                ledMode = LED_MODE_IDLE;
            }
            return;
        }

        case LED_MODE_WRITE_SUCCESS: {
            // Blue -> Green -> Blue+Green cascade + solid Green hold
            if (elapsed < 120) {
                applyLedOutputs(false, true, false);
            } else if (elapsed < 240) {
                applyLedOutputs(true, false, false);
            } else if (elapsed < 380) {
                applyLedOutputs(true, true, false);
            } else if (elapsed < 1050) {
                applyLedOutputs(true, false, false);
            } else {
                ledMode = LED_MODE_IDLE;
            }
            return;
        }

        case LED_MODE_IDLE:
        default:
            break;
    }

    // Background / Idle LED states
    if (!rfidHealthy) {
        // RC522 Hardware Fault / Disconnected: Alternating Red <-> Blue warning
        bool redPhase = ((now / 220) % 2) == 0;
        applyLedOutputs(false, !redPhase, redPhase);
    } else if (isWriteArmPending) {
        // Card Writer Armed: Slow alternating Green <-> Blue
        bool greenPhase = ((now / 320) % 2) == 0;
        applyLedOutputs(greenPhase, !greenPhase, false);
    } else if (wifiOnline) {
        // Online Ready (Wi-Fi Connected + RC522 OK): Steady solid Blue
        applyLedOutputs(false, true, false);
    } else if (wifiConnectingFlag) {
        // Connecting to saved Wi-Fi: Medium Blue blink (250ms ON / 250ms OFF)
        applyLedOutputs(false, ((now / 250) % 2) == 0, false);
    } else {
        // Offline / AP-Only Mode: Slow Blue heartbeat pulse (220ms ON every 1500ms)
        applyLedOutputs(false, (now % 1500) < 220, false);
    }
}

// ------------------------------------------------------------------------------
// EEPROM LOAD / SAVE & MULTI-WIFI CREDENTIAL STORE
// ------------------------------------------------------------------------------
bool saveSettings() {
    settings.magic = EEPROM_MAGIC_V2;
    settings.version = EEPROM_VERSION_V2;
    if (settings.rfGainMode > RF_GAIN_48DB) {
        settings.rfGainMode = RF_GAIN_AUTO;
    }
    settings.crc32 = computeCRC32(
        reinterpret_cast<const uint8_t*>(&settings),
        sizeof(DeviceSettings) - sizeof(uint32_t)
    );
    EEPROM.put(0, settings);
    bool ok = EEPROM.commit();
    if (!ok) {
        Serial.println("[EEPROM] WARNING: EEPROM.commit() failed!");
    }
    return ok;
}

void initDefaultSettings() {
    memset(&settings, 0, sizeof(settings));
    settings.magic = EEPROM_MAGIC_V2;
    settings.version = EEPROM_VERSION_V2;
    settings.rfGainMode = RF_GAIN_AUTO;
    copyStrSafe(settings.backendUrl, sizeof(settings.backendUrl), DEFAULT_BACKEND);
    settings.nextPriority = 1;
}

int countSavedWifi() {
    int count = 0;
    for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
        if (settings.networks[i].used && strlen(settings.networks[i].ssid) > 0) {
            count++;
        }
    }
    return count;
}

int findSavedWifi(const char* ssid) {
    if (!ssid || strlen(ssid) == 0) return -1;
    for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
        if (settings.networks[i].used && strcmp(settings.networks[i].ssid, ssid) == 0) {
            return i;
        }
    }
    return -1;
}

int getMostRecentWifiSlot() {
    int bestIdx = -1;
    uint32_t bestPrio = 0;
    for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
        if (settings.networks[i].used && strlen(settings.networks[i].ssid) > 0) {
            if (bestIdx == -1 || settings.networks[i].priority >= bestPrio) {
                bestIdx = i;
                bestPrio = settings.networks[i].priority;
            }
        }
    }
    return bestIdx;
}

bool upsertSavedWifi(const char* ssid, const char* pass) {
    if (!ssid || strlen(ssid) == 0) return false;

    int slot = findSavedWifi(ssid);
    if (slot < 0) {
        // Find first empty slot
        for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
            if (!settings.networks[i].used) {
                slot = i;
                break;
            }
        }
    }
    if (slot < 0) {
        // All slots full: evict oldest (lowest priority) network
        uint32_t lowestPrio = UINT32_MAX;
        slot = 0;
        for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
            if (settings.networks[i].priority < lowestPrio) {
                lowestPrio = settings.networks[i].priority;
                slot = i;
            }
        }
    }

    copyStrSafe(settings.networks[slot].ssid, sizeof(settings.networks[slot].ssid), ssid);
    copyStrSafe(settings.networks[slot].pass, sizeof(settings.networks[slot].pass), pass ? pass : "");
    settings.networks[slot].used = 1;
    settings.networks[slot].priority = ++settings.nextPriority;

    return saveSettings();
}

void bumpSavedWifiPriority(int slot) {
    if (slot < 0 || slot >= MAX_WIFI_NETWORKS || !settings.networks[slot].used) return;
    settings.networks[slot].priority = ++settings.nextPriority;
    saveSettings();
}

bool removeSavedWifi(const char* ssid) {
    int slot = findSavedWifi(ssid);
    if (slot < 0) return false;
    memset(&settings.networks[slot], 0, sizeof(WifiCredential));
    return saveSettings();
}

bool clearAllSavedWifi() {
    memset(settings.networks, 0, sizeof(settings.networks));
    settings.nextPriority = 1;
    return saveSettings();
}

void loadSettings() {
    EEPROM.begin(EEPROM_SIZE);
    EEPROM.get(0, settings);

    uint32_t expectedCrc = computeCRC32(
        reinterpret_cast<const uint8_t*>(&settings),
        sizeof(DeviceSettings) - sizeof(uint32_t)
    );

    if (settings.magic == EEPROM_MAGIC_V2 &&
        settings.version == EEPROM_VERSION_V2 &&
        settings.crc32 == expectedCrc) {
        // Valid v2 settings — ensure NUL termination and valid backend URL
        settings.backendUrl[sizeof(settings.backendUrl) - 1] = '\0';
        bool fixed = false;
        if (!isValidHttpUrl(settings.backendUrl)) {
            copyStrSafe(settings.backendUrl, sizeof(settings.backendUrl), DEFAULT_BACKEND);
            fixed = true;
        }
        if (settings.rfGainMode > RF_GAIN_48DB) {
            settings.rfGainMode = RF_GAIN_AUTO;
            fixed = true;
        }
        for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
            settings.networks[i].ssid[sizeof(settings.networks[i].ssid) - 1] = '\0';
            settings.networks[i].pass[sizeof(settings.networks[i].pass) - 1] = '\0';
            if (settings.networks[i].used && strlen(settings.networks[i].ssid) == 0) {
                settings.networks[i].used = 0;
                fixed = true;
            }
        }
        if (fixed) saveSettings();
        Serial.println("[EEPROM] Loaded valid v2 settings.");
        return;
    }

    // Attempt seamless migration from v1 firmware EEPROM layout (magic == 0x56)
    LegacyDeviceSettingsV1 legacy;
    EEPROM.get(0, legacy);
    initDefaultSettings();

    if (legacy.magic == LEGACY_MAGIC_V1) {
        legacy.ssid[sizeof(legacy.ssid) - 1] = '\0';
        legacy.pass[sizeof(legacy.pass) - 1] = '\0';
        legacy.backendUrl[sizeof(legacy.backendUrl) - 1] = '\0';

        if (isValidHttpUrl(legacy.backendUrl) && strstr(legacy.backendUrl, "192.168.") == NULL) {
            copyStrSafe(settings.backendUrl, sizeof(settings.backendUrl), legacy.backendUrl);
        }
        if (strlen(legacy.ssid) > 0) {
            copyStrSafe(settings.networks[0].ssid, sizeof(settings.networks[0].ssid), legacy.ssid);
            copyStrSafe(settings.networks[0].pass, sizeof(settings.networks[0].pass), legacy.pass);
            settings.networks[0].used = 1;
            settings.networks[0].priority = ++settings.nextPriority;
            Serial.print("[EEPROM] Migrated v1 Wi-Fi credentials for: ");
            Serial.println(legacy.ssid);
        }
    } else {
        Serial.println("[EEPROM] Initialized fresh v2 settings.");
    }

    saveSettings();
}

// ------------------------------------------------------------------------------
// HTTP / TLS PERSISTENT CONNECTION MANAGEMENT
// ------------------------------------------------------------------------------
String extractOrigin(const String& url) {
    int schemeEnd = url.indexOf("://");
    if (schemeEnd < 0) return "";
    int pathStart = url.indexOf('/', schemeEnd + 3);
    if (pathStart < 0) return url;
    return url.substring(0, pathStart);
}

void resetHttpConnections() {
    persistentHttp.end();
    persistentSecureClient.stop();
    persistentPlainClient.stop();
    lastHttpOrigin = "";
}

void configurePersistentClients() {
    persistentSecureClient.setInsecure();
    // 4096B recv / 1024B xmit handles standard TLS records safely on Vercel/Cloudflare
    // while keeping ample ESP8266 heap free (~30KB+ free).
    persistentSecureClient.setBufferSizes(4096, 1024);
    persistentSecureClient.setSession(&tlsSession);
    persistentSecureClient.setTimeout(HTTP_SCAN_TIMEOUT_MS);
    persistentPlainClient.setTimeout(HTTP_SCAN_TIMEOUT_MS);
}

bool beginPersistentHttp(const String& url, uint16_t timeoutMs) {
    String origin = extractOrigin(url);
    if (origin != lastHttpOrigin) {
        resetHttpConnections();
        lastHttpOrigin = origin;
    }

    bool isHttps = url.startsWith("https://");
    persistentHttp.setReuse(true);
    persistentHttp.setTimeout(timeoutMs);
    persistentHttp.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);

    if (isHttps) {
        persistentSecureClient.setTimeout(timeoutMs);
        return persistentHttp.begin(persistentSecureClient, url);
    } else {
        persistentPlainClient.setTimeout(timeoutMs);
        return persistentHttp.begin(persistentPlainClient, url);
    }
}

// ------------------------------------------------------------------------------
// NON-BLOCKING WI-FI MANAGER
// ------------------------------------------------------------------------------
const char* wifiStateLabel() {
    switch (wifiState) {
        case WM_CONNECTED:      return "CONNECTED";
        case WM_CONNECTING:     return "CONNECTING";
        case WM_SCANNING_SAVED: return "SCANNING";
        case WM_WAIT_RETRY:     return "AP_ONLY";
        case WM_IDLE_NO_CREDS:
        default:                return "AP_ONLY";
    }
}

void startWifiConnect(const char* ssid, const char* pass) {
    if (!ssid || strlen(ssid) == 0) return;

    manualDisconnect = false;
    currentTargetSsid = String(ssid);
    wifiState = WM_CONNECTING;
    wifiStateStartMs = millis();
    wifiOnline = false;
    wifiConnectingFlag = true;

    resetHttpConnections();
    WiFi.disconnect(false);
    WiFi.begin(ssid, (pass && strlen(pass) > 0) ? pass : nullptr);

    Serial.print("[Wi-Fi] Connecting to: ");
    Serial.println(ssid);
}

void disconnectWifiSta(bool isManual) {
    manualDisconnect = isManual;
    currentTargetSsid = "";
    resetHttpConnections();
    WiFi.disconnect(false); // Disconnects STA only; keeps College-RFID-AP alive!
    wifiOnline = false;
    wifiConnectingFlag = false;
    wifiState = (countSavedWifi() > 0 && !isManual) ? WM_WAIT_RETRY : WM_IDLE_NO_CREDS;
    wifiStateStartMs = millis();
}

void updateWifiManager() {
    unsigned long now = millis();
    wl_status_t st = WiFi.status();

    // Handle live transition to CONNECTED from any non-connected state
    if (st == WL_CONNECTED) {
        if (wifiState != WM_CONNECTED) {
            wifiState = WM_CONNECTED;
            wifiOnline = true;
            wifiConnectingFlag = false;
            lastFailedSsid = "";

            String joinedSsid = WiFi.SSID();
            int slot = findSavedWifi(joinedSsid.c_str());
            if (slot >= 0) {
                bumpSavedWifiPriority(slot);
            }

            // Trigger first write-queue check ~2.5s after connecting (also warms up TLS!)
            lastWebPollMillis = now - (WRITE_POLL_INTERVAL_MS - 2500);

            Serial.print("[Wi-Fi] CONNECTED! SSID=");
            Serial.print(joinedSsid);
            Serial.print(" | IP=");
            Serial.print(WiFi.localIP());
            Serial.print(" | RSSI=");
            Serial.print(WiFi.RSSI());
            Serial.println(" dBm");

            ledShowWifiJoined();
        }
        return;
    }

    // Not currently connected
    wifiOnline = false;

    if (wifiState == WM_CONNECTED) {
        // Connection just dropped!
        Serial.println("[Wi-Fi] Connection lost. Will search for saved networks...");
        resetHttpConnections();
        wifiConnectingFlag = false;
        if (!manualDisconnect && countSavedWifi() > 0) {
            wifiState = WM_WAIT_RETRY;
            wifiStateStartMs = now - (WIFI_RETRY_BACKOFF_MS - 3000); // Try scan in 3s
        } else {
            wifiState = WM_IDLE_NO_CREDS;
        }
        return;
    }

    if (manualDisconnect || countSavedWifi() == 0) {
        wifiConnectingFlag = false;
        wifiState = WM_IDLE_NO_CREDS;
        return;
    }

    if (wifiState == WM_CONNECTING) {
        wifiConnectingFlag = true;
        bool failedFast = (st == WL_NO_SSID_AVAIL || st == WL_CONNECT_FAILED || st == WL_WRONG_PASSWORD);
        if (failedFast || (now - wifiStateStartMs >= WIFI_CONNECT_TIMEOUT_MS)) {
            Serial.print("[Wi-Fi] Could not connect to '");
            Serial.print(currentTargetSsid);
            Serial.print("' (status=");
            Serial.print((int)st);
            Serial.println("). Stopping STA retries to keep AP stable.");

            lastFailedSsid = currentTargetSsid;
            WiFi.disconnect(false);
            wifiConnectingFlag = false;

            if (countSavedWifi() > 1 && !webScanRequested) {
                // Scan once asynchronously to see if another saved network is in range
                WiFi.scanDelete();
                WiFi.scanNetworks(true);
                wifiState = WM_SCANNING_SAVED;
                wifiStateStartMs = now;
            } else {
                wifiState = WM_WAIT_RETRY;
                wifiStateStartMs = now;
            }
        }
        return;
    }

    if (wifiState == WM_SCANNING_SAVED) {
        if (webScanRequested) {
            // Yield scan ownership to user's web UI scan
            wifiState = WM_WAIT_RETRY;
            wifiStateStartMs = now;
            return;
        }
        int n = WiFi.scanComplete();
        if (n == WIFI_SCAN_RUNNING) {
            return; // Still scanning asynchronously, loop stays fast!
        }
        if (n >= 0) {
            int bestSlot = -1;
            int32_t bestRssi = -1000;
            int fallbackSlot = -1;
            int32_t fallbackRssi = -1000;

            for (int i = 0; i < n; i++) {
                String found = WiFi.SSID(i);
                int slot = findSavedWifi(found.c_str());
                if (slot >= 0) {
                    int32_t rssi = WiFi.RSSI(i);
                    if (found != lastFailedSsid && rssi > bestRssi) {
                        bestRssi = rssi;
                        bestSlot = slot;
                    }
                    if (rssi > fallbackRssi) {
                        fallbackRssi = rssi;
                        fallbackSlot = slot;
                    }
                }
            }
            WiFi.scanDelete();

            int pick = (bestSlot >= 0) ? bestSlot : fallbackSlot;
            if (pick >= 0) {
                lastFailedSsid = "";
                startWifiConnect(settings.networks[pick].ssid, settings.networks[pick].pass);
                return;
            }
        }
        // None of the saved networks are currently in range — rest quietly so AP stays rock-solid
        wifiState = WM_WAIT_RETRY;
        wifiStateStartMs = now;
        return;
    }

    if (wifiState == WM_WAIT_RETRY) {
        wifiConnectingFlag = false;
        if (!webScanRequested && (now - wifiStateStartMs >= WIFI_RETRY_BACKOFF_MS)) {
            int savedCount = countSavedWifi();
            if (savedCount == 1) {
                int slot = getMostRecentWifiSlot();
                if (slot >= 0) {
                    startWifiConnect(settings.networks[slot].ssid, settings.networks[slot].pass);
                }
            } else if (savedCount > 1) {
                WiFi.scanDelete();
                WiFi.scanNetworks(true);
                wifiState = WM_SCANNING_SAVED;
                wifiStateStartMs = now;
            }
        }
    }
}

// ------------------------------------------------------------------------------
// RFID HELPERS, AUTO-GAIN, MULTI-CARD READ/WRITE & SELF-HEALING HEALTH CHECK
// ------------------------------------------------------------------------------
uint8_t gainMaskToDb(byte mask) {
    switch (mask & (0x07 << 4)) {
        case MFRC522::RxGain_18dB: return 18;
        case MFRC522::RxGain_23dB: return 23;
        case MFRC522::RxGain_33dB: return 33;
        case MFRC522::RxGain_38dB: return 38;
        case MFRC522::RxGain_43dB: return 43;
        case MFRC522::RxGain_48dB: return 48;
        default:                   return 33;
    }
}

byte gainModeToMask(uint16_t mode) {
    switch (mode) {
        case RF_GAIN_18DB: return MFRC522::RxGain_18dB;
        case RF_GAIN_23DB: return MFRC522::RxGain_23dB;
        case RF_GAIN_33DB: return MFRC522::RxGain_33dB;
        case RF_GAIN_38DB: return MFRC522::RxGain_38dB;
        case RF_GAIN_43DB: return MFRC522::RxGain_43dB;
        case RF_GAIN_48DB: return MFRC522::RxGain_48dB;
        case RF_GAIN_AUTO:
        default:           return MFRC522::RxGain_33dB;
    }
}

void applyRxGain(byte mask) {
    currentRxGainMask = mask;
    rfid.PCD_SetAntennaGain(mask);
}

void pulseRFField(uint16_t offMs = 15, uint16_t onMs = 10) {
    rfid.PCD_StopCrypto1();
    rfid.PCD_AntennaOff();
    delay(offMs);
    rfid.PCD_AntennaOn();
    delay(onMs);
}

bool isRFIDCommunicating() {
    byte v = rfid.PCD_ReadRegister(rfid.VersionReg);
    rfidChipVersion = v;
    return (v != 0x00 && v != 0xFF);
}

void initRFIDReader() {
    rfid.PCD_Init();
    delay(20);
    // Extend internal MFRC522 timeout from 25ms (0x03E8) to 50ms (0x07D0)
    // so slower clone card EEPROMs never time out during reads or writes.
    rfid.PCD_WriteRegister(rfid.TReloadRegH, 0x07);
    rfid.PCD_WriteRegister(rfid.TReloadRegL, 0xD0);

    autoGainIdx = 0;
    lastAutoGainStepMs = millis();
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        applyRxGain(AUTO_GAIN_STEPS[0]); // Start at MFRC522 default 33dB (no saturation!)
    } else {
        applyRxGain(gainModeToMask(settings.rfGainMode));
    }

    rfidHealthy = isRFIDCommunicating();
    rfidConsecutiveFails = rfidHealthy ? 0 : 1;
}

void checkRFIDStatus() {
    unsigned long now = millis();
    if (now - lastRFIDCheckMillis < RFID_HEALTH_INTERVAL_MS) return;
    lastRFIDCheckMillis = now;

    if (isRFIDCommunicating()) {
        if (!rfidHealthy) {
            Serial.println("[RFID] MFRC522 communication restored!");
        }
        rfidHealthy = true;
        rfidConsecutiveFails = 0;
    } else {
        rfidConsecutiveFails++;
        if (rfidConsecutiveFails >= 2) {
            if (rfidHealthy) {
                Serial.println("[RFID] WARNING: MFRC522 not responding! Attempting auto-recovery...");
            }
            rfidHealthy = false;
            initRFIDReader();
            if (rfidHealthy) {
                Serial.println("[RFID] Auto-recovery succeeded!");
            }
        }
    }
}

String getNormalizedUID(const MFRC522::Uid* uid) {
    char buf[24];
    size_t pos = 0;
    for (byte i = 0; i < uid->size && pos + 2 < sizeof(buf); i++) {
        pos += snprintf(buf + pos, sizeof(buf) - pos, "%02X", uid->uidByte[i]);
    }
    buf[pos] = '\0';
    return String(buf);
}

String formatHexByte(byte val) {
    char buf[6];
    snprintf(buf, sizeof(buf), "0x%02X", val);
    return String(buf);
}

void recordCardDiagnostics(byte sak) {
    MFRC522::PICC_Type piccType = rfid.PICC_GetType(sak);
    lastCardType = String(rfid.PICC_GetTypeName(piccType));
    lastCardSak = formatHexByte(sak);
}

bool isUltralightOrNtag(byte sak) {
    return (rfid.PICC_GetType(sak) == MFRC522::PICC_TYPE_MIFARE_UL);
}

bool isReadOnlyIso4Card(byte sak) {
    MFRC522::PICC_Type piccType = rfid.PICC_GetType(sak);
    return (piccType == MFRC522::PICC_TYPE_ISO_14443_4 ||
            piccType == MFRC522::PICC_TYPE_ISO_18092 ||
            piccType == MFRC522::PICC_TYPE_MIFARE_DESFIRE);
}

bool probeCardPresence(bool useWakeup) {
    byte bufferATQA[2];
    byte bufferSize = sizeof(bufferATQA);
    rfid.PCD_WriteRegister(rfid.TxModeReg, 0x00);
    rfid.PCD_WriteRegister(rfid.RxModeReg, 0x00);
    rfid.PCD_WriteRegister(rfid.ModWidthReg, 0x26);
    MFRC522::StatusCode st = useWakeup
        ? rfid.PICC_WakeupA(bufferATQA, &bufferSize)
        : rfid.PICC_RequestA(bufferATQA, &bufferSize);
    return (st == MFRC522::STATUS_OK || st == MFRC522::STATUS_COLLISION);
}

/**
 * Smart card detection & anti-saturation gain lock.
 * - In AUTO gain mode, sweeps 33dB -> 23dB -> 38dB -> 18dB -> 43dB while idle
 *   so BOTH strong/close cards (which saturate at 43dB) and weak keyfobs read reliably!
 * - If a card answers ATQA but PICC_Select fails (marginal/saturated coupling),
 *   immediately tries neighboring gains to lock cleanly on the first tap.
 */
bool detectAndSelectCard(bool allowWakeup) {
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        unsigned long now = millis();
        if (now - lastAutoGainStepMs >= AUTO_GAIN_DWELL_MS) {
            lastAutoGainStepMs = now;
            autoGainIdx = (autoGainIdx + 1) % AUTO_GAIN_STEP_COUNT;
            applyRxGain(AUTO_GAIN_STEPS[autoGainIdx]);
        }
    }

    bool present = probeCardPresence(false);
    if (!present && allowWakeup) {
        present = probeCardPresence(true);
    }
    if (!present) {
        return false;
    }

    if (rfid.PICC_ReadCardSerial()) {
        return true;
    }

    // Card responded to ATQA, but PICC_Select failed (often receiver saturation or weak coupling).
    // Immediately sweep alternative gains to lock onto the card cleanly!
    rfid.PCD_StopCrypto1();
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        for (uint8_t i = 0; i < AUTO_GAIN_STEP_COUNT; i++) {
            byte tryGain = AUTO_GAIN_STEPS[i];
            if (tryGain == currentRxGainMask) continue;
            applyRxGain(tryGain);
            delay(4);
            if (probeCardPresence(true) && rfid.PICC_ReadCardSerial()) {
                autoGainIdx = i;
                lastAutoGainStepMs = millis();
                Serial.print("[RFID] Locked marginal card at ");
                Serial.print(gainMaskToDb(tryGain));
                Serial.println(" dB");
                return true;
            }
            rfid.PCD_StopCrypto1();
        }
    } else {
        delay(5);
        if (probeCardPresence(true) && rfid.PICC_ReadCardSerial()) {
            return true;
        }
        rfid.PCD_StopCrypto1();
    }
    return false;
}

/**
 * Re-wakes and re-selects the card currently on the reader (required after any
 * failed MIFARE Classic authentication or write, which puts the card into HALT).
 */
bool reselectCurrentCard(bool doRfPulse) {
    rfid.PCD_StopCrypto1();
    if (doRfPulse) {
        pulseRFField(14, 10);
    }
    if (probeCardPresence(true) && rfid.PICC_ReadCardSerial()) {
        return true;
    }
    if (!doRfPulse) {
        pulseRFField(16, 12);
        if (probeCardPresence(false) && rfid.PICC_ReadCardSerial()) {
            return true;
        }
        if (probeCardPresence(true) && rfid.PICC_ReadCardSerial()) {
            return true;
        }
    }
    return false;
}

struct ClassicAuthCandidate {
    byte cmd;
    byte keyBytes[6];
    const char* label;
};

const ClassicAuthCandidate CLASSIC_AUTH_KEYS[] = {
    { MFRC522::PICC_CMD_MF_AUTH_KEY_A, { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF }, "KeyA-FF"   },
    { MFRC522::PICC_CMD_MF_AUTH_KEY_B, { 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF }, "KeyB-FF"   },
    { MFRC522::PICC_CMD_MF_AUTH_KEY_A, { 0xD3, 0xF7, 0xD3, 0xF7, 0xD3, 0xF7 }, "KeyA-NDEF" },
    { MFRC522::PICC_CMD_MF_AUTH_KEY_A, { 0xA0, 0xA1, 0xA2, 0xA3, 0xA4, 0xA5 }, "KeyA-MAD"  },
    { MFRC522::PICC_CMD_MF_AUTH_KEY_A, { 0x00, 0x00, 0x00, 0x00, 0x00, 0x00 }, "KeyA-00"   }
};
const uint8_t CLASSIC_AUTH_KEY_COUNT = sizeof(CLASSIC_AUTH_KEYS) / sizeof(CLASSIC_AUTH_KEYS[0]);

String parseBlockAscii(const byte* buffer, byte len) {
    char clean[17];
    size_t pos = 0;
    for (byte i = 0; i < len && pos < 16; i++) {
        if (buffer[i] >= 32 && buffer[i] <= 126) {
            clean[pos++] = (char)buffer[i];
        }
    }
    clean[pos] = '\0';
    String result(clean);
    result.trim();
    return result;
}

/**
 * Multi-card, multi-key, auto-retrying Card Writer with read-back verification.
 * Supports:
 *   - MIFARE Classic 1K / 4K / Mini & clone SAKs (writes Sector 1, Block 4)
 *   - MIFARE Ultralight / NTAG213 / NTAG215 / NTAG216 (writes 4x4-byte pages 4..7)
 */
bool writeCardData(byte blockAddr, const String& text, String& verifiedOut, String& errorOut) {
    verifiedOut = "";
    errorOut = "";
    recordCardDiagnostics(rfid.uid.sak);

    if (isReadOnlyIso4Card(rfid.uid.sak)) {
        errorOut = "Card is read-only (" + lastCardType + ", SAK " + lastCardSak +
                   "). Use its UID as RFID Code in Admin.";
        Serial.print("[WRITER] ");
        Serial.println(errorOut);
        return false;
    }

    byte buffer[16];
    memset(buffer, ' ', 16);
    size_t len = text.length();
    if (len > 16) len = 16;
    memcpy(buffer, text.c_str(), len);

    // Build gain fallback schedule starting with the gain that just detected the card
    byte gainSchedule[6];
    uint8_t gainCount = 0;
    gainSchedule[gainCount++] = currentRxGainMask;
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        for (uint8_t i = 0; i < AUTO_GAIN_STEP_COUNT && gainCount < 6; i++) {
            if (AUTO_GAIN_STEPS[i] != currentRxGainMask) {
                gainSchedule[gainCount++] = AUTO_GAIN_STEPS[i];
            }
        }
    } else {
        // In manual gain mode, still retry up to 4 times at the chosen gain
        while (gainCount < 4) {
            gainSchedule[gainCount++] = currentRxGainMask;
        }
    }

    // ---- PATH 1: MIFARE ULTRALIGHT / NTAG213 / NTAG215 / NTAG216 (4-byte pages 4..7) ----
    if (isUltralightOrNtag(rfid.uid.sak)) {
        Serial.println("[WRITER] Detected MIFARE Ultralight / NTAG — writing pages 4..7");
        for (uint8_t attempt = 0; attempt < gainCount && attempt < 5; attempt++) {
            if (attempt > 0) {
                delay(45);
                applyRxGain(gainSchedule[attempt]);
                if (!reselectCurrentCard(attempt >= 2)) {
                    errorOut = "Card moved away during Ultralight/NTAG write";
                    continue;
                }
            }

            bool allPagesOk = true;
            MFRC522::StatusCode lastSt = MFRC522::STATUS_OK;
            for (byte p = 0; p < 4; p++) {
                lastSt = rfid.MIFARE_Ultralight_Write(4 + p, &buffer[p * 4], 4);
                if (lastSt != MFRC522::STATUS_OK) {
                    allPagesOk = false;
                    errorOut = "NTAG/UL page " + String(4 + p) + " write failed (" +
                               String(rfid.GetStatusCodeName(lastSt)) + ")";
                    Serial.print("[WRITER] Attempt "); Serial.print(attempt + 1);
                    Serial.print(" @ "); Serial.print(gainMaskToDb(currentRxGainMask));
                    Serial.print("dB: "); Serial.println(errorOut);
                    break;
                }
            }

            if (allPagesOk) {
                byte readBuf[18];
                byte readLen = sizeof(readBuf);
                lastSt = rfid.MIFARE_Read(4, readBuf, &readLen);
                if (lastSt == MFRC522::STATUS_OK) {
                    String readBack = parseBlockAscii(readBuf, 16);
                    if (readBack == text) {
                        verifiedOut = readBack;
                        errorOut = "";
                        return true;
                    }
                    errorOut = "Verify mismatch (read back '" + readBack + "')";
                } else {
                    errorOut = "Verify read failed (" + String(rfid.GetStatusCodeName(lastSt)) + ")";
                }
            }
            yield();
        }
        return false;
    }

    // ---- PATH 2: MIFARE CLASSIC (1K / 4K / Mini / Clone SAK) — Sector 1, Block 4 ----
    byte sector = blockAddr / 4;
    byte trailerBlock = (sector * 4) + 3;

    for (uint8_t attempt = 0; attempt < gainCount && attempt < 5; attempt++) {
        if (attempt > 0) {
            delay(50); // Let hand & card settle flat on reader antenna
            applyRxGain(gainSchedule[attempt]);
            if (!reselectCurrentCard(attempt >= 2)) {
                errorOut = "Card moved away before write completed — keep card flat on reader";
                Serial.print("[WRITER] Attempt "); Serial.print(attempt + 1);
                Serial.println(": card not present during re-select");
                continue;
            }
        }

        // Try standard factory keys (all 5 on attempt 0; top 3 on retries for speed)
        uint8_t keysToTry = (attempt == 0) ? CLASSIC_AUTH_KEY_COUNT : 3;
        MFRC522::StatusCode authSt = MFRC522::STATUS_ERROR;
        bool authed = false;
        const char* matchedKeyLabel = "";

        for (uint8_t k = 0; k < keysToTry; k++) {
            if (k > 0) {
                // Failed MIFARE Classic auth halts the card — must re-select before next key!
                if (!reselectCurrentCard(false)) {
                    break;
                }
            }

            MFRC522::MIFARE_Key tryKey;
            memcpy(tryKey.keyByte, CLASSIC_AUTH_KEYS[k].keyBytes, 6);
            authSt = rfid.PCD_Authenticate(
                CLASSIC_AUTH_KEYS[k].cmd,
                trailerBlock,
                &tryKey,
                &(rfid.uid)
            );
            if (authSt == MFRC522::STATUS_OK) {
                authed = true;
                matchedKeyLabel = CLASSIC_AUTH_KEYS[k].label;
                break;
            }
        }

        if (!authed) {
            errorOut = "Auth Sector 1 failed (" + String(rfid.GetStatusCodeName(authSt)) +
                       ") [" + lastCardType + ", SAK " + lastCardSak + "]";
            Serial.print("[WRITER] Attempt "); Serial.print(attempt + 1);
            Serial.print(" @ "); Serial.print(gainMaskToDb(currentRxGainMask));
            Serial.print("dB: "); Serial.println(errorOut);
            yield();
            continue;
        }

        MFRC522::StatusCode writeSt = rfid.MIFARE_Write(blockAddr, buffer, 16);
        if (writeSt != MFRC522::STATUS_OK) {
            errorOut = "Write Block " + String(blockAddr) + " failed (" +
                       String(rfid.GetStatusCodeName(writeSt)) + ")";
            if (writeSt == MFRC522::STATUS_MIFARE_NACK) {
                errorOut += " — block locked or weak RF coupling";
            }
            Serial.print("[WRITER] Attempt "); Serial.print(attempt + 1);
            Serial.print(" ("); Serial.print(matchedKeyLabel);
            Serial.print(" @ "); Serial.print(gainMaskToDb(currentRxGainMask));
            Serial.print("dB): "); Serial.println(errorOut);
            yield();
            continue;
        }

        // Verify immediately while STILL authenticated (no redundant PCD_Authenticate!)
        byte readBuf[18];
        byte readLen = sizeof(readBuf);
        MFRC522::StatusCode readSt = rfid.MIFARE_Read(blockAddr, readBuf, &readLen);
        if (readSt == MFRC522::STATUS_OK) {
            String readBack = parseBlockAscii(readBuf, 16);
            if (readBack == text) {
                verifiedOut = readBack;
                errorOut = "";
                Serial.print("[WRITER] Verified via ");
                Serial.print(matchedKeyLabel);
                Serial.print(" @ ");
                Serial.print(gainMaskToDb(currentRxGainMask));
                Serial.println(" dB");
                return true;
            }
            errorOut = "Verify mismatch (expected '" + text + "', read '" + readBack + "')";
        } else {
            errorOut = "Verify read failed (" + String(rfid.GetStatusCodeName(readSt)) + ")";
        }

        Serial.print("[WRITER] Attempt "); Serial.print(attempt + 1);
        Serial.print(": "); Serial.println(errorOut);
        yield();
    }

    return false;
}

/**
 * Multi-card, fast-path Card Reader with automatic fallback for Ultralight/NTAG,
 * NDEF-formatted Classic cards, and marginal fringe taps.
 */
String readCardData(byte blockAddr) {
    recordCardDiagnostics(rfid.uid.sak);

    if (isReadOnlyIso4Card(rfid.uid.sak)) {
        return "";
    }

    byte buffer[18];
    byte byteCount = sizeof(buffer);

    // Path 1: MIFARE Ultralight / NTAG213/215/216 (pages 4..7 = 16 bytes, no auth)
    if (isUltralightOrNtag(rfid.uid.sak)) {
        for (uint8_t attempt = 0; attempt < 2; attempt++) {
            if (attempt > 0) {
                delay(20);
                if (!reselectCurrentCard(false)) break;
            }
            byteCount = sizeof(buffer);
            if (rfid.MIFARE_Read(4, buffer, &byteCount) == MFRC522::STATUS_OK) {
                return parseBlockAscii(buffer, 16);
            }
        }
        return "";
    }

    // Path 2: MIFARE Classic (Fast path: KeyA-FF at current gain -> <5ms!)
    byte sector = blockAddr / 4;
    byte trailerBlock = (sector * 4) + 3;

    if (rfid.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, trailerBlock, &defaultKey, &(rfid.uid)) == MFRC522::STATUS_OK) {
        byteCount = sizeof(buffer);
        if (rfid.MIFARE_Read(blockAddr, buffer, &byteCount) == MFRC522::STATUS_OK) {
            return parseBlockAscii(buffer, 16);
        }
    }

    // Fallback rescue: card may have been on the edge of the field, saturated, or NDEF-keyed.
    // Wait briefly, switch to safe 33dB/23dB if in AUTO, re-select, and try KeyA-FF / KeyA-NDEF / KeyB-FF.
    delay(25);
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        byte fallbackGain = (currentRxGainMask == MFRC522::RxGain_33dB)
            ? MFRC522::RxGain_23dB
            : MFRC522::RxGain_33dB;
        applyRxGain(fallbackGain);
    }

    for (uint8_t k = 0; k < 3; k++) {
        if (!reselectCurrentCard(false)) break;
        MFRC522::MIFARE_Key tryKey;
        memcpy(tryKey.keyByte, CLASSIC_AUTH_KEYS[k].keyBytes, 6);
        if (rfid.PCD_Authenticate(CLASSIC_AUTH_KEYS[k].cmd, trailerBlock, &tryKey, &(rfid.uid)) == MFRC522::STATUS_OK) {
            byteCount = sizeof(buffer);
            if (rfid.MIFARE_Read(blockAddr, buffer, &byteCount) == MFRC522::STATUS_OK) {
                return parseBlockAscii(buffer, 16);
            }
        }
    }

    return "";
}

// ------------------------------------------------------------------------------
// SEND ATTENDANCE SCAN TO WEBSITE API (KEEP-ALIVE + AUTO-RETRY + FAST LEDS)
// ------------------------------------------------------------------------------
String sendAttendanceScan(const String& uid, const String& writtenData) {
    unsigned long tStart = millis();

    Serial.println("------------------------------------");
    Serial.println("[SCAN] Card tapped at gate");
    Serial.print("  UID:  ");
    Serial.println(uid);
    Serial.print("  Data: ");
    Serial.println(writtenData.length() > 0 ? writtenData : "[Blank / Unwritten]");

    lastScannedUID = uid;
    lastScannedData = writtenData;

    if (WiFi.status() != WL_CONNECTED) {
        Serial.println("[SCAN] OFFLINE — Wi-Fi not connected.");
        Serial.println("------------------------------------");
        lastScanStatus = "OFFLINE_READ";
        lastStudentName = writtenData;
        lastLatencyMs = 0;
        ledShowError();
        return "{\"success\":false,\"status\":\"OFFLINE_SCAN\",\"message\":\"ESP is not connected to Wi-Fi\"}";
    }

    // Immediate visual feedback: Blue + Green dance starts right now while submitting!
    ledStartSubmitting();

    // Safely serialize outbound JSON via ArduinoJson (prevents malformed JSON)
#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument reqDoc;
#else
    StaticJsonDocument<256> reqDoc;
#endif
    reqDoc["device_id"] = DEVICE_ID;
    reqDoc["token"]     = DEVICE_TOKEN;
    reqDoc["card_uid"]  = uid;
    reqDoc["card_data"] = writtenData;

    String requestJson;
    requestJson.reserve(160);
    serializeJson(reqDoc, requestJson);

    String url(settings.backendUrl);
    int httpCode = -1;
    String responseBody;

    // Attempt 1 uses warm Keep-Alive connection; if server closed idle socket, retry ONCE cleanly!
    for (uint8_t attempt = 0; attempt < 2; attempt++) {
        if (!beginPersistentHttp(url, HTTP_SCAN_TIMEOUT_MS)) {
            resetHttpConnections();
            continue;
        }

        persistentHttp.addHeader("Content-Type", "application/json");
        persistentHttp.addHeader("X-Device-Id", DEVICE_ID);
        persistentHttp.addHeader("X-Device-Token", DEVICE_TOKEN);

        httpCode = persistentHttp.POST(requestJson);

        if (httpCode > 0) {
            responseBody = persistentHttp.getString();
            persistentHttp.end(); // Keeps socket alive when setReuse(true)
            break;
        }

        Serial.print("[HTTP] Attempt ");
        Serial.print(attempt + 1);
        Serial.print(" failed (");
        Serial.print(httpCode);
        Serial.print(": ");
        Serial.print(persistentHttp.errorToString(httpCode));
        Serial.println(")");

        // Stale socket or dropped connection: reset and retry once
        resetHttpConnections();
        yield();
    }

    lastLatencyMs = millis() - tStart;
    Serial.print("[HTTP] Code=");
    Serial.print(httpCode);
    Serial.print(" | Latency=");
    Serial.print(lastLatencyMs);
    Serial.println(" ms");

    if (httpCode <= 0 || httpCode >= 500) {
        lastScanStatus = "NETWORK_ERROR";
        Serial.println("[SCAN] NETWORK_ERROR");
        Serial.println("------------------------------------");
        ledShowError();
        return "{\"success\":false,\"status\":\"NETWORK_ERROR\",\"message\":\"Server unreachable or timeout (code " + String(httpCode) + ")\"}";
    }

#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument doc;
#else
    StaticJsonDocument<768> doc;
#endif

    DeserializationError err = deserializeJson(doc, responseBody);
    if (!err) {
        const char* status      = doc["status"] | "UNKNOWN";
        const char* studentName = doc["student_name"] | "";
        const char* msg         = doc["message"] | "";
        bool duplicateIgnored   = doc["duplicate_ignored"] | false;
        bool alreadyScanned     = doc["already_scanned"] | false;

        lastScanStatus = String(status);
        lastStudentName = String(studentName);

        Serial.print("  STATUS:  "); Serial.println(status);
        if (strlen(studentName) > 0) { Serial.print("  STUDENT: "); Serial.println(studentName); }
        if (strlen(msg) > 0)         { Serial.print("  MESSAGE: "); Serial.println(msg); }

        bool isDuplicate = duplicateIgnored || alreadyScanned || (strcmp(status, "ACTIVITY_SESSION") == 0);
        bool isSuccess = (doc["success"] == true) ||
                         (strcmp(status, "PRESENT") == 0) ||
                         (strcmp(status, "LATE") == 0) ||
                         (strcmp(status, "DEPARTED") == 0) ||
                         (strcmp(status, "LEFT_EARLY") == 0);

        if (isDuplicate) {
            ledShowDuplicate();
        } else if (isSuccess) {
            ledShowSuccess();
        } else {
            ledShowError();
        }
    } else {
        Serial.print("[SCAN] JSON parse error: ");
        Serial.println(err.c_str());
        lastScanStatus = "INVALID_RESPONSE";
        ledShowError();
    }

    Serial.println("------------------------------------");
    return responseBody;
}

// ------------------------------------------------------------------------------
// SMART NON-INTRUSIVE WEBSITE CARD-WRITE POLLING
// ------------------------------------------------------------------------------
String buildWriteApiUrl(bool withQuery) {
    String url(settings.backendUrl);
    int scanPos = url.indexOf("/scan");
    if (scanPos <= 0) return "";
    String base = url.substring(0, scanPos) + "/write";
    if (withQuery) {
        base += "?device_id=";
        base += DEVICE_ID;
        base += "&compact=1";
    }
    return base;
}

void pollWebsiteForCardWrite() {
    if (WiFi.status() != WL_CONNECTED || isWriteArmPending) return;
    if (ledMode != LED_MODE_IDLE) return;

    unsigned long now = millis();
    if (now - lastWebPollMillis < WRITE_POLL_INTERVAL_MS) return;
    // Never stall active gate traffic right after a student card tap
    if (lastScanMillis > 0 && (now - lastScanMillis < WRITE_POLL_AFTER_SCAN_MS)) return;

    lastWebPollMillis = now;

    String pollUrl = buildWriteApiUrl(true);
    if (pollUrl.length() == 0) return;

    if (!beginPersistentHttp(pollUrl, HTTP_POLL_TIMEOUT_MS)) {
        resetHttpConnections();
        return;
    }

    persistentHttp.addHeader("X-Device-Id", DEVICE_ID);
    persistentHttp.addHeader("X-Device-Token", DEVICE_TOKEN);

    int httpCode = persistentHttp.GET();
    String payload;
    if (httpCode == 200) {
        payload = persistentHttp.getString();
        persistentHttp.end();
    } else {
        // Non-200 or transport error: reset socket so unread error body never desyncs Keep-Alive
        resetHttpConnections();
        return;
    }

    if (payload.length() == 0) return;

#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument doc;
#else
    StaticJsonDocument<256> doc;
#endif
    if (!deserializeJson(doc, payload)) {
        bool pending = doc["pending"] | false;
        const char* targetCode = doc["data"] | "";
        if (pending && strlen(targetCode) > 0) {
            pendingWriteData = String(targetCode);
            pendingWriteData.trim();
            writeArmedFromWebsite = true;
            isWriteArmPending = true;
            lastWriteStatus = "ARMED";
            lastWriteError = "";
            pulseRFField(15, 10); // Wake up any card already resting on the antenna

            Serial.println("====================================");
            Serial.println(">>> WEBSITE COMMAND: WRITE CARD <<<");
            Serial.print("Target Code: ["); Serial.print(pendingWriteData); Serial.println("]");
            Serial.println("TAP RFID CARD ON READER NOW...");
            Serial.println("====================================");
        }
    }
}

void notifyWebsiteWriteStatus(const char* action, const String& uid, const String& writtenData) {
    if (WiFi.status() != WL_CONNECTED) return;

    String notifyUrl = buildWriteApiUrl(false);
    if (notifyUrl.length() == 0) return;

#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument reqDoc;
#else
    StaticJsonDocument<256> reqDoc;
#endif
    reqDoc["action"]        = action;
    reqDoc["device_id"]     = DEVICE_ID;
    if (uid.length() > 0)         reqDoc["uid"]           = uid;
    if (writtenData.length() > 0) reqDoc["data_to_write"] = writtenData;

    String reqBody;
    serializeJson(reqDoc, reqBody);

    for (uint8_t attempt = 0; attempt < 2; attempt++) {
        if (!beginPersistentHttp(notifyUrl, HTTP_SCAN_TIMEOUT_MS)) {
            resetHttpConnections();
            continue;
        }
        persistentHttp.addHeader("Content-Type", "application/json");
        persistentHttp.addHeader("X-Device-Id", DEVICE_ID);
        persistentHttp.addHeader("X-Device-Token", DEVICE_TOKEN);
        int code = persistentHttp.POST(reqBody);
        if (code > 0) {
            // Drain response body before end() so Keep-Alive socket stays in sync!
            (void)persistentHttp.getString();
            if (code >= 400) {
                resetHttpConnections();
            } else {
                persistentHttp.end();
            }
            return;
        }
        resetHttpConnections();
    }
}

// ------------------------------------------------------------------------------
// WEB SERVER ROUTE HANDLERS (192.168.4.1 & STATION IP)
// ------------------------------------------------------------------------------
void handleRoot() {
    server.send_P(200, "text/html", PAGE_INDEX);
}

void handleStatus() {
#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument doc;
#else
    StaticJsonDocument<2048> doc;
#endif

    bool connected = (WiFi.status() == WL_CONNECTED);
    String activeSsid = connected ? WiFi.SSID() : "";

    doc["wifi_connected"]     = connected;
    doc["wifi_state"]         = wifiStateLabel();
    doc["wifi_ssid"]          = activeSsid;
    doc["station_ip"]         = connected ? WiFi.localIP().toString() : "";
    doc["rssi"]               = connected ? WiFi.RSSI() : 0;
    doc["backend_url"]        = settings.backendUrl;
    doc["is_write_armed"]     = (bool)isWriteArmPending;
    doc["pending_write_data"] = pendingWriteData;
    doc["last_write_status"]  = lastWriteStatus;
    doc["last_write_error"]   = lastWriteError;
    doc["last_written_uid"]   = lastWrittenUID;
    doc["last_written_data"]  = lastWrittenData;
    doc["last_uid"]           = lastScannedUID;
    doc["last_data"]          = lastScannedData;
    doc["last_status"]        = lastScanStatus;
    doc["student_name"]       = lastStudentName;
    doc["last_card_type"]     = lastCardType;
    doc["last_card_sak"]      = lastCardSak;
    doc["rfid_communicating"] = (bool)rfidHealthy;
    doc["rfid_chip_ver"]      = formatHexByte(rfidChipVersion);
    doc["rf_gain_mode"]       = settings.rfGainMode;
    doc["rf_gain_db"]         = gainMaskToDb(currentRxGainMask);
    doc["last_latency_ms"]    = lastLatencyMs;
    doc["free_heap"]          = ESP.getFreeHeap();
    doc["uptime_sec"]         = millis() / 1000UL;

    // Sort saved networks by priority (most recent first); NEVER expose passwords!
    int order[MAX_WIFI_NETWORKS];
    int count = 0;
    for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
        if (settings.networks[i].used && strlen(settings.networks[i].ssid) > 0) {
            order[count++] = i;
        }
    }
    for (int i = 0; i < count - 1; i++) {
        for (int j = i + 1; j < count; j++) {
            if (settings.networks[order[j]].priority > settings.networks[order[i]].priority) {
                int tmp = order[i];
                order[i] = order[j];
                order[j] = tmp;
            }
        }
    }

    JsonArray savedArr = JSON_CREATE_ARRAY(doc, "saved_networks");
    for (int k = 0; k < count; k++) {
        int idx = order[k];
        JsonObject net = JSON_ADD_OBJECT(savedArr);
        net["ssid"]      = settings.networks[idx].ssid;
        net["has_pass"]  = (strlen(settings.networks[idx].pass) > 0);
        net["connected"] = (connected && activeSsid == settings.networks[idx].ssid);
    }

    String jsonStr;
    serializeJson(doc, jsonStr);
    server.send(200, "application/json", jsonStr);
}

void handleScanWifi() {
    int n = WiFi.scanComplete();

    if (n == WIFI_SCAN_FAILED) {
        // Start a non-blocking async scan so loop() and RFID scanning never freeze!
        webScanRequested = true;
        WiFi.scanNetworks(true);
        server.send(200, "application/json", "{\"scanning\":true,\"networks\":[]}");
        return;
    }

    if (n == WIFI_SCAN_RUNNING) {
        webScanRequested = true;
        server.send(200, "application/json", "{\"scanning\":true,\"networks\":[]}");
        return;
    }

    // Scan completed (n >= 0): deduplicate SSIDs keeping strongest RSSI
    webScanRequested = false;

#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
    JsonDocument doc;
#else
    StaticJsonDocument<2048> doc;
#endif
    doc["scanning"] = false;
    JsonArray arr = JSON_CREATE_ARRAY(doc, "networks");

    // Pick indices sorted by strongest RSSI first (cap at 15 networks to stay compact)
    const int MAX_REPORT = 15;
    int pickedIdx[MAX_REPORT];
    int pickedCount = 0;

    for (int i = 0; i < n; i++) {
        String ssid = WiFi.SSID(i);
        if (ssid.length() == 0) continue;

        int existing = -1;
        for (int j = 0; j < pickedCount; j++) {
            if (WiFi.SSID(pickedIdx[j]) == ssid) {
                existing = j;
                break;
            }
        }
        if (existing >= 0) {
            if (WiFi.RSSI(i) > WiFi.RSSI(pickedIdx[existing])) {
                pickedIdx[existing] = i;
            }
        } else if (pickedCount < MAX_REPORT) {
            pickedIdx[pickedCount++] = i;
        }
    }

    // Sort descending by RSSI
    for (int i = 0; i < pickedCount - 1; i++) {
        for (int j = i + 1; j < pickedCount; j++) {
            if (WiFi.RSSI(pickedIdx[j]) > WiFi.RSSI(pickedIdx[i])) {
                int tmp = pickedIdx[i];
                pickedIdx[i] = pickedIdx[j];
                pickedIdx[j] = tmp;
            }
        }
    }

    for (int k = 0; k < pickedCount; k++) {
        int i = pickedIdx[k];
        String ssid = WiFi.SSID(i);
        JsonObject obj = JSON_ADD_OBJECT(arr);
        obj["ssid"]      = ssid;
        obj["rssi"]      = WiFi.RSSI(i);
        obj["encrypted"] = (WiFi.encryptionType(i) != ENC_TYPE_NONE);
        obj["saved"]     = (findSavedWifi(ssid.c_str()) >= 0);
    }

    WiFi.scanDelete();

    String jsonStr;
    serializeJson(doc, jsonStr);
    server.send(200, "application/json", jsonStr);
}

void handleConnect() {
    if (!server.hasArg("ssid")) {
        server.send(400, "text/plain", "Missing SSID parameter");
        return;
    }

    String newSsid = server.arg("ssid");
    String newPass = server.arg("pass");
    newSsid.trim();

    if (newSsid.length() == 0 || newSsid.length() > 32) {
        server.send(400, "text/plain", "SSID must be 1-32 characters");
        return;
    }

    // If user left password blank for an already-saved network with a password, keep saved pass
    // unless they explicitly want an open network (only if not already saved with password).
    int existingSlot = findSavedWifi(newSsid.c_str());
    if (newPass.length() == 0 && existingSlot >= 0 && strlen(settings.networks[existingSlot].pass) > 0) {
        bumpSavedWifiPriority(existingSlot);
        startWifiConnect(settings.networks[existingSlot].ssid, settings.networks[existingSlot].pass);
        server.send(200, "text/plain", "Using saved password and connecting to " + newSsid + "...");
        return;
    }

    if (!upsertSavedWifi(newSsid.c_str(), newPass.c_str())) {
        server.send(500, "text/plain", "Failed to save Wi-Fi credentials to Flash");
        return;
    }

    startWifiConnect(newSsid.c_str(), newPass.c_str());
    server.send(200, "text/plain", "Saved to Flash! Connecting to " + newSsid + "...");
}

void handleConnectSavedWifi() {
    if (!server.hasArg("ssid")) {
        server.send(400, "text/plain", "Missing SSID parameter");
        return;
    }
    String ssid = server.arg("ssid");
    ssid.trim();
    int slot = findSavedWifi(ssid.c_str());
    if (slot < 0) {
        server.send(404, "text/plain", "Saved network not found");
        return;
    }
    bumpSavedWifiPriority(slot);
    startWifiConnect(settings.networks[slot].ssid, settings.networks[slot].pass);
    server.send(200, "text/plain", "Connecting to saved Wi-Fi: " + ssid + "...");
}

void handleForgetWifi() {
    if (!server.hasArg("ssid")) {
        server.send(400, "text/plain", "Missing SSID parameter");
        return;
    }
    String ssid = server.arg("ssid");
    ssid.trim();

    bool wasActive = (WiFi.status() == WL_CONNECTED && WiFi.SSID() == ssid) ||
                     (currentTargetSsid == ssid);

    if (!removeSavedWifi(ssid.c_str())) {
        server.send(404, "text/plain", "Network not found in saved list");
        return;
    }

    Serial.print("[Wi-Fi] Forgot saved network: ");
    Serial.println(ssid);

    if (wasActive) {
        disconnectWifiSta(false);
    }

    server.send(200, "text/plain", "Removed saved Wi-Fi: " + ssid);
}

void handleForgetAllWifi() {
    clearAllSavedWifi();
    disconnectWifiSta(true);
    Serial.println("[Wi-Fi] Cleared ALL saved Wi-Fi credentials (Backend URL preserved).");
    server.send(200, "text/plain", "All saved Wi-Fi passwords removed! AP portal remains active.");
}

void handleDisconnectWifi() {
    disconnectWifiSta(true);
    Serial.println("[Wi-Fi] Manually disconnected STA (AP remains active).");
    server.send(200, "text/plain", "Disconnected from Wi-Fi (saved passwords kept).");
}

void handleSetBackend() {
    if (!server.hasArg("url")) {
        server.send(400, "text/plain", "Missing URL parameter");
        return;
    }
    String newUrl = server.arg("url");
    newUrl.trim();
    if (!isValidHttpUrl(newUrl.c_str()) || newUrl.length() >= sizeof(settings.backendUrl)) {
        server.send(400, "text/plain", "Invalid URL (must start with http:// or https://)");
        return;
    }

    copyStrSafe(settings.backendUrl, sizeof(settings.backendUrl), newUrl.c_str());
    saveSettings();
    resetHttpConnections();
    server.send(200, "text/plain", "Backend URL saved: " + newUrl);
}

void handleResetBackend() {
    copyStrSafe(settings.backendUrl, sizeof(settings.backendUrl), DEFAULT_BACKEND);
    saveSettings();
    resetHttpConnections();
    server.send(200, "text/plain", "Backend URL reset to default: " + String(DEFAULT_BACKEND));
}

void handleArmWrite() {
    if (!server.hasArg("data")) {
        server.send(400, "text/plain", "Missing data parameter");
        return;
    }
    String data = server.arg("data");
    data.trim();
    if (data.length() == 0 || data.length() > 16) {
        server.send(400, "text/plain", "Card data must be 1-16 characters");
        return;
    }

    pendingWriteData = data;
    writeArmedFromWebsite = false;
    isWriteArmPending = true;
    lastWriteStatus = "ARMED";
    lastWriteError = "";
    // Briefly power-cycle RF field so any card already sitting on the reader wakes up fresh
    pulseRFField(15, 10);

    Serial.println("====================================");
    Serial.println(">>> CARD WRITER ARMED VIA WEBPAGE <<<");
    Serial.print("Target Code: ["); Serial.print(pendingWriteData); Serial.println("]");
    Serial.println("HOLD RFID CARD FLAT ON CENTER OF READER...");
    Serial.println("====================================");

    server.send(200, "text/plain", "ARMED");
}

void handleCancelWrite() {
    bool wasRemote = writeArmedFromWebsite;
    isWriteArmPending = false;
    writeArmedFromWebsite = false;
    pendingWriteData = "";
    lastWriteStatus = "IDLE";
    lastWriteError = "";
    if (wasRemote) {
        notifyWebsiteWriteStatus("cancel", "", "");
    }
    Serial.println("[WRITER] Armed card write cancelled.");
    server.send(200, "text/plain", "CANCELLED");
}

void handleSetRfGain() {
    if (!server.hasArg("mode")) {
        server.send(400, "text/plain", "Missing mode parameter (0=Auto, 1=18dB..6=48dB)");
        return;
    }
    int modeVal = server.arg("mode").toInt();
    if (modeVal < RF_GAIN_AUTO || modeVal > RF_GAIN_48DB) {
        server.send(400, "text/plain", "Invalid RF gain mode (must be 0-6)");
        return;
    }
    settings.rfGainMode = (uint16_t)modeVal;
    saveSettings();
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        autoGainIdx = 0;
        lastAutoGainStepMs = millis();
        applyRxGain(AUTO_GAIN_STEPS[0]);
        server.send(200, "text/plain", "RF Gain set to AUTO (sweeps 33/23/38/18/43 dB)");
    } else {
        byte mask = gainModeToMask(settings.rfGainMode);
        applyRxGain(mask);
        server.send(200, "text/plain", "RF Gain locked to " + String(gainMaskToDb(mask)) + " dB");
    }
}

void handleResetRfid() {
    initRFIDReader();
    pulseRFField(25, 15);
    Serial.print("[RFID] Manual RF reset triggered. Chip=");
    Serial.print(formatHexByte(rfidChipVersion));
    Serial.print(" Healthy=");
    Serial.println(rfidHealthy ? "YES" : "NO");
    server.send(200, "text/plain", rfidHealthy
        ? ("RC522 reset OK (chip " + formatHexByte(rfidChipVersion) + ", " + String(gainMaskToDb(currentRxGainMask)) + " dB)")
        : "RC522 reset failed — check 3.3V and SPI wiring!");
}

void handleApiSubmitAttendance() {
    String cardData = "";
    String uid = "6B452254";

    if (server.hasArg("data")) {
        cardData = server.arg("data");
    } else if (server.hasArg("code")) {
        cardData = server.arg("code");
    } else if (server.hasArg("card_data")) {
        cardData = server.arg("card_data");
    } else if (server.hasArg("plain")) {
        String body = server.arg("plain");
#if defined(ARDUINOJSON_VERSION_MAJOR) && (ARDUINOJSON_VERSION_MAJOR >= 7)
        JsonDocument reqDoc;
#else
        StaticJsonDocument<256> reqDoc;
#endif
        if (!deserializeJson(reqDoc, body)) {
            cardData = reqDoc["card_data"] | reqDoc["data"] | reqDoc["student_code"] | "";
            uid = reqDoc["card_uid"] | reqDoc["uid"] | uid;
        }
    }

    cardData.trim();
    if (cardData.length() == 0) {
        server.send(400, "application/json", "{\"success\":false,\"message\":\"Missing student code or card data parameter\"}");
        return;
    }

    Serial.println(">>> ATTENDANCE SUBMITTED VIA ESP API: " + cardData);
    String resultJson = sendAttendanceScan(uid, cardData);
    server.send(200, "application/json", resultJson);
}

// ------------------------------------------------------------------------------
// SETUP
// ------------------------------------------------------------------------------
void setup() {
    Serial.begin(115200);
    delay(250);

    // 1. Initialize Status LEDs safely & run brief boot self-test chase
    initStatusLEDs();
    playBootLedChase();

    for (byte i = 0; i < 6; i++) defaultKey.keyByte[i] = 0xFF;

    // 2. Load CRC32-verified Multi-Wi-Fi & Backend URL settings from EEPROM
    loadSettings();

    // 3. SPI & MFRC522 Initialization
    SPI.begin();
    initRFIDReader();

    // 4. Configure persistent Keep-Alive HTTP/HTTPS client
    configurePersistentClients();

    // 5. Start Access Point + Auto-Connect to saved Wi-Fi!
    WiFi.persistent(false);            // Prevent SDK flash conflicts with our EEPROM manager
    WiFi.setAutoReconnect(true);       // Auto-recover brief router drops
    WiFi.setSleepMode(WIFI_NONE_SLEEP);// Eliminates 100-300ms Wi-Fi modem-sleep latency!
    WiFi.mode(WIFI_AP_STA);
    WiFi.setOutputPower(17.5f);        // Keeps strong range while preventing 3.3V rail droop during RC522 writes
    WiFi.softAP(AP_SSID);              // Always reachable at 192.168.4.1

    int recentSlot = getMostRecentWifiSlot();
    if (recentSlot >= 0) {
        startWifiConnect(settings.networks[recentSlot].ssid, settings.networks[recentSlot].pass);
    } else {
        wifiState = WM_IDLE_NO_CREDS;
    }

    // 6. Start Ticker-driven LED state engine (20ms tick — animates live during HTTPS!)
    ledTicker.attach_ms(20, updateStatusLEDs);

    // 7. Register Web Portal & Wi-Fi Management Endpoints
    server.on("/", HTTP_GET, handleRoot);
    server.on("/status", HTTP_GET, handleStatus);
    server.on("/scan-wifi", HTTP_GET, handleScanWifi);
    server.on("/connect", HTTP_POST, handleConnect);
    server.on("/wifi/connect-saved", HTTP_POST, handleConnectSavedWifi);
    server.on("/wifi/forget", HTTP_POST, handleForgetWifi);
    server.on("/wifi/forget-all", HTTP_POST, handleForgetAllWifi);
    server.on("/wifi/disconnect", HTTP_POST, handleDisconnectWifi);
    server.on("/set-backend", HTTP_POST, handleSetBackend);
    server.on("/reset-backend", HTTP_POST, handleResetBackend);
    server.on("/arm-write", HTTP_POST, handleArmWrite);
    server.on("/cancel-write", HTTP_POST, handleCancelWrite);
    server.on("/set-rf-gain", HTTP_POST, handleSetRfGain);
    server.on("/reset-rfid", HTTP_POST, handleResetRfid);
    server.on("/api/submit-attendance", HTTP_ANY, handleApiSubmitAttendance);
    server.on("/scan", HTTP_ANY, handleApiSubmitAttendance);
    server.begin();

    // 8. Print Startup Diagnostics
    Serial.println();
    Serial.println("============================================");
    Serial.println("COLLEGE RFID ATTENDANCE & CARD WRITER v2.1");
    Serial.println("============================================");
    Serial.print("Device ID:      "); Serial.println(DEVICE_ID);
    Serial.print("RFID Reader:    "); Serial.print(rfidHealthy ? "OK" : "FAULT (Check SPI/3.3V wiring)");
    Serial.print(" (Chip "); Serial.print(formatHexByte(rfidChipVersion)); Serial.println(")");
    Serial.print("RF Gain Mode:   ");
    if (settings.rfGainMode == RF_GAIN_AUTO) {
        Serial.println("AUTO (33/23/38/18/43 dB)");
    } else {
        Serial.print(gainMaskToDb(currentRxGainMask)); Serial.println(" dB (Fixed)");
    }
    Serial.print("Access Point:   "); Serial.print(AP_SSID); Serial.println(" (http://192.168.4.1)");
    Serial.print("Backend URL:    "); Serial.println(settings.backendUrl);
    Serial.print("Saved Wi-Fi:    "); Serial.print(countSavedWifi()); Serial.println(" network(s)");
    for (int i = 0; i < MAX_WIFI_NETWORKS; i++) {
        if (settings.networks[i].used) {
            Serial.print("  - ");
            Serial.println(settings.networks[i].ssid);
        }
    }
    Serial.print("Free Heap:      "); Serial.print(ESP.getFreeHeap()); Serial.println(" bytes");
    Serial.println("============================================");
}

// ------------------------------------------------------------------------------
// MAIN LOOP (LOW-LATENCY, NON-BLOCKING IDLE)
// ------------------------------------------------------------------------------
void loop() {
    // 1. Handle Web Portal Requests (192.168.4.1 / Station IP)
    server.handleClient();

    // 2. Priority #1: Instant RFID Card Detection (auto-gain + anti-saturation + wakeup when armed)
    if (detectAndSelectCard(isWriteArmPending)) {
        String currentUID = getNormalizedUID(&(rfid.uid));
        recordCardDiagnostics(rfid.uid.sak);

        // ----------------------------------------------------------------------
        // BRANCH A: CARD WRITER MODE (from 192.168.4.1 or Website Admin)
        // ----------------------------------------------------------------------
        if (isWriteArmPending) {
            // Keep LEDs quiet & steady during physical RF EEPROM write to avoid 3.3V ripple
            ledStartWriting();
            Serial.println("------------------------------------");
            Serial.println("[WRITER] Writing data to card...");
            Serial.print("  UID:  "); Serial.println(currentUID);
            Serial.print("  Type: "); Serial.print(lastCardType);
            Serial.print(" (SAK "); Serial.print(lastCardSak); Serial.println(")");
            Serial.print("  Gain: "); Serial.print(gainMaskToDb(currentRxGainMask)); Serial.println(" dB");
            Serial.print("  Data: "); Serial.println(pendingWriteData);

            String verifiedData = "";
            String writeErr = "";
            bool writeOk = writeCardData(TARGET_DATA_BLOCK, pendingWriteData, verifiedData, writeErr);

            rfid.PICC_HaltA();
            rfid.PCD_StopCrypto1();

            if (writeOk) {
                lastWriteStatus = "SUCCESS";
                lastWriteError = "";
                lastWrittenUID = currentUID;
                lastWrittenData = verifiedData;
                lastScannedUID = currentUID;
                lastScannedData = verifiedData;

                Serial.println("[WRITER] SUCCESS — Card written & verified!");
                Serial.print("  Verified: "); Serial.println(verifiedData);
                Serial.println("------------------------------------");

                notifyWebsiteWriteStatus("complete", currentUID, verifiedData);
                ledShowWriteSuccess();
            } else {
                lastWriteStatus = "FAILED";
                lastWriteError = writeErr.length() > 0 ? writeErr : "Write failed — hold card flat on reader";
                lastScannedUID = currentUID;

                Serial.print("[WRITER] FAILED: ");
                Serial.println(lastWriteError);
                Serial.println("------------------------------------");

                if (writeArmedFromWebsite) {
                    notifyWebsiteWriteStatus("failed", currentUID, pendingWriteData);
                }
                ledShowError();
            }

            isWriteArmPending = false;
            writeArmedFromWebsite = false;
            pendingWriteData = "";
            lastScanMillis = millis();
            lastWebPollMillis = millis();
            yield();
            return;
        }

        // ----------------------------------------------------------------------
        // BRANCH B: ATTENDANCE SCAN MODE
        // ----------------------------------------------------------------------
        unsigned long now = millis();
        // Fast UID debounce BEFORE authenticating Block 4 (saves ~50ms on resting card)
        if (currentUID == lastScannedUID && (now - lastScanMillis < SCAN_DEBOUNCE_MS)) {
            rfid.PICC_HaltA();
            rfid.PCD_StopCrypto1();
            yield();
            return;
        }

        // Read burned RFID Code (supports MIFARE Classic + NDEF keys + Ultralight/NTAG + retry!)
        String writtenData = readCardData(TARGET_DATA_BLOCK);

        // Release card immediately before network I/O so SPI bus is clean
        rfid.PICC_HaltA();
        rfid.PCD_StopCrypto1();

        sendAttendanceScan(currentUID, writtenData);

        // Timestamp AFTER submit completes so holding card during network call never double-scans
        lastScanMillis = millis();
        lastWebPollMillis = lastScanMillis;
        yield();
        return;
    }

    // 3. Manage Saved Wi-Fi Auto-Reconnect (non-blocking)
    updateWifiManager();

    // 4. Periodic RC522 SPI Health Check & Auto-Recovery
    checkRFIDStatus();

    // 5. Smart Background Poll for Website Card-Write Commands
    pollWebsiteForCardWrite();

    yield();
}
