# Smart College RFID Gate & Security Camera — Dual-Board Wiring & Components Guide

This folder contains the **bug-fixed** hardware wiring diagram, visual component pricing guide, and RoboticsBD shopping list for the **HRMDC Smart RFID Attendance Gate & Security System** using your **ESP8266 NodeMCU V3** + **ESP32-CAM (OV2640)** on a **single 5V 3A USB-C power supply** (no extra ESP32 board needed).

> **How the Workload Is Split (Fixing All Wiring Problems):**
> - **ESP8266 NodeMCU V3** handles **MF RC522 RFID** (Hardware SPI), **1.3" OLED Display** (Hardware I2C), and **801S Vibration Tamper** (`AO → A0`, which works reliably with Wi-Fi ON — unlike ESP32-CAM's ADC2 pins). Its `RX`/`TX` USB pins and `D4` stay **100% free** (zero CH340 conflict, zero boot-lock, zero wire unplugging when flashing!).
> - **ESP32-CAM (OV2640)** uses its dual-core 240 MHz ESP32 chip to handle **Security Photo Capture/Upload**, the **HLK-LD2402 24GHz Radar** on clean **Hardware UART0 (`U0R`/`U0T`, 115200 baud — zero CH340 conflict once lifted off the MB programmer)**, and the **5V Alarm Buzzer** (`GPIO14 → 1 kΩ → BC547 + 1N4007 flyback diode`).
> - **Board-to-Board Link:**
>   1. **Hardware Alert Trigger:** `NodeMCU D8 → 1 kΩ → ESP32-CAM GPIO13` (**Active-HIGH** — 100% boot-safe on both boards, zero `D4` boot-pulse false photos!). Use pulse width (e.g., 200 ms = Multi-Scan, 600 ms = Tamper) to pass the event type.
>   2. **Radar Distance → OLED Smiling Face:** ESP32-CAM sends live `cm` distance & presence status to NodeMCU over **ESP-NOW / local Wi-Fi** (<5 ms latency, zero extra wires needed) so the 1.3" OLED on NodeMCU shows the smiling face when someone approaches.

## Files Included
- **[rfid_security_wiring_diagram.html](./rfid_security_wiring_diagram.html)** — Interactive color-coded wiring diagram (open in any browser offline; click filter buttons to isolate each module's wires, or click **Save PNG Image** to download a high-res PNG).
- **[rfid_gate_enclosure.scad](./rfid_gate_enclosure.scad)** — Compact, 3D-printable **2-part OpenSCAD enclosure model** (`92 × 138 × 42 mm` / `9.2 × 13.8 × 4.2 cm`) with exact millimeter cutouts/mounts for every module, built-in **HRMDC crest + RFID tap emblem** (plus drop-in `college_logo.svg` support), and toggleable 3D internal PCBs + color-coded connection wires (`VIEW_MODE`: `exploded`, `assembled`, `part1_front`, `part2_back`, `both_print`).
- **[roboticsbd_visual_pricing.html](./roboticsbd_visual_pricing.html)** — Illustrated 20-component RoboticsBD pricing poster (click any component card to mark already-owned items and save as PNG).
- **[../roboticsbd_component_links.txt](../roboticsbd_component_links.txt)** — Direct `store.roboticsbd.com` links for all 20 components (~৳4,037 total, or ~৳3,497 if you already own NodeMCU V3 + RC522).

---

## Planned System Behavior (Dual-Board Architecture)
1. **RFID Gate Attendance (`MF RC522` on NodeMCU V3):** Scans student RFID cards and submits attendance to the college website; displays live status on the **1.3" OLED**.
2. **Multi-Scan Anti-Abuse (`NodeMCU D8 → ESP32-CAM GPIO13`):** Rapid/repeated abuse scans pulse `D8` HIGH → **ESP32-CAM** captures & uploads a photo to the website and sounds the **5V Buzzer** (`GPIO14`).
3. **Anti-Tamper Protection (`801S Vibration` on NodeMCU `A0` → `ESP32-CAM`):** Reads analog hit intensity (`0–1023`) on `A0` to ignore soft card taps; real impacts pulse `D8` HIGH → **ESP32-CAM** snaps/uploads a photo + sounds the **5V Buzzer** (temporarily mute 801S during buzzer playback so buzzer vibration doesn't re-trigger it).
4. **Human Presence & Distance (`HLK-LD2402` on ESP32-CAM `U0R/U0T` → NodeMCU OLED):** ESP32-CAM reads exact distance (`cm`) & static presence at `115200` baud with zero CH340 conflict, evaluates proximity/security risk, and sends distance/presence to NodeMCU over **ESP-NOW / local Wi-Fi** so the 1.3" OLED shows a **smiling face** **without** triggering the alarm or camera.

---

## Single Power Supply Architecture (5V 3A Adapter — No Switch)
- **Main `+5V` Rail** (from **5V 3A USB Type-C Adapter** + **USB-C Female Breakout `VBUS`**):
  - `ESP32-CAM` (`5V` pin) — place **`1000 µF 16V`** capacitor (`+` to `5V`, `−` stripe to `GND`) right beside ESP32-CAM to prevent camera brownout resets.
  - `ESP8266 NodeMCU V3` (`VIN` pin).
  - `5V Active Buzzer` (`+` longer leg) — **add `1N4007` flyback diode** across buzzer terminals (**silver stripe/cathode → `+5V`**, **anode → buzzer `−` / BC547 Collector**) to suppress inductive spikes and protect BC547 + ESP32-CAM.
  - `AMS1117-3.3V` Regulator Module (`IN`).
  - **Low-Drop Power Tip:** On a breadboard, run **two parallel red + two parallel black jumpers** (or thicker 20–22 AWG wire for final assembly) for the main `+5V` and `GND` trunk lines so voltage doesn't sag during Wi-Fi/camera bursts.
- **Clean `+3.3V` Rail** (from `AMS1117-3.3V` `OUT`, filtered with **`100 µF` + `0.1 µF (104)`** capacitors to `GND` — total load ~120 mA):
  - `HLK-LD2402` (`V` pin — **3.3V** clean rail, 3.0–3.6V spec).
  - `MF RC522` (`3.3V` pin — **3.3V ONLY**).
  - `1.3" OLED (SH1106)` (`VCC` pin).
  - `801S Vibration Sensor` (`VCC` pin — keeps `AO` safely ≤ 3.3V for NodeMCU `A0`).
- **Common `GND` Rail:** Tie **every** board, sensor, capacitor `−`, and BC547 Emitter (`E`) to the same `GND`.
- **USB Flashing Safety:**
  - **NodeMCU V3:** Unplug the external 5V adapter before plugging NodeMCU into your PC via USB. Since `RX`/`TX` are **completely free**, you never need to unplug sensor wires to upload! *(Note: if `RC522` is unpowered while NodeMCU is USB-only, unplug `D3 → SS` if you want NodeMCU to boot normally on USB alone.)*
  - **ESP32-CAM:** Lift ESP32-CAM out of the circuit and dock it onto the **ESP32-CAM-MB** USB programmer to flash — `U0R`/`U0T` automatically disconnect from `HLK-LD2402` while flashing!

---

## Complete Pinout Table (100% Boot-Safe on Both Boards)

> The **1.3" OLED Display** replaces the old 3 external LEDs. NodeMCU `RX`, `TX`, and `D4` remain **completely free**. ESP32-CAM strapping/flash pins `GPIO0`, `GPIO2`, `GPIO4`, `GPIO12`, and `GPIO15` remain **completely untouched**.

### Board 1 — ESP8266 NodeMCU V3 (RFID + OLED + Vibration + Trigger Sender)

| Module | Module Pin | Connect To (NodeMCU V3) | Notes |
|---|---|---|---|
| **ESP8266 NodeMCU V3** | `VIN` / `GND` | Main `+5V` / Common `GND` | `RX`, `TX`, and `D4` stay **100% FREE**! |
| **MF RC522 RFID** *(SPI)* | `3.3V` / `GND` | Clean `+3.3V` / Common `GND` | `IRQ` unused; solder 2.54mm header pins if unpopulated |
| | `SDA (SS)` | **`D3`** (GPIO0) | Boot-safe (Hi-Z input; onboard pull-up keeps HIGH at boot) |
| | `RST` | **`D0`** (GPIO16) | Boot-safe |
| | `SCK` / `MISO` / `MOSI` | **`D5`** / **`D6`** / **`D7`** | Hardware SPI |
| **1.3" OLED (SH1106)** *(I2C)* | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Always verify `VCC`/`GND` order printed on PCB |
| | `SCL` / `SDA` | **`D1`** / **`D2`** | Hardware I2C (`0x3C`) |
| **801S Vibration Sensor** | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Keeps `AO` safely ≤ 3.3V; verify 4-pin module has `AO` |
| | `AO` | **`A0`** | Reads real hit strength (0–1023) reliably while Wi-Fi is ON |
| **Trigger → ESP32-CAM** | `ESP32-CAM GPIO13` | **`D8`** → **`1 kΩ`** → `GPIO13` | **Active-HIGH** alert trigger (100% boot-safe LOW on `D8`, zero boot pulses!) |

### Board 2 — ESP32-CAM OV2640 (Camera + HLK-LD2402 Radar + 5V Buzzer)

| Module | Module Pin | Connect To (ESP32-CAM) | Notes |
|---|---|---|---|
| **ESP32-CAM (OV2640)** | `5V` / `GND` | Main `+5V` / Common `GND` | Place **`1000 µF 16V`** cap directly across `5V` & `GND` |
| **Trigger ← NodeMCU** | `NodeMCU D8` | **`GPIO13`** ← **`1 kΩ`** ← `D8` | Non-strapping, zero HIGH boot glitch; Active-HIGH pulse (e.g. 200ms/600ms) |
| **HLK-LD2402 Radar** *(UART0)* | `V` / `G` | Clean **`+3.3V`** / Common `GND` | Solder 2.54mm header pins to bare 20×20mm PCB; keep metal away from front |
| | `T` (TX) / `R` (RX) | **`U0R` (GPIO3)** / **`U0T` (GPIO1)** | Clean Hardware UART (`115200` baud) — zero CH340 conflict (MB detached at runtime)! |
| **5V Active Buzzer** *(NPN + Flyback)* | `+` (Long leg) | Main `+5V` rail | Place **`1N4007` diode** across `+` & `−` (silver stripe to `+5V`) |
| *(BC547 + 1 kΩ + 1N4007)* | `−` → `C`, `E` → `GND` | **`GPIO14`** → **`1 kΩ`** → `B` | Non-strapping GPIO; brief ~30ms startup chirp is normal on ESP32 `GPIO14` |

---

## Practical Assembly Tips
- **NodeMCU V3 Breadboard Width Fix:** LoLin NodeMCU V3 is **11 holes wide**, covering all 10 rows of a single 830-point breadboard (leaving zero free holes!). Do **not** press NodeMCU V3 into the single breadboard — wire it off-board using the included **Female-to-Female + Male-to-Female jumper wires** (or place it across two breadboards side-by-side / use a NodeMCU V3 Base Shield).
- **Soldering Needed:** Solder segments from the **2.54mm 40-pin Male Header Strip** onto the **HLK-LD2402**, **USB-C Female Breakout**, and **RC522** (if unsoldered).
- **USB-C Breakout Note:** Works directly with the captive-cable 5V 3A Raspberry Pi adapter (always outputs 5V). Cheap 4-pin USB-C breakouts lack 5.1 kΩ CC1/CC2 resistors, so they will output 0V on a standard USB-C PD phone charger with a C-to-C cable.
- **Enclosure:** Use a **plastic/acrylic** box for final gate mounting (never metal in front of the RC522 coil or HLK-LD2402 radar), and move to soldered **veroboard/perfboard** with 20–22 AWG power wires before permanent installation.
