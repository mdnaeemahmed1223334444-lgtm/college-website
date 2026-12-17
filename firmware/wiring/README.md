# Smart College RFID Gate & Security Camera — Wiring & Components Guide

This folder contains the complete hardware wiring diagram, visual component pricing guide, and RoboticsBD shopping list for the upgraded **HRMDC Smart RFID Attendance Gate & Security System** (single 5V 3A power supply, no toggle switch).

## Files Included
- **[rfid_security_wiring_diagram.html](./rfid_security_wiring_diagram.html)** — Interactive color-coded wiring diagram (open in any browser offline; click filter buttons to isolate each module's wires, or click **Save PNG Image** to download a high-res PNG).
- **[roboticsbd_visual_pricing.html](./roboticsbd_visual_pricing.html)** — Illustrated 17-component RoboticsBD pricing poster (click any component card to mark already-owned items and save as PNG).
- **[../roboticsbd_component_links.txt](../roboticsbd_component_links.txt)** — Direct `store.roboticsbd.com` links for all 17 components (including HLK-LD2402 human presence sensor and backup variants).

---

## Planned System Behavior (Hardware Architecture)
1. **RFID Gate Attendance (`MF RC522`):** Scans student RFID cards and submits attendance to the college website.
2. **Multi-Scan Anti-Abuse (`RC522` → `ESP32-CAM` + `5V Buzzer`):** Rapid/repeated abuse scans trigger **ESP32-CAM** to capture & upload a photo to the website and sound the **5V Buzzer**.
3. **Anti-Tamper Protection (`801S Vibration` → `ESP32-CAM` + `5V Buzzer`):** Detects physical impact/tampering via analog strength (`AO → A0`, ignoring soft card taps) and triggers **ESP32-CAM** photo capture/upload + **5V Buzzer**.
4. **Human Presence & Distance (`HLK-LD2402` → `1.3" OLED` + Security Risk):** Measures real-time distance (`cm`) & static presence over UART (`115200` baud) — shows a **smiling face** on the 1.3" OLED when someone approaches and evaluates proximity/security risk **without** triggering the alarm or camera.

---

## Single Power Supply Architecture (5V 3A Adapter — No Switch)
- **Main `+5V` Rail** (directly from **5V 3A USB Type-C Adapter** + **USB-C Female Breakout `VBUS`**):
  - `ESP32-CAM` (`5V` pin) — place **`1000 µF 16V`** capacitor (`+` to `5V`, `−` stripe to `GND`) right beside ESP32-CAM to prevent camera brownout resets.
  - `ESP8266 NodeMCU V3` (`VIN` pin).
  - `5V Active Buzzer` (`+` longer leg).
  - `AMS1117-3.3V` Regulator Module (`IN`).
- **Clean `+3.3V` Rail** (from `AMS1117-3.3V` `OUT`, filtered with **`100 µF` + `0.1 µF (104)`** capacitors to `GND`):
  - `HLK-LD2402` (`V` pin — **3.3V ONLY, never 5V!**).
  - `MF RC522` (`3.3V` pin).
  - `1.3" OLED (SH1106)` (`VCC` pin).
  - `801S Vibration Sensor` (`VCC` pin).
- **Common `GND` Rail:** Tie **every** board, sensor, capacitor `−`, and NPN Transistor Emitter (`E`) to the same `GND`.
- **USB Flashing Safety:** Always unplug the external 5V adapter (and the `HLK T → NodeMCU RX` wire) before plugging NodeMCU V3 into your PC via USB.

---

## Complete Pinout Table (100% Boot-Safe)

> The **1.3" OLED Display** replaces the old 3 external LEDs in this upgraded build.

| Module | Module Pin | Connect To | Notes |
|---|---|---|---|
| **ESP8266 NodeMCU V3** | `VIN` / `GND` | Main `+5V` / Common `GND` | Main controller |
| **MF RC522 RFID** *(SPI)* | `3.3V` / `GND` | Clean `+3.3V` / Common `GND` | `IRQ` unused |
| | `SDA (SS)` | NodeMCU **`D3`** (GPIO0) | Boot-safe (high-Z input; onboard pull-up keeps RC522 deselected at boot) |
| | `RST` | NodeMCU **`D0`** (GPIO16) | Boot-safe |
| | `SCK` / `MISO` / `MOSI` | NodeMCU **`D5`** / **`D6`** / **`D7`** | Hardware SPI |
| **1.3" OLED (SH1106)** *(I2C)* | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Check pin order printed on PCB |
| | `SCL` / `SDA` | NodeMCU **`D1`** / **`D2`** | Hardware I2C (`0x3C`) |
| **HLK-LD2402 Radar** *(UART)* | `V` / `G` | Clean **`+3.3V` ONLY** / Common `GND` | Never connect 5V |
| | `T` (TX) / `R` (RX) | NodeMCU **`RX`** / **`TX`** | 115200 baud for exact cm distance; unplug `T→RX` when flashing NodeMCU via USB |
| **801S Vibration Sensor** | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Keeps output safely ≤ 3.3V |
| | `AO` | NodeMCU **`A0`** | Measures real hit strength (0–1023) to ignore soft card taps |
| **5V Active Buzzer** *(NPN)* | `+` (Long leg) | Main `+5V` rail | Loud 5V drive |
| *(BC547 + 1 kΩ)* | `−` → `C`, `E` → `GND` | NodeMCU **`D8`** → **`1 kΩ`** → `B` | Boot-safe (`D8` pull-down keeps buzzer silent at startup) |
| **ESP32-CAM (OV2640)** | `5V` / `GND` | Main `+5V` / Common `GND` | Add `1000 µF 16V` cap directly across `5V` & `GND` |
| | `GPIO13` | NodeMCU **`D4`** → **`1 kΩ`** → `GPIO13` | Active-LOW hardware photo capture trigger |
