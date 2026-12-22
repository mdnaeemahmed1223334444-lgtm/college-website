# Smart College RFID Gate & Security Camera — Dual-Board Wiring & Components Guide

This folder contains the **fully audited, bug-fixed** hardware wiring diagram, visual component pricing guide, and RoboticsBD shopping list for the **HRMDC Smart RFID Attendance Gate & Security System** using your **ESP8266 NodeMCU V3** + **ESP32-CAM (OV2640)** on a **single 5V 3A USB-C power supply** (no extra ESP32 board needed).

> **How the Workload Is Split (All Electrical & Firmware Gotchas Audited):**
> - **ESP8266 NodeMCU V3** handles **MF RC522 RFID** (Hardware SPI), **1.3" OLED Display** (Hardware I2C), and **801S Vibration Tamper** (`DO → 1 kΩ → D4` hardware `FALLING` interrupt + `AO → A0` sampled *only once* right after an interrupt — fixes the ESP8266 `analogRead(A0)`+Wi-Fi dropout bug and guarantees zero missed 1–10 ms impact hits during HTTPS uploads!). Its `RX`/`TX` USB pins stay **100% free** (zero CH340 conflict), and a **`1N5819` Schottky diode** inline on `MAIN +5V → VIN` prevents PC USB from ever back-feeding ESP32-CAM + `1000 µF` cap!
> - **ESP32-CAM (OV2640)** uses its dual-core 240 MHz ESP32 chip to handle **Security Photo Capture/Upload**, the **HLK-LD2402 24GHz Radar** on clean **Hardware UART0 (`U0R`/`U0T`, 115200 baud — zero CH340 conflict once lifted off the MB programmer; call `Serial.setDebugOutput(false)` in firmware)**, and the **5V Alarm Buzzer** (`GPIO14 → 1 kΩ → BC547 [flat face: C-B-E] + 1N4007 flyback diode` + **`10 kΩ` pull-down on `GPIO14 → GND`** to prevent floating/weak-pullup buzz during reset; initialize `pinMode(14, OUTPUT); digitalWrite(14, LOW);` first in `setup()` — note that a tiny ~50 ms ROM boot click on ESP32 `GPIO14` is normal hardware behavior).
> - **Board-to-Board Link:**
>   1. **Hardware Alert Trigger:** `NodeMCU D8 → 1 kΩ → ESP32-CAM GPIO13` + **`10 kΩ` pull-down from `GPIO13 → GND`** (**Active-HIGH** — overrides AI-Thinker's onboard `47 kΩ` pull-up `R8` on `GPIO13` so unplugging NodeMCU rests safely at `~0.58V` LOW with zero false captures, while driven HIGH hits `~3.0V`!). Use pulse width (e.g., 200 ms = Multi-Scan, 600 ms = Tamper) to pass the event type.
>   2. **Radar Distance → OLED Smiling Face:** ESP32-CAM sends live `cm` distance & presence status to NodeMCU over **local LAN UDP** on the shared college Wi-Fi (with automatic fallback to `College-RFID-AP` when offline — avoids single-radio ESP-NOW channel mismatch!), with automatic Wi-Fi credential sync from NodeMCU to ESP32-CAM on boot.

## Files Included
- **[rfid_security_wiring_diagram.html](./rfid_security_wiring_diagram.html)** — Interactive color-coded wiring diagram **+ Real-Life Step-by-Step Workbench Wiring Guide & Component Pinout/Polarity Reference** (open in any browser offline; filter individual circuits, check off real-life build steps, or click **Save PNG Image**).
- **[rfid_gate_enclosure.scad](./rfid_gate_enclosure.scad)** — Support-free, wall-mounted **2-part OpenSCAD enclosure model (`136 × 196 × 46 mm` assembled; fits 220×220 mm print beds)** built with the **authentic HRMDC College Crest Logo** (front & rear engraved + colored preview inlays), exact millimeter glue-in compartments for **all 9 modules + local 1000µF/104 anti-brownout cap cradle + Power/Driver Veroboard**, stepped **bottom USB-C 5V 3A power port** & **side NodeMCU Micro-USB flash port**, rear TPU gasket + 3 blind keyhole wall mounts, **full silkscreened 3D PCBs & discrete components**, and **Catmull-Rom pin-to-pin 3D wires** with interactive `wire_filter` isolation (`part`: `internal`, `wiring_guide`, `preview`, `exploded`, `rear_view`, `body_print`, `cover_print`, `components`).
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
- **USB Flashing Safety (CRITICAL — Read Before Plugging PC USB!):**
  - **NodeMCU V3:** Protected by the **`1N5819` Schottky diode** on `VIN` (still good practice to unplug the external 5V adapter when bench-flashing). Because `RX`/`TX` are **100% free**, serial upload never collides with sensors. **IMPORTANT:** If the external 5V adapter is unplugged (so `AMS1117 3.3V` is OFF = `0V`), unpowered `RC522` (`D3/GPIO0`) **AND** unpowered `801S` (`D4/GPIO2` via `1 kΩ`) can clamp those two ESP8266 boot-strapping pins LOW via their ESD diodes and prevent NodeMCU from booting on PC USB alone — simply **unplug both `D3` and `D4` jumpers** whenever testing NodeMCU on PC USB alone!
  - **ESP32-CAM:** Unplug its 6 Dupont wires (`5V`, `GND`, `IO13`, `IO14`, `U0R`, `U0T`), lift ESP32-CAM straight out of its removable cradle, and dock it onto the **ESP32-CAM-MB** USB programmer to flash — `U0R`/`U0T` automatically disconnect from `HLK-LD2402` while flashing!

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
| **1.3" OLED (SH1106)** *(I2C)* | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Always verify `VCC`/`GND` order printed on PCB (RoboticsBD `#1064` prints `GND, VCC, SCL, SDA` on the top edge — `oled_mount()` has notches on **both** top and bottom edges so you can mount upright or 180°-flipped in software!) |
| | `SCL` / `SDA` | **`D1`** / **`D2`** | Hardware I2C (`0x3C`) |
| **801S Vibration Sensor** | `VCC` / `GND` | Clean `+3.3V` / Common `GND` | Keeps `DO` & `AO` safely ≤ 3.3V; verify 4-pin module has both `DO` & `AO` |
| *(IRQ + Intensity)* | `DO` | **`D4`** (GPIO2) ← **`1 kΩ`** ← `DO` | **Hardware `FALLING` IRQ!** **MUST test `DO ≈ 3.3V` at rest with multimeter FIRST** (some 801S batches are active-HIGH and rest at `0V`, which would hold `D4` LOW and block boot!). Unplug `D4` (and `D3`) if booting NodeMCU on PC USB alone. |
| | `AO` | **`A0`** | Optional intensity check sampled **once** after a `D4` interrupt (never poll in `loop()`!) |
| **Trigger → ESP32-CAM** | `ESP32-CAM GPIO13` | **`D8`** → **`1 kΩ`** → `GPIO13` | **Active-HIGH** alert trigger (100% boot-safe LOW on `D8`; pair with `10 kΩ` pull-down at `GPIO13`!) |

### Board 2 — ESP32-CAM OV2640 (Camera + HLK-LD2402 Radar + 5V Buzzer)

| Module | Module Pin | Connect To (ESP32-CAM) | Notes |
|---|---|---|---|
| **ESP32-CAM (OV2640)** | `5V` / `GND` | Main `+5V` / Common `GND` | **`5V` & `GND` are the TOP two pins** (near MicroSD cage); mount **`1000 µF 16V` + `0.1 µF (104)`** rubber-bung-up in the `Ø 10.6 mm` ID cradle **right above `5V` & `GND`** (~19 mm leads; accepts both `Ø 8 mm` & `Ø 10 mm` 16V caps!) |
| **Trigger ← NodeMCU** | `NodeMCU D8` | **`GPIO13`** ← **`1 kΩ`** ← `D8` + **`10 kΩ` PD → GND** | `10 kΩ` pull-down overrides AI-Thinker's onboard `47 kΩ` pull-up (`0.58V` idle, `3.0V` active!) |
| **HLK-LD2402 Radar** *(J2 UART0)* | `J2 Pin 1: 3V3` / `Pin 3: GND` | Clean **`+3.3V`** / Common `GND` | **Check `J2` 5-pin order: `1:3V3, 2:IO(nc), 3:GND, 4:TX, 5:RX`** (NOT 4-pin `J1` SWD!); add `0.1 µF (104)` |
| | `J2 Pin 4: TX` / `Pin 5: RX` | **`U0R` (GPIO3)** / **`U0T` (GPIO1)** | Clean Hardware UART (`115200` baud) — call `Serial.setDebugOutput(false)` in firmware! |
| **5V Active Buzzer** *(NPN + Flyback)* | `+` (Long leg) | Main `+5V` rail | Place **`1N4007` diode** across `+` & `−` (silver stripe to `+5V`) |
| *(BC547 + 1 kΩ + 10 kΩ + 1N4007)* | `−` → `C`, `E` → `GND` | **`GPIO14`** → **`1 kΩ`** → `B` + **`10 kΩ` PD → GND** | **Check BC547 flat-face legs: `C - B - E` (Left→Right; OPPOSITE of 2N2222 `E-B-C`!)**. `10 kΩ` PD prevents floating/weak-pullup buzz; set `LOW` first in `setup()` (a brief ~50 ms ROM click at power-on is normal on ESP32 `GPIO14`). |

---

## Real-Life Component Identification & Polarity Quick Reference
- **BC547 NPN Transistor (TO-92):** Hold the **flat face toward you**, legs pointing down → Left = **Collector (`C`)** → Buzzer `−` & `1N4007` anode; Middle = **Base (`B`)** ← `1 kΩ` ← `ESP32-CAM GPIO14`; Right = **Emitter (`E`)** → `GND`. *(Do NOT use a 2N2222 pinout diagram — 2N2222 is `E-B-C`, reversed!)*
- **Resistors (4-Band 1/4W):**
  - **`1 kΩ` (need 3):** **Brown – Black – Red – Gold** (`R1` buzzer base, `R2` `D8→IO13`, `R3` `801S DO→D4`).
  - **`10 kΩ` (need 2):** **Brown – Black – Orange – Gold** (`R4` `IO13→GND` PD, `R5` `IO14→GND` PD).
- **Diodes (Silver/Light Band = Cathode = Output Direction):**
  - **`1N5819` Schottky:** Anode (plain black end) ← `MAIN +5V`; **Silver stripe → `NodeMCU VIN`**.
  - **`1N4007` Flyback:** Anode (plain black end) → Buzzer `−` / `BC547 C`; **Silver stripe → `MAIN +5V` / Buzzer `+`**.
- **Electrolytic Capacitors (`1000 µF` & `100 µF`):** **Longer leg = `+`** (`+5V` / `+3.3V`); **White/Silver `−` stripe + shorter leg = `GND`**. Ceramic `0.1 µF (104)` caps are non-polarized.
- **Physical Pin Orders (Looking at Rear / Pin Side Inside the Open Enclosure):**
  - **MF RC522 (Chip/Crystal side facing you, 8-pin header at bottom):** Left → Right is **`SDA (SS) | SCK | MOSI | MISO | IRQ (nc) | GND | RST | 3.3V`**.
  - **ESP8266 NodeMCU V3 (Stock board mounted PINS-UP so 30 pre-soldered pins face rear & Micro-USB faces front wall into the aligned side port):** Top row (`+Z`) is **`D0..D8, RX, TX`**; Bottom row (`-Z`) is **`A0..VU..GND, VIN`**. No desoldering of headers required!
  - **ESP32-CAM AI-Thinker (Upright in removable cradle — Do NOT insert a MicroSD card, it shares `IO13` & `IO14`!):** MicroSD cage + OV2640 lens sit at the **TOP (`+Z`)**; 24-pin FPC connector, **bottom-right White SMD Flash LED** (front camera view, `+X, -Z`), and 2.4 GHz PCB Wi-Fi antenna sit at the **BOTTOM (`-Z`)**. Both 8-pin headers occupy the **UPPER** portion of the board, running **TOP → BOTTOM** (looking at the rear/pin side inside the open enclosure):
    - **Right 8-pin row (`-X` / front-left), TOP → BOTTOM:** **`5V | GND | IO12 | IO13 | IO15 | IO14 | IO2 | IO4`** (`5V` & `GND` sit at the very **TOP** right below the `1000 µF + 0.1 µF` cap cradle; `IO4` is at the bottom — **never reverse top-to-bottom or `+5V` will destroy 3.3V `IO4`!**).
    - **Left 8-pin row (`+X` / front-right), TOP → BOTTOM:** **`3V3 | IO16 | IO0 | GND | VCC | U0R | U0T | GND`** (`3V3` is at the TOP; `U0R`, `U0T`, and `GND` sit at the BOTTOM right above the Flash LED).
  - **HLK-LD2402 24GHz Radar (`HLK-LD2402-V1.0` blue PCB, antenna + QFN SoC facing front `-Y` radome, 5-pin `J2` at bottom):** Looking at the **rear/pin side** inside the open enclosure, Left → Right is **`RX (Pin 5) | TX (Pin 4) | GND (Pin 3) | IO (Pin 2, nc) | 3V3 (Pin 1)`**. *(Front antenna side is left → right `V (3V3), IO, G, TX, RX`; verified against RoboticsBD `#3792` board photo — never confuse with unpopulated SWD pads!)*
  - **1.3" SH1106 OLED (RoboticsBD `#1064`):** Real board prints **`GND | VCC | SCL | SDA`** left-to-right on its **TOP** edge (FPC ribbon on bottom). The 3D-printed `oled_mount()` includes access notches on **both** top and bottom edges so you can mount it upright (native display) or 180°-rotated (pins at bottom, call `flipScreenVertically()` in firmware) — always match your wire to the exact PCB silkscreen!
  - **Existing Single-Board Firmware Note:** Older single-board sketches in `firmware/esp8266_rfid_gate/config.h` used `RC522 SS = D2` and `RST = D1`. In the dual-board build, `D1`/`D2` are Hardware I2C for the 1.3" OLED, so use **`RFID_SS_PIN = D3`** and **`RFID_RST_PIN = D0`** when configuring the dual-board firmware!

---

## Practical Assembly Tips & Permanent Enclosure Extras (Not in Breadboard Total)
- **NodeMCU V3 Breadboard Width Fix:** LoLin NodeMCU V3 is **11 holes wide (`27.94 mm`)**, covering all 10 rows of a single 830-point breadboard (leaving zero free holes!). Do **not** press NodeMCU V3 into the single breadboard — wire it off-board using the included **Female-to-Female + Male-to-Female jumper wires** (or place it across two breadboards side-by-side / use a NodeMCU V3 Base Shield).
- **Soldering Needed:** Solder segments from the **2.54mm 40-pin Male Header Strip** onto **HLK-LD2402 `J2` (5-pin)** (do NOT solder the 4-pin `J1` SWD port), **USB-C Female Breakout**, and **RC522** (if unsoldered).
- **USB-C Breakout Note:** Works directly with the captive-cable 5V 3A Raspberry Pi adapter (always outputs 5V). RoboticsBD `#3924` (~৳30) is a compact 4-pad `JRC-B008` breakout (`G, D+, D-, V`), while optional `#3865` (~৳90) is a 6-pin breakout (`21.6 × 12.8 mm`) exposing `VBUS, GND, D+, D-, CC1, CC2` (both fit the bottom `usbc_breakout_mount()` bay). If you ever power the 6-pin `#3865` from a **USB-C PD phone charger with a C-to-C cable**, add **2× `5.1 kΩ` resistors** (`CC1 → 5.1 kΩ → GND` and `CC2 → 5.1 kΩ → GND`).
- **Missing Items Needed ONLY When Moving Into the 3D-Printed Enclosure (`rfid_gate_enclosure.scad`):**
  1. **Dot-Type Veroboard / Perfboard** (cut to `48 × 36 mm`, ~৳35) — replaces the 830-pt breadboard inside the enclosure for AMS1117, BC547, diodes, resistors, and `+5V`/`+3.3V`/`GND` bus bars.
  2. **4× `M3 × 14 mm` Countersunk Screws** (rear cover fastening) + **2× or 3× Wall Screws & Wall Plugs** (for the 3 rear keyhole slots).
  3. **20–22 AWG Red & Black Hookup Wire** (for low-drop `+5V` and `GND` trunks inside the case) + **Heat-Shrink Tubing / Hot Glue or B-7000 Adhesive** + small zip ties.
  4. **3D-Printed Shell in PLA or PETG ONLY** (never carbon/metal-filled filament, which blocks 13.56 MHz RFID and 24 GHz radar).
- **NodeMCU V3 `VIN` Voltage Headroom Tip:** At 350 mA Wi-Fi TX peaks, `1N5819` drops `~0.35–0.45 V`, leaving `~4.55–4.70 V` at `VIN` (matching normal USB power through NodeMCU's onboard diode, just above its onboard AMS1117 dropout). Always use a genuine **5.0–5.1V 3A** supply + thick 20–22 AWG (or 2× parallel) `+5V`/`GND` wires so `VIN` never sags below `4.5V`.
- **Pre-Power-On Multimeter Safety Check (DO THIS BEFORE PLUGGING IN ESP8266 OR ESP32-CAM!):**
  1. With **NO boards connected**, plug in the 5V 3A USB-C adapter and measure: `MAIN +5V` rail = **`4.90–5.25V`**, `CLEAN +3.3V` rail (AMS1117 `OUT`) = **`3.25–3.35V`**, and after `1N5819` cathode (`VIN` pad) = **`4.55–4.85V`**.
  2. Power **801S** from `3.3V` & `GND` alone and check `DO` pin voltage at rest: tune the blue sensitivity pot until **`DO ≈ 3.3V` at rest** and drops to `~0V` when you firmly tap the sensor. Only then connect `DO → 1 kΩ → NodeMCU D4`!
  3. Check continuity between `MAIN +5V` and `GND` (must NOT beep/short!) and verify `1N5819` & `1N4007` silver stripes face the exact directions above.
