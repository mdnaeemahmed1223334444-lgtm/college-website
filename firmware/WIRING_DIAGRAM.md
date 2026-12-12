# ESP8266 & ESP32 RFID (RC522) + Status LEDs Wiring Guide

This document describes the exact hardware wiring diagram for the **HRLMDC / DMC RFID Smart Attendance & Gate System**, matching the firmware in `firmware/esp8266_rfid_master/esp8266_rfid_master.ino`.

---

## 1. Components Required

| Component | Quantity | Purpose |
| :--- | :---: | :--- |
| **ESP8266 NodeMCU V3** (or ESP32 DevKit) | 1 | Microcontroller with Wi-Fi & SPI |
| **MFRC522 (RC522) 13.56 MHz RFID Module** | 1 | Contactless Smart Card / Tag Reader |
| **13.56 MHz Mifare Classic 1K Cards / Fobs** | 1+ | Student / Staff Identity Cards |
| **Green 5mm LED** | 1 | Attendance Confirmed / Success |
| **Blue 5mm LED** | 1 | RFID Reader Connected & Ready |
| **Red 5mm LED** | 1 | Attendance Error / Card Rejected |
| **220Ω – 330Ω Resistors** | 3 | Current Limiting Resistors for LEDs |
| **Buzzer (5V / 3.3V Active Buzzer - Optional)** | 1 | Beep on card tap |
| **Breadboard & Jumper Wires** | - | Prototyping |

---

## 2. ESP8266 NodeMCU Pinout Table

### A. RFID Scanner (MFRC522) Wiring:
> ⚠️ **CRITICAL WARNING:** Connect RC522 VCC to **3.3V (3V3)** only! Connecting to **5V / VIN will destroy the RC522 chip**.

| RC522 Pin | ESP8266 NodeMCU Pin | GPIO Pin | Wire Function | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **SDA (SS)** | **D2** | GPIO4 | SPI Chip Select | Software configurable |
| **SCK** | **D5** | GPIO14 | Hardware SPI Clock | Must use hardware SPI |
| **MOSI** | **D7** | GPIO13 | Hardware SPI MOSI | Master Out Slave In |
| **MISO** | **D6** | GPIO12 | Hardware SPI MISO | Master In Slave Out |
| **IRQ** | *Unconnected* | — | Interrupt | Leave not connected |
| **GND** | **GND** | GND | Ground | Common system ground |
| **RST** | **D1** | GPIO5 | Reset Pin | RFID Reset |
| **3.3V (VCC)**| **3V3** | 3.3V | Power Supply | **MUST BE 3.3V! (NOT 5V/VIN)** |

---

### B. Status LEDs Wiring:

> 💡 **Why Active LOW on Blue and Red?**
> On ESP8266, **D3 (GPIO0)** and **D4 (GPIO2)** are boot-strapping pins that MUST be pulled HIGH during boot to enter normal running mode. Wiring the LEDs from `3V3 -> Resistor -> Anode -> Cathode -> Pin` keeps the pins pulled HIGH at startup so the ESP boots smoothly without getting stuck in flash mode!

| LED Color | Primary Role | ESP Pin | Resistor | Wiring Scheme |
| :--- | :--- | :--- | :---: | :--- |
| 🟢 **Green** | Attendance Accepted / Submit Activity | **D0** (GPIO16) | 220Ω | **Active HIGH**:<br>`D0` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `GND` |
| 🔵 **Blue** | Ready / Wi-Fi State / Submit Activity | **D3** (GPIO0) | 220Ω | **Active LOW**:<br>`3V3` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `D3` |
| 🔴 **Red** | Rejected / Error / Reader Fault | **D4** (GPIO2) | 220Ω | **Active LOW**:<br>`3V3` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `D4` |

### C. Tri-Color Status LED Patterns (Firmware v2.0):

| System State | LED Behavior |
| :--- | :--- |
| **Power-On Self Test** | Red ➔ Blue ➔ Green ➔ All brief flash |
| **Online Ready (Wi-Fi Connected + RC522 OK)** | 🔵 **Steady Blue** |
| **Connecting to Saved Wi-Fi** | 🔵 **Medium Blue Blink** (250ms ON / 250ms OFF) |
| **Offline / AP-Only Mode (`192.168.4.1`)** | 🔵 **Slow Blue Pulse** (brief flash every 1.5s) |
| **Card Scanned & Submitting over Wi-Fi** | 🔵🟢 **Fast Blue + Green Alternating Dance** (immediate on tap!) |
| **Attendance Accepted (`PRESENT` / `LATE` / `DEPARTED`)** | 🟢 **Bright Green Double-Pulse + Hold** (Blue paused so Green pops) |
| **Already Logged / Duplicate Scan** | 🟢🔵 **Green + Blue Simultaneous Double-Blink** |
| **Error / Rejected / Unregistered / Offline Fail** | 🔴 **3x Rapid Red Blinks** (Blue paused so Red stands out) |
| **Card Writer Armed (Waiting for Tap)** | 🟢🔵 **Slow Green + Blue Alternating** |
| **Card Write Verified Success** | 🔵➔🟢 **Blue-Green Cascade + Solid Green Hold** |
| **RC522 Reader Fault / Disconnected** | 🔴🔵 **Rapid Red + Blue Alternating Warning** (auto-retrying SPI init) |

---

## 3. Circuit Wiring Schematic

```text
       +---------------------------------------------+
       |             ESP8266 NodeMCU V3              |
       |                                             |
       |   [ 3V3 ] ---------------------+-----+------+---> To RC522 (3.3V)
       |                                |     |
       |                               [220Ω][220Ω]
       |                                |     |
       |                              (+|Anode)
       |                              [BLUE] [RED]
       |                              (-|Cathode)
       |                                |     |
       |   [ D3 / GPIO0 ] <-------------+     |  (Active LOW: LOW = ON)
       |   [ D4 / GPIO2 ] <-------------------+  (Active LOW: LOW = ON)
       |                                             |
       |   [ D0 / GPIO16] ---> [220Ω] -> (+)[GREEN](-) -> [ GND ] (Active HIGH)
       |                                             |
       |   [ D1 / GPIO5 ] -------------------------------> To RC522 (RST)
       |   [ D2 / GPIO4 ] -------------------------------> To RC522 (SDA / SS)
       |   [ D5 / GPIO14] -------------------------------> To RC522 (SCK)
       |   [ D6 / GPIO12] -------------------------------> To RC522 (MISO)
       |   [ D7 / GPIO13] -------------------------------> To RC522 (MOSI)
       |   [ GND ] --------------------------------------> To RC522 (GND) & Green LED (-)
       +---------------------------------------------+
```

---

## 4. Alternative: ESP32 DevKit V1 Pinout Table

If you choose to use an **ESP32** instead of ESP8266:

| RC522 Pin | ESP32 Pin | Wire Function |
| :--- | :--- | :--- |
| **SDA / SS** | **GPIO 5** | VSPI Chip Select (CS) |
| **SCK** | **GPIO 18** | VSPI Clock (SCK) |
| **MOSI** | **GPIO 23** | VSPI MOSI |
| **MISO** | **GPIO 19** | VSPI MISO |
| **RST** | **GPIO 22** | Reset Pin |
| **3.3V** | **3V3** | 3.3V Power |
| **GND** | **GND** | Ground |

**LEDs on ESP32:**
- 🟢 **Green LED (Success):** `GPIO 2` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `GND`
- 🔵 **Blue LED (Ready):** `GPIO 4` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `GND`
- 🔴 **Red LED (Error):** `GPIO 15` ➔ `220Ω` ➔ `[+] LED [-]` ➔ `GND`
