# Smart College RFID Gate & Security Camera — Dual-Board Wiring & Components Guide

This folder contains the **fully audited, bug-fixed** hardware wiring diagram, visual component pricing guide, and RoboticsBD shopping list for the **HRMDC Smart RFID Attendance Gate & Security System** using your **ESP8266 NodeMCU V3** + **ESP32-CAM (OV2640)** on a **single 5V 3A USB-C power supply** (no extra ESP32 board needed).

> **How the Workload Is Split (All Electrical & Firmware Gotchas Solved):**
> - **ESP8266 NodeMCU V3** handles **MF RC522 RFID** (Hardware SPI), **1.3" OLED Display** (Hardware I2C), and **801S Vibration Tamper** (`DO → 1 kΩ → D4` hardware `FALLING` interrupt + `AO → A0` sampled *only once* right after an interrupt — fixes the ESP8266 `analogRead(A0)`+Wi-Fi dropout bug and guarantees zero missed 1–10 ms impact hits during HTTPS uploads!). Its `RX`/`TX` USB pins stay **100% free** (zero CH340 conflict, zero wire unplugging when flashing!), and a **`1N5819` Schottky diode** inline on `MAIN +5V → VIN` prevents PC USB from ever back-feeding ESP32-CAM + `1000 µF` cap!
> - **ESP32-CAM (OV2640)** uses its dual-core 240 MHz ESP32 chip to handle **Security Photo Capture/Upload**, the **HLK-LD2402 24GHz Radar** on clean **Hardware UART0 (`U0R`/`U0T`, 115200 baud — zero CH340 conflict once lifted off the MB programmer; call `Serial.setDebugOutput(false)` in firmware)**, and the **5V Alarm Buzzer** (`GPIO14 → 1 kΩ → BC547 + 1N4007 flyback diode` + **`10 kΩ` pull-down on `GPIO14 → GND`** for a 100% silent boot!).
> - **Board-to-Board Link:**
>   1. **Hardware Alert Trigger:** `NodeMCU D8 → 1 kΩ → ESP32-CAM GPIO13` + **`10 kΩ` pull-down from `GPIO13 → GND`** (**Active-HIGH** — overrides AI-Thinker's onboard `47 kΩ` pull-up on `GPIO13` so unplugging NodeMCU rests safely at `~0.58V` LOW with zero false captures, while driven HIGH hits `~3.0V`!). Use pulse width (e.g., 200 ms = Multi-Scan, 600 ms = Tamper) to pass the event type.
>   2. **Radar Distance → OLED Smiling Face:** ESP32-CAM sends live `cm` distance & presence status to NodeMCU over **local LAN UDP** on the shared college Wi-Fi (with automatic fallback to `College-RFID-AP` when offline — avoids single-radio ESP-NOW channel mismatch!), with automatic Wi-Fi credential sync from NodeMCU to ESP32-CAM on boot.

## Files Included
- **[rfid_security_wiring_diagram.html](./rfid_security_wiring_diagram.html)** — Interactive color-coded wiring diagram (open in any browser offline; click filter buttons to isolate each module's wires, or click **Save PNG Image** to download a high-res PNG).
- **[rfid_gate_enclosure.scad](./rfid_gate_enclosure.scad)** — Compact, 3D-printable **2-part OpenSCAD enclosure model** (`92 × 138 × 42 mm` / `9.2 × 13.8 × 4.2 cm`) with exact millimeter cutouts/mounts for every module, built-in **HRMDC crest + RFID tap emblem** (plus drop-in `college_logo.svg` support), and toggleable 3D internal PCBs + color-coded connection wires (`VIEW_MODE`: `exploded`, `assembled`, `part1_front`, `part2_back`, `both_print`).
- **[roboticsbd_visual_pricing.html](./roboticsbd_visual_pricing.html)** — Illustrated 22-component RoboticsBD pricing poster (click any component card to mark already-owned items and save as PNG).
- **[../roboticsbd_component_links.txt](../roboticsbd_component_links.txt)** — Direct `store.roboticsbd.com` links for all 22 components (~৳4,055 total, or ~৳3,515 if you already own NodeMCU V3 + RC522).

---

## Planned System Behavior (Dual-Board Architecture)
1. **RFID Gate Attendance (`MF RC522` on NodeMCU V3):** Scans student RFID cards and submits attendance to the college website; displays live status on the **1.3" OLED**.
2. **Multi-Scan Anti-Abuse (`NodeMCU D8 → 1 kΩ → ESP32-CAM GPIO13`):** Rapid/repeated abuse scans pulse `D8` HIGH → **ESP32-CAM** captures & uploads a photo to the website and sounds the **5V Buzzer** (`GPIO14`).
3. **Anti-Tamper Protection (`801S Vibration` on NodeMCU `D4` IRQ + `A0`):** Hardware `FALLING` interrupt on **`D4` (GPIO2)** catches even 1–10 ms strikes during Wi-Fi/HTTPS uploads; firmware then samples **`A0` once** (never polled continuously in `loop()`) to confirm hit intensity and ignore soft card taps. Real impacts pulse `D8` HIGH → **ESP32-CAM** snaps/uploads a photo + sounds the **5V Buzzer** (temporarily mute 801S during buzzer playback so buzzer vibration doesn't re-trigger it). Tune the 801S blue sensitivity screw so the onboard trigger LED stays **OFF** at rest (`DO` rests HIGH = 100% boot-safe on `D4`!).
4. **Human Presence & Distance (`HLK-LD2402` on ESP32-CAM `U0R/U0T` → NodeMCU OLED):** ESP32-CAM reads exact distance (`cm`) & static presence at `115200` baud with zero CH340 conflict, evaluates proximity/security risk, and sends distance/presence to NodeMCU over **local LAN UDP** (or `College-RFID-AP` fallback) so the 1.3" OLED shows a **smiling face** **without** triggering the alarm or camera.

---

## Single Power Supply Architecture (5V 3A Adapter — No Switch)
- **Main `+5V` Rail** (from **5V 3A USB Type-C Adapter** + **USB-C Female Breakout `VBUS`**):
  - `ESP32-CAM` (`5V` pin) — mount **`1000 µF 16V`** (`+` to `5V`, `−` stripe to `GND`) **+ `0.1 µF (104)`** ceramic cap **physically right next to ESP32-CAM `5V` & `GND`** (never 9 cm away!) to prevent camera/Wi-Fi brownout resets.
  - `ESP8266 NodeMCU V3` (`VIN` pin) — feed via inline **`1N5819` Schottky diode** (**anode → `MAIN +5V`**, **silver stripe/cathode → `NodeMCU VIN`**) + `0.1 µF (104)` cap across `VIN` & `GND`. Forms true dual-diode OR-ing with NodeMCU's onboard USB diode so PC USB never back-feeds ESP32-CAM or the `1000 µF` cap (~0.3V drop leaves `~4.7V` at `VIN`, cleanly above NodeMCU's onboard 3.3V regulator dropout).
  - `5V Active Buzzer` (`+` longer leg) — **add `1N4007` flyback diode** across buzzer terminals (**silver stripe/cathode → `+5V`**, **anode → buzzer `−` / BC547 Collector**) to suppress inductive spikes and protect BC547 + ESP32-CAM.
  - `AMS1117-3.3V` Regulator Module (`IN`).
  - **Low-Drop Power Tip:** On a breadboard, run **two parallel red + two parallel black jumpers** (or thicker 20–22 AWG wire for final assembly) for the main `+5V` and `GND` trunk lines so voltage doesn't sag during Wi-Fi/camera bursts.
- **Clean `+3.3V` Rail** (from `AMS1117-3.3V` `OUT`, filtered with **`100 µF 16V`** at AMS1117 + distributed **`0.1 µF (104)`** ceramic caps — total load ~120 mA):
  - `HLK-LD2402` (`J2 Pin 1: 3V3` — 3.0–3.6V spec) — place 1× `0.1 µF (104)` right across `3V3` & `GND`.
  - `MF RC522` (`3.3V` pin — **3.3V ONLY**) — place 1× `0.1 µF (104)` right across `3.3V` & `GND`.
  - `1.3" OLED (SH1106)` (`VCC` pin).
  - `801S Vibration Sensor` (`VCC` pin — keeps `DO` & `AO` safely ≤ 3.3V for NodeMCU).
  - *(Uses 4 of the 5 `0.1 µF (104)` ceramic caps in your ৳6 pack — zero extra cost!)*
- **Common `GND` Rail:** Tie **every** board, sensor, capacitor `−`, pull-down resistor, and BC547 Emitter (`E`) to the same `GND`.
- **USB Flashing Safety:**
  - **NodeMCU V3:** Protected by the **`1N5819` Schottky diode** on `VIN` (still good practice to unplug the external 5V adapter when flashing). Since `RX`/`TX` are **completely free**, you never need to unplug sensor wires to upload! *(Note: if `RC522` is unpowered while NodeMCU runs on PC USB alone, unplug `D3 → SS` so the unpowered RC522 doesn't pull `GPIO0` low at boot.)*
  - **ESP32-CAM:** Lift ESP32-CAM out of the circuit and dock it onto the **ESP32-CAM-MB** USB programmer to flash — `U0R`/`U0T` automatically disconnect from `HLK-LD2402` while flashing!

---

## Complete Pinout Table (100% Boot-Safe on Both Boards)

> The **1.3" OLED Display** replaces the old 3 external LEDs. NodeMCU `RX` and `TX` remain **completely free**. ESP32-CAM strapping/flash pins `GPIO0`, `GPIO2`, `GPIO4`, `GPIO12`, and `GPIO15` remain **completely untouched**.

### Board 1 — ESP8266 NodeMCU V3 (RFID + OLED + Vibration + Trigger Sender)

| Module | Module Pin | Connect To (NodeMCU V3) | Notes |
|---|---|---|---|
| **ESP8266 NodeMCU V3** | `VIN` / `GND` | **`1N5819` (stripe→VIN)** ← Main `+5V` / Common `GND` | Blocks USB back-feed! Place `0.1 µF (104)` across `VIN`/`GND`; `RX`/`TX` stay **100% FREE** |
| **MF RC522 RFID** *(SPI)* | `3.3V` / `GND` | Clean `+3.3V` / Common `GND` | Place `0.1 µF (104)` across `3.3V`/`GND`; `IRQ` unused; solder 2.54mm header if needed |
| | `SDA (SS)` | **`D3`** (GPIO0) | Boot-safe when powered (unplug `D3` only if testing NodeMCU on USB alone) |
| | `RST` | **`D0`** (GPIO16) | Boot-safe |
| | `SCK` / `MISO` / `MOSI` | **`D5`** / **`D6`** / **`D7`** | Hardware SPI |
| **1.3" OLED (SH1106)** *(I2C)* | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Always verify `VCC`/`GND` order printed on PCB |
| | `SCL` / `SDA` | **`D1`** / **`D2`** | Hardware I2C (`0x3C`) |
| **801S Vibration Sensor** | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Keeps `DO` & `AO` safely ≤ 3.3V; verify 4-pin module has both `DO` & `AO` |
| *(IRQ + Intensity)* | `DO` | **`D4`** (GPIO2) ← **`1 kΩ`** ← `DO` | **Hardware `FALLING` IRQ!** Tune blue pot so trigger LED is OFF at rest (`DO` HIGH = boot-safe) |
| | `AO` | **`A0`** | Optional intensity check sampled **once** after a `D4` interrupt (never poll in `loop()`!) |
| **Trigger → ESP32-CAM** | `ESP32-CAM GPIO13` | **`D8`** → **`1 kΩ`** → `GPIO13` | **Active-HIGH** alert trigger (100% boot-safe LOW on `D8`; pair with `10 kΩ` pull-down at `GPIO13`!) |

### Board 2 — ESP32-CAM OV2640 (Camera + HLK-LD2402 Radar + 5V Buzzer)

| Module | Module Pin | Connect To (ESP32-CAM) | Notes |
|---|---|---|---|
| **ESP32-CAM (OV2640)** | `5V` / `GND` | Main `+5V` / Common `GND` | Mount **`1000 µF 16V` + `0.1 µF (104)`** **right next to `5V` & `GND`** |
| **Trigger ← NodeMCU** | `NodeMCU D8` | **`GPIO13`** ← **`1 kΩ`** ← `D8` + **`10 kΩ` PD → GND** | `10 kΩ` pull-down overrides AI-Thinker's onboard `47 kΩ` pull-up (`0.58V` idle, `3.0V` active!) |
| **HLK-LD2402 Radar** *(J2 UART0)* | `J2 Pin 1: 3V3` / `Pin 3: GND` | Clean **`+3.3V`** / Common `GND` | **Check `J2` 5-pin order: `1:3V3, 2:IO(nc), 3:GND, 4:TX, 5:RX`** (NOT 4-pin `J1` SWD!); add `0.1 µF (104)` |
| | `J2 Pin 4: TX` / `Pin 5: RX` | **`U0R` (GPIO3)** / **`U0T` (GPIO1)** | Clean Hardware UART (`115200` baud) — call `Serial.setDebugOutput(false)` in firmware! |
| **5V Active Buzzer** *(NPN + Flyback)* | `+` (Long leg) | Main `+5V` rail | Place **`1N4007` diode** across `+` & `−` (silver stripe to `+5V`) |
| *(BC547 + 1 kΩ + 10 kΩ + 1N4007)* | `−` → `C`, `E` → `GND` | **`GPIO14`** → **`1 kΩ`** → `B` + **`10 kΩ` PD → GND** | **`10 kΩ` pull-down on `GPIO14 → GND`** cancels ESP32's internal boot pull-up for a **100% silent boot**! |

---

## Practical Assembly Tips
- **NodeMCU V3 Breadboard Width Fix:** LoLin NodeMCU V3 is **11 holes wide**, covering all 10 rows of a single 830-point breadboard (leaving zero free holes!). Do **not** press NodeMCU V3 into the single breadboard — wire it off-board using the included **Female-to-Female + Male-to-Female jumper wires** (or place it across two breadboards side-by-side / use a NodeMCU V3 Base Shield).
- **Soldering Needed:** Solder segments from the **2.54mm 40-pin Male Header Strip** onto **HLK-LD2402 `J2` (5-pin)** (do NOT solder the 4-pin `J1` SWD port), **USB-C Female Breakout**, and **RC522** (if unsoldered).
- **USB-C Breakout Note:** Works directly with the captive-cable 5V 3A Raspberry Pi adapter (always outputs 5V). Cheap 4-pin USB-C breakouts lack 5.1 kΩ CC1/CC2 resistors, so they will output 0V on a standard USB-C PD phone charger with a C-to-C cable.
- **Enclosure & Permanent Build:** Use a **plastic/acrylic** box for final gate mounting (never metal in front of the RC522 coil or HLK-LD2402 radar), and move to soldered **Veroboard Dot Type (~৳35)** + **20–22 AWG** power wires + **M3/M2 screws** before permanent installation.
