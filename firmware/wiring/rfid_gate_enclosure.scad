// ============================================================================
//  HRMDC SMART RFID ATTENDANCE & SECURITY GATE - PARAMETRIC ENCLOSURE
//  Wall-mounted, two-part, support-free FDM enclosure + Full Real-Life 3D Wiring
//  Units: millimetres
//
//  MASTER FILE. Every major dimension, component cavity, discrete part, and
//  pin-to-pin 3D wire matches the audited Dual-Board Hardware Architecture:
//    - Board 1 : ESP8266 NodeMCU V3 (LoLin CH340G, 58 x 31 mm)
//                -> MF RC522 RFID (SPI), 1.3" SH1106 OLED (I2C),
//                   801S Vibration Tamper (D4 FALLING IRQ via 1k + A0 check)
//                -> USB RX/TX remain 100% FREE; inline 1N5819 on +5V -> VIN
//    - Board 2 : ESP32-CAM AI-Thinker (OV2640, 27 x 40.5 mm, upright!)
//                -> HLK-LD2402 24GHz Presence Radar (J2 -> Hardware UART0)
//                -> 5V Active Buzzer (GPIO14 -> 1k -> BC547 + 1N4007 + 10k PD)
//                -> Trigger In (NodeMCU D8 -> 1k -> GPIO13 + 10k PD)
//                -> Dedicated 1000uF 16V + 0.1uF (104) Anti-Brownout Cap Cradle
//                   mounted RIGHT beside ESP32-CAM 5V/GND pins!
//    - Power   : Single 5V 3A USB Type-C Adapter -> USB-C Female Breakout (no switch)
//                -> Compact Power & Driver Veroboard (AMS1117-3.3V + 100uF +
//                   1N5819 + BC547 + 1N4007 + 3x 1kOhm + 2x 10kOhm)
//                -> Distributed 4x 0.1uF (104) ceramic caps (CAM, MCU, RC522, Radar)
//
//  REAL-LIFE WIRING GUIDE MODES:
//    - part = "internal"     : Rear cover off, looking into open rear with EVERY
//                              PCB silkscreen, discrete part, and 3D wire visible!
//    - part = "wiring_guide" : Ghost shell + full 3D electronics & wires (360° view)
//    - wire_filter           : Isolate one circuit at a time ("all", "pwr5v",
//                              "pwr3v3", "gnd", "rfid", "oled", "vib", "trigger",
//                              "radar", "buzzer") to guide real-life soldering!
//
//  RECOMMENDED 3D PRINT ORIENTATION (100% SUPPORT-FREE, PLA / PETG ONLY):
//    - BODY  : Front face down (open rear up). Use part = "body_print".
//    - COVER : Outer rear face down (spigot/keyhole pads up). Use part = "cover_print".
//    - Print size: 136 x 196 mm (fits Ender 3 220x220 / Bambu / Prusa beds).
//    - NEVER use metal-filled or carbon-fiber filament (blocks 13.56 MHz RFID
//      and 24 GHz mmWave radar through the thinned 1.6 mm front windows!).
// ============================================================================

/* [Output / view] */
// preview = assembled exterior; internal = rear cover off (real-life wiring view);
// wiring_guide = ghost shell + full 3D wiring loom; exploded = separated assembly;
// rear_view = back cover view; body/cover = CAD parts;
// body_print/cover_print = oriented flat on Z=0 for support-free FDM printing;
// components = electronics & wiring only.
part = "internal"; // [preview, internal, wiring_guide, exploded, rear_view, body, cover, body_print, cover_print, components]

/* [Real-Life Wiring Filter (isolate one circuit at a time)] */
wire_filter = "all"; // [all, pwr5v, pwr3v3, gnd, rfid, oled, vib, trigger, radar, buzzer]

show_components     = true;
show_wires          = true;
show_screws         = true;  // 4x M3 x 14 countersunk rear cover screws
show_gasket         = true;
show_usb_cable      = false; // toggle to preview external Micro-USB cable in flash port
show_usbc_cable     = false; // toggle to preview external 5V 3A USB-C power plug
show_graphics_inlay = true;
show_silkscreen     = true;

/* [Enclosure - overall] */
outer_w       = 136.0;   // overall width  (X: -68 .. +68)
outer_h       = 196.0;   // overall height (Z: -98 .. +98)
body_depth    = 40.0;    // front face (Y=0) to rear body rim (Y=40)
cover_t       = 6.0;     // rear cover thickness (Y=40 .. 46)
wall          = 3.0;     // side / top / bottom perimeter wall
front_wall    = 3.2;     // front panel thickness
corner_r      = 10.0;    // outer vertical corner radius
cover_tongue  = 3.0;     // depth of cover spigot into body (Y=37..40)
cover_clr     = 0.35;    // radial clearance of cover spigot
gasket_t      = 1.2;     // TPU gasket width
gasket_d      = 0.75;    // gasket groove depth

inner_w       = outer_w - 2*wall; // 130.0 (X: -65 .. +65)
inner_h       = outer_h - 2*wall; // 190.0 (Z: -95 .. +95)
inner_r       = corner_r - wall;  // 7.0

/* [Cover screws - 4x M3 x 14 countersunk] */
cover_screw_x   = 56.0;  // +/- from centre (boss X: 51.8 .. 60.2)
cover_screw_z   = 86.0;  // +/- from centre (boss Z: 81.8 .. 90.2)
cover_boss_d    = 8.4;   // boss outer diameter
cover_pilot_d   = 2.7;   // M3 thread-forming pilot hole
cover_thread_l  = 9.0;   // threaded depth
cover_cs_d      = 6.2;   // countersink diameter

/* [Front panel graphics & RF windows] */
// Front face is flat at Y = 0 (prints face-down with zero supports).
scan_cx         = 0.0;
scan_cz         = 1.0;
scan_w          = 64.0;
scan_h          = 76.0;
scan_r          = 10.0;
rf_wall_target  = 1.6;   // thinned plastic behind RC522 (13.56MHz) & LD2402 (24GHz)
rf_relief       = front_wall - rf_wall_target; // 1.6 mm pocket from inside
engrave_d       = 0.40;  // front/rear engraving depth

/* [1. ESP32-CAM AI-Thinker OV2640 - Upper-Left Upright (Removable Cradle)] */
// Mounted UPRIGHT (27.0 W x 40.5 H) so OV2640 captures upright landscape photos
// natively! MicroSD cage + OV2640 lens at TOP (+Z); 24-pin FPC, bottom-right
// White Flash LED (+X, -Z in front view), and PCB Wi-Fi antenna at BOTTOM (-Z).
// Both 8-pin headers sit on the UPPER portion running TOP (+Z) -> BOTTOM (-Z):
//   Front-left  (-X / rear right): 5V, GND, IO12, IO13, IO15, IO14, IO2, IO4
//   Front-right (+X / rear left) : 3V3, IO16, IO0, GND, VCC, U0R, U0T, GND
// Unplug 6 Dupont wires and lift straight out to dock onto ESP32-CAM-MB programmer.
cam_cx          = -41.5;
cam_cz          = 55.5;
cam_pcb_w       = 27.0;
cam_pcb_h       = 40.5;
cam_pcb_t       = 1.6;
cam_front_y     = 9.4;   // leaves 6.2 mm clear in front of PCB for 1.85 mm SD cage + 3.6 mm OV2640 base + tape
cam_comp_gap    = 0.4;
cam_comp_wall   = 1.8;
cam_lens_x      = cam_cx;         // -41.5 (centered on 27 mm width)
cam_lens_z      = cam_cz + 8.5;   // +64.0 (upper half, natural OV2640 lens center over MicroSD cage)
cam_lens_dia    = 9.2;            // Ø 7.6 mm barrel + clearance
cam_flash_x     = cam_cx + 10.6;  // -30.9 (bottom-right SMD white flash LED in front -Y view, GPIO4)
cam_flash_z     = cam_cz - 10.8;  // +44.7 (below 24-pin FPC & P1-1 GND, above Wi-Fi antenna keep-out)
cam_flash_dia   = 4.6;

/* [1b. ESP32-CAM Local Anti-Brownout Cap Cradle (1000uF 16V + 0.1uF 104)] */
// Mounted physically RIGHT ABOVE ESP32-CAM top 5V (k=0) & GND (k=1) pins (~18 mm leads!)
// Sized ID 10.6 mm so BOTH Ø 8 mm and standard Ø 10 mm 1000uF 16V caps fit cleanly
// (seat rubber-bung UP facing +Y rear for direct soldering; clear of M3 boss & Wi-Fi ant!).
cam_cap_x       = -43.5;
cam_cap_z       = 86.5;
cam_cap_d       = 10.0;  // accepts up to Ø 10 mm 1000uF 16V electrolytic (glue Ø 8 mm inside too)
cam_cap_h       = 13.0;  // 1000uF 16V body height
cam_cer_x       = -33.0; // 0.1uF (104) ceramic disc cleanly alongside 1000uF (with bridge notch)
cam_cer_z       = 86.5;

/* [2. 1.3in I2C OLED Display - SH1106 4-Pin (Upper-Center)] */
oled_cx         = 0.0;
oled_cz         = 59.0;
oled_pcb_w      = 35.4;
oled_pcb_h      = 33.5;
oled_pcb_t      = 1.6;
oled_front_y    = 6.2;
oled_glass_t    = 1.4;
oled_active_w   = 29.4;
oled_active_h   = 14.7;
oled_win_w      = 32.0;
oled_win_h      = 18.0;
oled_win_r      = 2.2;
oled_win_bezel  = 1.0;
oled_comp_gap   = 0.4;
oled_comp_wall  = 1.8;
oled_header_z   = oled_cz - 14.2; // 44.8

/* [3. HLK-LD2402 24GHz Static Presence Radar - Upper-Right behind 1.6mm Radome] */
// 5-pin J2 header (2.54 mm pitch) along bottom edge: 1:3V3, 2:IO(nc), 3:GND, 4:TX, 5:RX.
// 4-pin J1 SWD header along top edge is NOT used!
radar_cx        = 42.5;
radar_cz        = 66.0;
radar_pcb_w     = 20.0;
radar_pcb_h     = 20.0;
radar_pcb_t     = 1.2;
radar_front_y   = 3.2;   // 1.6 mm air gap behind 1.6 mm radome (clears front QFN SoC & SMDs on HLK-LD2402-V1.0)
radar_comp_gap  = 0.35;
radar_comp_wall = 1.75;
radar_j2_z      = radar_cz - 8.0; // 58.0

/* [4. 5V Active Buzzer - Upper-Right below Radar] */
buzzer_x             = 42.5;
buzzer_z             = 41.5;
buzzer_d             = 12.0;
buzzer_h             = 9.5;
buzzer_holder_od     = 16.0;
buzzer_holder_id     = 12.3;
buzzer_holes         = 8;
buzzer_hole_d        = 1.7;
buzzer_hole_pcd      = 7.6;
buzzer_centre_hole_d = 2.2;

/* [5. MF RC522 13.56MHz RFID Reader - Center behind 1.6mm Scan Window] */
rc_cx           = 0.0;
rc_cz           = 1.0;
rc_pcb_w        = 40.0;
rc_pcb_h        = 60.0;
rc_pcb_t        = 1.6;
rc_front_y      = 2.6;   // antenna side 1.0 mm behind 1.6 mm thinned scan window
rc_comp_gap     = 0.4;
rc_comp_wall    = 1.8;
rc_hz           = rc_cz - 27.2; // -26.2

/* [6. 801S Vibration Tamper Sensor - Middle-Left (Rigidly Coupled to Shell)] */
vib_cx          = -46.0;
vib_cz          = -8.0;
vib_pcb_w       = 20.0;  // mounted vertically (20 W x 32 H)
vib_pcb_h       = 32.0;
vib_pcb_t       = 1.6;
vib_front_y     = 4.2;   // rigidly glued to inner front wall for shock transfer
vib_comp_gap    = 0.35;
vib_comp_wall   = 1.75;
vib_hz          = vib_cz - 13.5; // -21.5

/* [7. Power, Protection & Buzzer Driver Veroboard - Lower-Left] */
// Holds AMS1117-3.3V, 100uF, 1N5819, BC547 (C-B-E), 1N4007, 3x 1kOhm, 2x 10kOhm,
// plus MAIN +5V, CLEAN +3.3V, and COMMON GND solder bus bars.
pwr_cx          = -36.5;
pwr_cz          = -56.5;
pwr_w           = 48.0;
pwr_h           = 36.0;
pwr_t           = 1.6;
pwr_front_y     = 6.0;
pwr_comp_gap    = 0.4;
pwr_comp_wall   = 1.6;

/* [8. ESP8266 NodeMCU V3 LoLin CH340G - Lower-Right against +X Flash USB Port] */
// Exact LoLin V3 footprint (58.0 x 31.0 mm, 27.94 mm pin-row spacing!).
// Mounted PINS-UP (30 pre-soldered header pins face open rear +Y for direct Dupont
// access & unplugging D3/D4; ESP-12E shield & Micro-USB face -Y front wall,
// aligned DEAD-CENTER with stepped +X side-wall Micro-USB port!).
// Because the stock board is flipped pins-up, D0..D8 is the TOP (+Z) row and
// A0..VU..GND..VIN is the BOTTOM (-Z) row — zero desoldering required!
nodemcu_w        = 58.0;  // long axis, X
nodemcu_h        = 31.0;  // short axis, Z
nodemcu_t        = 1.6;
nodemcu_cx       = inner_w/2 - 0.5 - nodemcu_w/2; // +35.5 (+X edge at +64.5)
nodemcu_cz       = -58.5;
nodemcu_front_y  = 9.0;   // leaves 5.8 mm under PCB for 3.4 mm ESP-12E shield & 3.0 mm Micro-USB
nodemcu_comp_gap = 0.35;
nodemcu_comp_wall= 1.65;
nodemcu_row_half = 13.97; // 27.94 mm / 2 (11 x 2.54 mm LoLin V3 row spacing)

/* [9. USB Type-C Female Breakout (5V 3A Main Power Input - Bottom Wall, NO Switch)] */
// Exact RoboticsBD 6-pin breakout footprint: 21.6 x 12.8 mm (VBUS, GND, D+, D-, CC1, CC2).
usbc_w           = 21.6;
usbc_h           = 12.8;
usbc_t           = 1.6;
usbc_cx          = 0.0;
usbc_cz          = -inner_h/2 + 0.5 + usbc_h/2; // -88.1 (-Z edge at -94.5)
usbc_front_y     = 9.0;
usbc_comp_gap    = 0.35;
usbc_comp_wall   = 1.65;
usbc_shell_w     = 9.0;
usbc_shell_h     = 3.2;
usbc_shell_l     = 7.2;

/* [Side Micro-USB Flashing Port (+X Wall) & Bottom USB-C 5V 3A Power Port (-Z Wall)] */
usb_w            = 7.6;
usb_t            = 3.0;
usb_len          = 5.8;
usb_overhang     = 1.2;
// Micro-USB sits on -Y (component) underside of pins-up NodeMCU V3: Y = 9.0 - 1.5 = 7.5 mm
usb_port_y       = nodemcu_front_y - usb_t/2;             // 7.5 (hood Y: 3.9..11.1, clear of front_wall 3.2!)
usb_port_z       = nodemcu_cz;                            // -58.5
usb_inner_h_y    = 4.4;
usb_inner_w_z    = 9.0;
usb_hood_h_y     = 7.2;
usb_hood_w_z     = 11.8;
usb_hood_depth   = 2.2;

usbc_port_x      = usbc_cx;                                      // 0.0
usbc_port_y      = usbc_front_y + usbc_t + usbc_shell_h/2;       // 12.2
usbc_inner_w_x   = 10.2;
usbc_inner_h_y   = 4.4;
usbc_hood_w_x    = 13.4;
usbc_hood_h_y    = 7.4;
usbc_hood_depth  = 2.2;

/* [Rear Cover Keyhole Wall Mounts (3 blind keyholes inside reinforced pads)] */
wall_keyhole_x     = 38.0;
wall_keyhole_z     = 72.0;   // upper pair centre
wall_keyhole_low_z = -68.0;  // lower single keyhole centre
keyhole_entry_d    = 8.4;
keyhole_slot_w     = 4.4;
keyhole_slot_l     = 13.0;
keyhole_lip_t      = 1.8;
keyhole_head_d     = 9.0;
keyhole_depth      = 4.8;

/* [Hardware Constants] */
header_pitch     = 2.54;
esp_shield_w     = 15.0;
esp_shield_h     = 12.0;
esp_shield_t     = 2.6;
rc_chip_w        = 5.0;
resistor_body_l  = 6.3;
resistor_body_d  = 2.3;

/* [Wiring Loom Parameters] */
wire_r           = 0.55;   // 24 AWG signal jumper radius
pwr_wire_r       = 0.72;   // 20-22 AWG main +5V / GND trunk radius
wire_steps       = 5;      // Catmull-Rom samples per control segment

/* [Presentation & Realistic Materials] */
graphics_inlay_color = [0.38, 0.42, 0.48];
body_color       = [0.80, 0.83, 0.87];
cover_color      = [0.72, 0.76, 0.81];
pcb_blue         = [0.04, 0.24, 0.56];
pcb_dark_blue    = [0.05, 0.14, 0.36];
pcb_black        = [0.09, 0.10, 0.12];
pcb_green        = [0.06, 0.36, 0.16];
pcb_red          = [0.68, 0.08, 0.08];
pcb_teal         = [0.04, 0.42, 0.38];
pcb_vero         = [0.68, 0.47, 0.18];
copper_color     = [0.85, 0.58, 0.22];
gold_color       = [0.95, 0.76, 0.24];
metal_color      = [0.72, 0.76, 0.81];
nickel_color     = [0.78, 0.80, 0.83];
black_color      = [0.045, 0.050, 0.060];
ic_color         = [0.10, 0.10, 0.12];
silk_color       = [0.94, 0.95, 0.96];
oled_glass_col   = [0.03, 0.04, 0.06];
oled_active_col  = [0.01, 0.02, 0.04];
oled_px_col      = [0.22, 0.80, 0.98];
kapton_color     = [0.78, 0.48, 0.08];
red_color        = [0.90, 0.05, 0.04];
ceramic_color    = [0.92, 0.42, 0.08];

// Wire Palette (Matches rfid_security_wiring_diagram.html color-for-color!)
wire_red         = [0.92, 0.18, 0.18]; // MAIN +5V
wire_amber       = [0.96, 0.62, 0.05]; // CLEAN +3.3V
wire_black       = [0.16, 0.19, 0.24]; // COMMON GND (dark slate so visible on dark PCBs)
wire_blue        = [0.15, 0.39, 0.92]; // OLED SCL (D1)
wire_cyan        = [0.03, 0.72, 0.83]; // OLED SDA (D2)
wire_indigo      = [0.39, 0.40, 0.95]; // RC522 SS (D3)
wire_sky         = [0.22, 0.74, 0.97]; // RC522 RST (D0)
wire_yellow      = [0.96, 0.78, 0.06]; // RC522 SCK (D5)
wire_green       = [0.08, 0.66, 0.28]; // RC522 MISO (D6)
wire_orange      = [0.96, 0.40, 0.06]; // RC522 MOSI (D7)
wire_pink        = [0.93, 0.28, 0.60]; // 801S DO -> 1k -> D4 IRQ
wire_magenta     = [0.85, 0.27, 0.94]; // 801S AO -> A0
wire_violet      = [0.55, 0.36, 0.96]; // Trigger D8 -> 1k -> CAM IO13
wire_emerald     = [0.06, 0.73, 0.51]; // Radar TX -> CAM U0R
wire_lime        = [0.52, 0.80, 0.09]; // Radar RX <- CAM U0T
wire_teal        = [0.08, 0.72, 0.65]; // Buzzer Driver CAM IO14 -> BC547 -> Buzzer (-)

// HRMDC College Crest Logo Colors (Preview Inlays)
logo_red         = [0.84, 0.15, 0.12];
logo_green       = [0.08, 0.52, 0.18];
logo_navy        = [0.12, 0.16, 0.56];
logo_gold        = [0.95, 0.75, 0.08];
logo_coral       = [0.90, 0.56, 0.42];
logo_sky         = [0.65, 0.80, 0.90];
logo_cyan        = [0.04, 0.60, 0.86];
logo_olive       = [0.55, 0.68, 0.22];
logo_grey        = [0.52, 0.52, 0.54];
logo_dark        = [0.08, 0.08, 0.09];

$fa = 6;
$fs = 0.5;

// ============================================================================
//  LOW-LEVEL GEOMETRY HELPERS
// ============================================================================

module rrect(w, h, r) {
    if (r > 0) {
        hull() {
            for (x = [-w/2 + r, w/2 - r])
                for (y = [-h/2 + r, h/2 - r])
                    translate([x, y]) circle(r = r);
        }
    } else {
        square([w, h], center = true);
    }
}

// Extrude a 2D XZ profile along +Y (spans Y = y0 .. y0 + h). 2D y -> world Z.
module prism_y(y0, h) {
    translate([0, y0 + h, 0])
        rotate([90, 0, 0])
            linear_extrude(height = h, convexity = 24)
                children();
}

// Extrude a 2D YZ profile along +X (spans X = x0 .. x0 + h). 2D x -> Y, 2D y -> Z.
module prism_x(x0, h) {
    translate([x0, 0, 0])
        rotate([90, 0, 90])
            linear_extrude(height = h, convexity = 24)
                children();
}

// Extrude a 2D XY profile along +Z (spans Z = z0 .. z0 + h).
module prism_z(z0, h) {
    translate([0, 0, z0])
        linear_extrude(height = h, convexity = 24)
            children();
}

// Cylinder whose axis is Y, spanning y0 .. y0 + h.
module cyl_y(x, z, r, y0, h, fn = 40) {
    translate([x, y0 + h, z])
        rotate([90, 0, 0])
            cylinder(h = h, r = r, $fn = fn);
}

// Truncated cone on Y; r1 is at the y0+h end and r2 at y0.
module cone_y(x, z, y0, h, r1, r2, fn = 40) {
    translate([x, y0 + h, z])
        rotate([90, 0, 0])
            cylinder(h = h, r1 = r1, r2 = r2, $fn = fn);
}

module ring_rrect(w, h, r, t) {
    difference() {
        rrect(w, h, r);
        rrect(w - 2*t, h - 2*t, max(0.2, r - t));
    }
}

module contactless_arc_2d(r, th) {
    intersection() {
        difference() {
            circle(r = r + th);
            circle(r = r);
        }
        polygon([[0, 0], [30, -22], [30, 22]]);
    }
}

module rfid_symbol_2d() {
    difference() {
        circle(d = 44.0);
        circle(d = 42.6);
    }
    translate([-7.0, 0])
        difference() {
            rrect(23.0, 15.0, 2.2);
            rrect(20.4, 12.4, 1.1);
        }
    translate([-10.0, 0]) rrect(4.6, 4.6, 0.6);
    for (z = [-1.5, 1.5])
        translate([-13.0, z]) square([4.0, 0.45], center = true);
    translate([5.5, 0])
        for (r = [5.0, 9.0, 13.0])
            contactless_arc_2d(r, 1.15);
}

module radar_symbol_2d() {
    circle(r = 1.4, $fn = 20);
    for (r = [3.6, 6.2, 8.8]) {
        intersection() {
            difference() {
                circle(r = r + 0.85, $fn = 36);
                circle(r = r, $fn = 36);
            }
            polygon([[0, 0], [-14, 12], [14, 12]]);
        }
        intersection() {
            difference() {
                circle(r = r + 0.85, $fn = 36);
                circle(r = r, $fn = 36);
            }
            polygon([[0, 0], [-14, -12], [14, -12]]);
        }
    }
}

module usb_icon_2d(s = 1.0) {
    scale([s, s]) {
        square([5.2, 0.45], center = true);
        translate([-2.8, 0]) circle(r = 0.65, $fn = 16);
        translate([2.8, 0]) polygon([[1.0, 0], [-0.2, 0.65], [-0.2, -0.65]]);
        translate([-0.5, 0.9]) rotate([0, 0, 45]) square([1.8, 0.35], center = true);
        translate([1.0, 1.45]) square([1.8, 0.35], center = true);
        translate([2.0, 1.45]) square([0.85, 0.85], center = true);
        translate([-1.2, -0.85]) rotate([0, 0, -45]) square([1.7, 0.35], center = true);
        translate([0.2, -1.35]) square([1.7, 0.35], center = true);
        translate([1.2, -1.35]) circle(r = 0.48, $fn = 16);
    }
}

// ============================================================================
//  HRMDC COLLEGE CREST LOGO (Normalized 100 mm diameter -> scale(d/100))
// ============================================================================

module star5_2d(r_out = 4.6, r_in = 1.85) {
    polygon([
        for (i = [0 : 9])
            let(a = 90 + i * 36, r = (i % 2 == 0) ? r_out : r_in)
            [r * cos(a), r * sin(a)]
    ]);
}

module arc_text_top_2d(txt, r, start_deg, end_deg, sz) {
    n = len(txt);
    step = (n > 1) ? (start_deg - end_deg) / (n - 1) : 0;
    for (i = [0 : n - 1]) {
        a = start_deg - i * step;
        rotate([0, 0, a])
            translate([r, 0])
                rotate([0, 0, -90])
                    text(txt[i], size = sz, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
    }
}

module arc_text_bot_2d(txt, r, start_deg, end_deg, sz) {
    n = len(txt);
    step = (n > 1) ? (end_deg - start_deg) / (n - 1) : 0;
    for (i = [0 : n - 1]) {
        a = start_deg + i * step;
        rotate([0, 0, a])
            translate([r, 0])
                rotate([0, 0, 90])
                    text(txt[i], size = sz, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
    }
}

module logo_rings_2d() {
    difference() { circle(r = 50.0, $fn = 72); circle(r = 48.2, $fn = 72); }
    difference() { circle(r = 35.0, $fn = 64); circle(r = 33.2, $fn = 64); }
}

module logo_stars_2d() {
    for (sx = [-1, 1])
        translate([sx * 41.6, 0]) star5_2d(4.6, 1.85);
}

module logo_pediment_2d() {
    polygon([[-17.5, 21.5], [17.5, 21.5], [0, 29.2]]);
}

module logo_temple_trim_2d() {
    translate([0, 19.6]) square([31.0, 1.7], center = true);
    for (sx = [-1, 1]) {
        translate([sx * 10.2, 6.7]) square([10.0, 1.2], center = true);
        translate([sx * 10.2, 4.7]) square([11.2, 1.2], center = true);
    }
}

module logo_pillar_2d(x, y0 = 8.4, h = 10.2) {
    translate([x, y0 + h/2]) square([3.4, h - 1.6], center = true);
    translate([x, y0 + 0.5]) square([5.2, 1.0], center = true);
    translate([x, y0 + h - 0.5]) square([5.2, 1.0], center = true);
}

module logo_torch_handle_2d() {
    polygon([[-1.3, -17.5], [1.3, -17.5], [2.4, -0.8], [-2.4, -0.8]]);
    polygon([[-2.5, -0.8], [2.5, -0.8], [4.6, 3.0], [-4.6, 3.0]]);
    translate([0, 3.6]) square([10.4, 1.3], center = true);
}

module logo_flame_2d() {
    difference() {
        union() {
            hull() {
                translate([0, 8.2]) circle(r = 4.6, $fn = 24);
                translate([0, 17.8]) circle(r = 0.5, $fn = 12);
            }
            hull() {
                translate([-2.5, 7.6]) circle(r = 2.6, $fn = 20);
                translate([-5.0, 12.8]) circle(r = 0.45, $fn = 12);
            }
            hull() {
                translate([2.5, 7.6]) circle(r = 2.6, $fn = 20);
                translate([5.0, 12.8]) circle(r = 0.45, $fn = 12);
            }
        }
        hull() {
            translate([0, 6.6]) circle(r = 1.6, $fn = 16);
            translate([0, 11.2]) circle(r = 0.35, $fn = 10);
        }
    }
}

module logo_book_2d() {
    difference() {
        union() {
            for (sx = [-1, 1]) {
                polygon([[sx*1.5, -16.8], [sx*18.5, -14.2], [sx*18.5, -2.5], [sx*1.5, -5.2]]);
                polygon([[sx*1.5, -18.6], [sx*19.2, -15.8], [sx*19.2, -14.8], [sx*1.5, -17.6]]);
            }
        }
        for (sx = [-1, 1])
            polygon([[sx*3.0, -15.2], [sx*16.6, -12.9], [sx*16.6, -4.1], [sx*3.0, -6.5]]);
    }
}

module logo_book_letters_2d() {
    translate([-9.8, -9.8])
        text("H", size = 5.6, font = "Arial:style=Bold", halign = "center", valign = "center");
    translate([9.8, -9.8])
        text("R", size = 5.6, font = "Arial:style=Bold", halign = "center", valign = "center");
}

module logo_laurels_2d() {
    for (sx = [-1, 1]) {
        for (i = [0 : 6]) {
            a = -50 + i * 11;
            p1 = [sx * 24.5 * cos(a), 24.5 * sin(a) - 3.0];
            p2 = [sx * 24.5 * cos(a + 11), 24.5 * sin(a + 11) - 3.0];
            hull() {
                translate(p1) circle(r = 0.45, $fn = 10);
                translate(p2) circle(r = 0.45, $fn = 10);
            }
            translate(p1) {
                rotate([0, 0, sx * (a + 36)])
                    translate([sx * 2.1, 0]) scale([2.2, 0.85]) circle(r = 1.0, $fn = 12);
                rotate([0, 0, sx * (a - 28)])
                    translate([-sx * 1.9, 0.5]) scale([2.0, 0.80]) circle(r = 1.0, $fn = 12);
            }
        }
    }
}

module logo_estd_2d() {
    translate([0, -24.4])
        text("ESTD - 1996", size = 3.6, font = "Arial:style=Bold",
             halign = "center", valign = "center");
}

module hrmdc_logo_2d(d = 34.0) {
    scale([d / 100.0, d / 100.0]) {
        logo_rings_2d();
        logo_stars_2d();
        arc_text_top_2d("HEDAYET RASHIDA MEMORIAL DEGREE COLLEGE", 41.6, 162, 18, 3.6);
        arc_text_bot_2d("KNOWLEDGE IS THE AIM OF LIFE", 41.6, 206, 334, 3.6);
        logo_pediment_2d();
        logo_temple_trim_2d();
        logo_pillar_2d(-10.2);
        logo_pillar_2d(0.0);
        logo_pillar_2d(10.2);
        logo_torch_handle_2d();
        logo_flame_2d();
        logo_book_2d();
        logo_book_letters_2d();
        logo_laurels_2d();
        logo_estd_2d();
    }
}

module hrmdc_logo_colored_inlay(d = 34.0, y0 = 0.30, th = 0.08) {
    s = d / 100.0;
    color(logo_dark)  prism_y(y0, th) scale([s, s]) { logo_rings_2d(); logo_torch_handle_2d(); logo_estd_2d(); }
    color(logo_cyan)  prism_y(y0, th) scale([s, s]) logo_stars_2d();
    color(logo_red)   prism_y(y0, th) scale([s, s]) {
        arc_text_top_2d("HEDAYET RASHIDA MEMORIAL DEGREE COLLEGE", 41.6, 162, 18, 3.6);
        logo_flame_2d();
        logo_book_letters_2d();
    }
    color(logo_green) prism_y(y0, th) scale([s, s])
        arc_text_bot_2d("KNOWLEDGE IS THE AIM OF LIFE", 41.6, 206, 334, 3.6);
    color(logo_gold)  prism_y(y0, th) scale([s, s]) logo_pediment_2d();
    color(logo_grey)  prism_y(y0, th) scale([s, s]) logo_temple_trim_2d();
    color(logo_coral) prism_y(y0, th) scale([s, s]) { logo_pillar_2d(-10.2); logo_pillar_2d(10.2); }
    color(logo_sky)   prism_y(y0, th) scale([s, s]) logo_pillar_2d(0.0);
    color(logo_navy)  prism_y(y0, th) scale([s, s]) logo_book_2d();
    color(logo_olive) prism_y(y0, th) scale([s, s]) logo_laurels_2d();
}

module hrmdc_logo_colored_inlay_rear(d = 52.0, y0 = 0.30, th = 0.08) {
    s = d / 100.0;
    color(logo_dark)  prism_y(y0, th) mirror([1,0,0]) scale([s, s]) { logo_rings_2d(); logo_torch_handle_2d(); logo_estd_2d(); }
    color(logo_cyan)  prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_stars_2d();
    color(logo_red)   prism_y(y0, th) mirror([1,0,0]) scale([s, s]) {
        arc_text_top_2d("HEDAYET RASHIDA MEMORIAL DEGREE COLLEGE", 41.6, 162, 18, 3.6);
        logo_flame_2d();
        logo_book_letters_2d();
    }
    color(logo_green) prism_y(y0, th) mirror([1,0,0]) scale([s, s])
        arc_text_bot_2d("KNOWLEDGE IS THE AIM OF LIFE", 41.6, 206, 334, 3.6);
    color(logo_gold)  prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_pediment_2d();
    color(logo_grey)  prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_temple_trim_2d();
    color(logo_coral) prism_y(y0, th) mirror([1,0,0]) scale([s, s]) { logo_pillar_2d(-10.2); logo_pillar_2d(10.2); }
    color(logo_sky)   prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_pillar_2d(0.0);
    color(logo_navy)  prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_book_2d();
    color(logo_olive) prism_y(y0, th) mirror([1,0,0]) scale([s, s]) logo_laurels_2d();
}

// ============================================================================
//  BODY - OUTER SHELL + CUSTOM DROP-IN COMPARTMENTS FOR ALL 9 MODULES
// ============================================================================

module body_shell() {
    difference() {
        prism_y(0, body_depth) rrect(outer_w, outer_h, corner_r);
        prism_y(front_wall, body_depth - front_wall + 0.5)
            rrect(inner_w, inner_h, inner_r);
    }
}

module body_screw_bosses() {
    for (sx = [-1, 1]) for (sz = [-1, 1]) {
        x = sx*cover_screw_x;
        z = sz*cover_screw_z;
        difference() {
            cyl_y(x, z, cover_boss_d/2,
                  front_wall - 0.8, body_depth - front_wall + 0.8, 48);
            cyl_y(x, z, cover_pilot_d/2,
                  body_depth - cover_thread_l,
                  cover_thread_l + 0.2, 32);
            cone_y(x, z, body_depth - 0.8, 0.85,
                   cover_pilot_d/2 + 0.64, cover_pilot_d/2, 32);
        }
    }
}

module esp32cam_mount() {
    // Upright removable drop-in cradle for AI-Thinker ESP32-CAM (27 x 40.5 mm).
    // Includes a centered square OV2640 lens alignment collar on the inner front
    // face so the flexible camera lens seats dead-center in the front aperture!
    w_in   = cam_pcb_w + 2*cam_comp_gap;
    h_in   = cam_pcb_h + 2*cam_comp_gap;
    w_out  = w_in + 2*cam_comp_wall;
    h_out  = h_in + 2*cam_comp_wall;
    y0     = front_wall - 0.8;
    wall_h = cam_front_y + cam_pcb_t + 1.6 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([cam_cx, cam_cz])
                ring_rrect(w_out, h_out, 2.0, cam_comp_wall);
        // Side Dupont notches aligned with true UPPER 8-pin header span (cam_cz - 5.2 .. +18.3)
        // Floor stays at Y = cam_front_y + cam_pcb_t so full 1.6 mm PCB thickness is gripped!
        for (sx = [-1, 1])
            translate([cam_cx + sx*(w_in/2 + cam_comp_wall/2),
                       cam_front_y + cam_pcb_t + 1.4, cam_cz + 6.6])
                cube([cam_comp_wall + 1.2, 2.8, 23.8], center = true);
        // Top MicroSD cage overhang relief notch — open to +Y rear (0 overhang/bridge & drops straight in!)
        translate([cam_cx, cam_front_y + 0.8, cam_cz + h_in/2 + cam_comp_wall/2])
            cube([16.0, 6.8, cam_comp_wall + 1.2], center = true);
        // Bottom ESP-32S Wi-Fi antenna overhang relief notch (real module overhangs ~0.8 mm at rear!)
        translate([cam_cx, cam_front_y + cam_pcb_t + 1.2, cam_cz - h_in/2 - cam_comp_wall/2])
            cube([19.6, 2.8, cam_comp_wall + 1.2], center = true);
    }
    // 4 symmetric corner standoffs holding ESP32-CAM PCB at Y = cam_front_y:
    // - Bottom pair (4.4 x 4.0 mm, Z = -20.25 .. -16.25) gives 3.15 mm solid margin below
    //   the bottom-right (+X, -Z) Flash LED aperture (Z_min = -13.10) & clears FPC!
    // - Top pair (4.2 x 3.0 mm, Z = +17.25 .. +20.25) clears BOTH MicroSD cage (+/-7.25)
    //   and top 5V/3V3 (k=0, Z=+15.4) front solder pads by >= 0.90 mm!
    for (sx = [-1, 1]) {
        translate([cam_cx + sx*(cam_pcb_w/2 - 2.2),
                   (y0 + cam_front_y)/2,
                   cam_cz - (cam_pcb_h/2 - 2.0)])
            cube([4.4, cam_front_y - y0, 4.0], center = true);
        translate([cam_cx + sx*(cam_pcb_w/2 - 2.1),
                   (y0 + cam_front_y)/2,
                   cam_cz + (cam_pcb_h/2 - 1.5)])
            cube([4.2, cam_front_y - y0, 3.0], center = true);
    }

    // OV2640 8.5 x 8.5 mm lens centering collar on inner front face (Y = front_wall .. 6.4)
    difference() {
        prism_y(front_wall - 0.5, 3.7)
            translate([cam_lens_x, cam_lens_z])
                ring_rrect(11.6, 11.6, 1.5, 1.4);
        // Bottom slot for OV2640 FPC flex cable
        translate([cam_lens_x, front_wall + 2.1, cam_lens_z - 5.1])
            cube([6.4, 3.4, 2.4], center = true);
    }
}

module cam_cap_cradle() {
    // Dedicated local cradle RIGHT ABOVE ESP32-CAM top 5V/GND for 1000uF 16V (up to Ø10mm) + 0.1uF (104)
    difference() {
        union() {
            cyl_y(cam_cap_x, cam_cap_z, cam_cap_d/2 + 1.8, front_wall - 0.8, 10.6, 40);
            // Adjacent clip for the 0.1uF (104) ceramic bypass cap
            translate([cam_cer_x, front_wall + 4.7, cam_cer_z])
                cube([5.4, 10.2, 7.6], center = true);
        }
        cyl_y(cam_cap_x, cam_cap_z, cam_cap_d/2 + 0.3, front_wall + 0.2, 10.2, 40);
        // Side lead slot facing DOWN (-Z) toward ESP32-CAM top 5V/GND pins
        translate([cam_cap_x, front_wall + 6.8, cam_cap_z - cam_cap_d/2 - 0.8])
            cube([5.2, 7.4, 3.2], center = true);
        // Inner cavity for 0.1uF (104) ceramic disc + lead-bridge slot toward 1000uF
        translate([cam_cer_x, front_wall + 5.5, cam_cer_z])
            cube([3.2, 9.2, 5.4], center = true);
        translate([(cam_cap_x + cam_cer_x)/2, front_wall + 7.5, cam_cer_z])
            cube([6.0, 6.2, 4.8], center = true);
    }
}

module oled_mount() {
    // 4-sided drop-in glue compartment for the 1.3" SH1106 OLED module
    w_in   = oled_pcb_w + 2*oled_comp_gap;
    h_in   = oled_pcb_h + 2*oled_comp_gap;
    w_out  = w_in + 2*oled_comp_wall;
    h_out  = h_in + 2*oled_comp_wall;
    y0     = front_wall - 0.8;
    wall_h = oled_front_y + oled_pcb_t + 1.5 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([oled_cx, oled_cz])
                ring_rrect(w_out, h_out, 2.0, oled_comp_wall);
        // Top AND bottom center notches (fits upright RoboticsBD #1064 top-header OR 180°-flipped bottom-header!)
        for (sz = [-1, 1])
            translate([oled_cx, oled_front_y + oled_pcb_t + 1.0, oled_cz + sz*(h_in/2 + oled_comp_wall/2)])
                cube([14.0, 4.2, oled_comp_wall + 1.2], center = true);
    }
    // 4 corner pedestals supporting PCB at Y = oled_front_y (clear of glass & FPC ribbon)
    for (sx = [-1, 1]) for (sz = [-1, 1])
        translate([oled_cx + sx*13.2,
                   (y0 + oled_front_y)/2,
                   oled_cz + sz*(sz > 0 ? 14.5 : 13.8)])
            cube([6.0, oled_front_y - y0, sz > 0 ? 4.0 : 5.0], center = true);
}

module radar_mount() {
    // Drop-in compartment for HLK-LD2402 20 x 20 mm 24GHz radar behind 1.6 mm radome
    w_in   = radar_pcb_w + 2*radar_comp_gap;
    h_in   = radar_pcb_h + 2*radar_comp_gap;
    w_out  = w_in + 2*radar_comp_wall;
    h_out  = h_in + 2*radar_comp_wall;
    y0     = rf_wall_target - 0.2;
    wall_h = radar_front_y + radar_pcb_t + 1.6 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([radar_cx, radar_cz])
                ring_rrect(w_out, h_out, 1.8, radar_comp_wall);
        // Bottom notch for 5-pin J2 header (2.54 mm pitch)
        translate([radar_cx, radar_front_y + radar_pcb_t + 0.8,
                   radar_cz - h_in/2 - radar_comp_wall/2])
            cube([14.5, 3.6, radar_comp_wall + 1.2], center = true);
    }
    // 4 corner pads supporting PCB at Y = radar_front_y (leaves 1.0 mm air gap to radome)
    for (sx = [-1, 1]) for (sz = [-1, 1])
        translate([radar_cx + sx*(radar_pcb_w/2 - 2.0),
                   (y0 + radar_front_y)/2,
                   radar_cz + sz*(radar_pcb_h/2 - 2.0)])
            cube([4.0, radar_front_y - y0, 4.0], center = true);
}

module buzzer_holder() {
    difference() {
        cyl_y(buzzer_x, buzzer_z, buzzer_holder_od/2,
              front_wall - 0.8, 10.6, 48);
        cyl_y(buzzer_x, buzzer_z, buzzer_holder_id/2,
              front_wall - 0.9, 11.1, 48);
        for (a = [0, 120, 240])
            translate([buzzer_x, front_wall + 6.8, buzzer_z])
                rotate([0, a, 0])
                    translate([6.6, 0, 0])
                        cube([3.4, 6.0, 1.4], center = true);
    }
}

module rc522_mount() {
    // 4-sided drop-in glue compartment for MF RC522 (40 x 60 mm) behind 1.6 mm window
    w_in   = rc_pcb_w + 2*rc_comp_gap;
    h_in   = rc_pcb_h + 2*rc_comp_gap;
    w_out  = w_in + 2*rc_comp_wall;
    h_out  = h_in + 2*rc_comp_wall;
    y0     = rf_wall_target - 0.2;
    wall_h = rc_front_y + rc_pcb_t + 1.5 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([rc_cx, rc_cz])
                ring_rrect(w_out, h_out, 2.0, rc_comp_wall);
        // Finger/glue access notches along left & right walls
        for (sx = [-1, 1])
            translate([rc_cx + sx*(w_in/2 + rc_comp_wall/2),
                       rc_front_y + rc_pcb_t + 0.5, rc_cz])
                cube([rc_comp_wall + 1.2, 2.6, 22.0], center = true);
        // Bottom notch for 8-pin SPI header clearance
        translate([rc_cx, rc_front_y + rc_pcb_t + 0.8, rc_cz - h_in/2 - rc_comp_wall/2])
            cube([22.5, 3.0, rc_comp_wall + 1.2], center = true);
    }
    // 4 corner pads supporting antenna side at Y = rc_front_y
    for (sx = [-1, 1]) for (sz = [-1, 1])
        translate([rc_cx + sx*(rc_pcb_w/2 - 2.6),
                   (y0 + rc_front_y)/2,
                   rc_cz + sz*(rc_pcb_h/2 - 2.6)])
            cube([5.2, rc_front_y - y0, 5.2], center = true);
}

module vib801s_mount() {
    // Rigid compartment for 801S Vibration Sensor (20 x 32 mm vertical).
    // Firmly coupled to the front wall so knocks/tampering transfer directly!
    w_in   = vib_pcb_w + 2*vib_comp_gap;
    h_in   = vib_pcb_h + 2*vib_comp_gap;
    w_out  = w_in + 2*vib_comp_wall;
    h_out  = h_in + 2*vib_comp_wall;
    y0     = front_wall - 0.8;
    wall_h = vib_front_y + vib_pcb_t + 1.8 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([vib_cx, vib_cz])
                ring_rrect(w_out, h_out, 1.8, vib_comp_wall);
        // Bottom notch for 4-pin header (VCC/GND/DO/AO)
        translate([vib_cx, vib_front_y + vib_pcb_t + 0.8,
                   vib_cz - h_in/2 - vib_comp_wall/2])
            cube([13.0, 3.6, vib_comp_wall + 1.2], center = true);
    }
    // Full-width rigid shock-coupling rib across center + corner pads
    translate([vib_cx, (y0 + vib_front_y)/2, vib_cz + 4.0])
        cube([vib_pcb_w - 2.0, vib_front_y - y0, 12.0], center = true);
    for (sx = [-1, 1])
        translate([vib_cx + sx*(vib_pcb_w/2 - 2.2),
                   (y0 + vib_front_y)/2,
                   vib_cz - vib_pcb_h/2 + 2.4])
            cube([4.4, vib_front_y - y0, 4.8], center = true);
}

module power_vero_mount() {
    // Drop-in compartment for the 48 x 36 mm Power & Buzzer Driver Veroboard
    w_in   = pwr_w + 2*pwr_comp_gap;
    h_in   = pwr_h + 2*pwr_comp_gap;
    w_out  = w_in + 2*pwr_comp_wall;
    h_out  = h_in + 2*pwr_comp_wall;
    y0     = front_wall - 0.8;
    wall_h = pwr_front_y + pwr_t + 1.6 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([pwr_cx, pwr_cz])
                ring_rrect(w_out, h_out, 1.8, pwr_comp_wall);
        // Wire exit slots on top (+Z), right (+X), and bottom (-Z)
        translate([pwr_cx, pwr_front_y + pwr_t + 0.6, pwr_cz + h_in/2 + pwr_comp_wall/2])
            cube([36.0, 3.2, pwr_comp_wall + 1.2], center = true);
        translate([pwr_cx + w_in/2 + pwr_comp_wall/2, pwr_front_y + pwr_t + 0.6, pwr_cz])
            cube([pwr_comp_wall + 1.2, 3.2, 26.0], center = true);
        translate([pwr_cx + 12.0, pwr_front_y + pwr_t + 0.6, pwr_cz - h_in/2 - pwr_comp_wall/2])
            cube([14.0, 3.2, pwr_comp_wall + 1.2], center = true);
    }
    // 4 corner glue pedestals supporting Veroboard at Y = pwr_front_y (clears solder joints)
    for (sx = [-1, 1]) for (sz = [-1, 1])
        translate([pwr_cx + sx*(pwr_w/2 - 3.0),
                   (y0 + pwr_front_y)/2,
                   pwr_cz + sz*(pwr_h/2 - 3.0)])
            cube([6.0, pwr_front_y - y0, 6.0], center = true);
}

module nodemcu_mount() {
    // Drop-in glue compartment for LoLin NodeMCU V3 (58 x 31 mm) against +X wall.
    // Open on +X end so Micro-USB socket aligns cleanly with the stepped side port.
    w_in   = nodemcu_w + 2*nodemcu_comp_gap;
    h_in   = nodemcu_h + 2*nodemcu_comp_gap;
    w_out  = w_in + 2*nodemcu_comp_wall;
    h_out  = h_in + 2*nodemcu_comp_wall;
    y0     = front_wall - 0.8;
    y_top  = nodemcu_front_y + nodemcu_t + 1.4;
    wall_h = y_top - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([nodemcu_cx, nodemcu_cz])
                ring_rrect(w_out, h_out, 1.8, nodemcu_comp_wall);
        // Open +X end so Micro-USB receptacle slides straight to the side-wall port
        translate([nodemcu_cx + w_in/2 + nodemcu_comp_wall/2 + 0.2,
                   y0 + wall_h/2, nodemcu_cz])
            cube([nodemcu_comp_wall + 2.0, wall_h + 1.0, h_in + 0.6], center = true);
        // Step down top/bottom walls along 15-pin header span for Dupont access
        for (sz = [-1, 1])
            translate([nodemcu_cx - 0.5,
                       nodemcu_front_y + nodemcu_t + 1.2,
                       nodemcu_cz + sz*(h_in/2 + nodemcu_comp_wall/2)])
                cube([44.0, 3.2, nodemcu_comp_wall + 1.2], center = true);
    }
    // 4 corner pedestals under LoLin V3's 4 open mounting-hole corners — 100% clear
    // of the underside ESP-12E metal shield, PCB Wi-Fi antenna, CH340G, buttons & Micro-USB!
    for (sx = [-1, 1]) for (sz = [-1, 1])
        translate([nodemcu_cx + sx*(nodemcu_w/2 - 2.6),
                   (y0 + nodemcu_front_y)/2,
                   nodemcu_cz + sz*(nodemcu_h/2 - 2.8)])
            cube([5.2, nodemcu_front_y - y0, 5.6], center = true);
}

module usbc_breakout_mount() {
    // Drop-in compartment for 6-pin USB-C Female Breakout (21.6 x 12.8 mm) on -Z wall.
    // Open on -Z end so metallic USB-C socket seats into the bottom-wall cutout.
    w_in   = usbc_w + 2*usbc_comp_gap;
    h_in   = usbc_h + 2*usbc_comp_gap;
    w_out  = w_in + 2*usbc_comp_wall;
    h_out  = h_in + 2*usbc_comp_wall;
    y0     = front_wall - 0.8;
    wall_h = usbc_front_y + usbc_t + 1.5 - y0;

    difference() {
        prism_y(y0, wall_h)
            translate([usbc_cx, usbc_cz])
                ring_rrect(w_out, h_out, 1.6, usbc_comp_wall);
        // Open -Z end toward bottom wall port
        translate([usbc_cx, y0 + wall_h/2, usbc_cz - h_in/2 - usbc_comp_wall/2 - 0.2])
            cube([w_in + 0.6, wall_h + 1.0, usbc_comp_wall + 2.0], center = true);
        // Top wire exit notch for VBUS & GND 20 AWG leads
        translate([usbc_cx, usbc_front_y + usbc_t + 0.8, usbc_cz + h_in/2 + usbc_comp_wall/2])
            cube([16.0, 3.0, usbc_comp_wall + 1.2], center = true);
    }
    // Full center glue pedestal supporting USB-C breakout at Y = usbc_front_y
    translate([usbc_cx, (y0 + usbc_front_y)/2, usbc_cz])
        cube([16.0, usbc_front_y - y0, 8.5], center = true);
}

module body_internal_features() {
    body_screw_bosses();
    esp32cam_mount();
    cam_cap_cradle();
    oled_mount();
    radar_mount();
    buzzer_holder();
    rc522_mount();
    vib801s_mount();
    power_vero_mount();
    nodemcu_mount();
    usbc_breakout_mount();

    // Raised internal bay labels (mirrored in X so they read cleanly from open rear!)
    prism_y(front_wall - 0.1, 0.45)
        mirror([1, 0, 0]) {
            translate([41.5, 30.0])
                text("ESP32-CAM", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([0.0, 81.2])
                text("1.3\" OLED", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([-42.5, 81.2])
                text("LD2402 RADAR", size = 2.1, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([24.5, 86.5])
                text("1000uF+104", size = 1.65, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([46.0, -30.5])
                text("801S VIB", size = 2.2, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([36.5, -80.5])
                text("PWR/DRV BOARD", size = 2.2, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([-35.5, -80.5])
                text("<- NODEMCU V3", size = 2.3, font = "Arial:style=Bold", halign = "center", valign = "center");
        }
}

// ============================================================================
//  FRONT, SIDE & BOTTOM PANEL CUTOUTS + GRAPHICS ENGRAVINGS
// ============================================================================

module engrave_text(txt, x, z, size, base_y, depth) {
    prism_y(base_y, depth)
        translate([x, z])
            text(txt, size = size, font = "Arial:style=Bold",
                 halign = "center", valign = "center");
}

module scan_corner_ticks_2d() {
    for (sx = [-1, 1]) for (sz = [-1, 1]) {
        cx = scan_cx + sx*24.0;
        cz = scan_cz + sz*21.0;
        translate([cx - sx*2.0, cz]) square([4.4, 0.55], center = true);
        translate([cx, cz - sz*2.0]) square([0.55, 4.4], center = true);
    }
}

module body_front_cuts() {
    // 1. Engraved panel frame, module bezel rings & scan ticks
    prism_y(-0.05, engrave_d + 0.05) {
        ring_rrect(outer_w - 6.0, outer_h - 6.0, corner_r - 3.0, 0.7);
        translate([scan_cx, scan_cz])
            ring_rrect(scan_w, scan_h, scan_r, 0.8);
        scan_corner_ticks_2d();
        translate([oled_cx, oled_cz])
            ring_rrect(oled_win_w + 2*oled_win_bezel,
                       oled_win_h + 2*oled_win_bezel,
                       oled_win_r + 1.0, 0.8);
        // Camera lens accent ring
        translate([cam_lens_x, cam_lens_z]) difference() {
            circle(d = cam_lens_dia + 4.4);
            circle(d = cam_lens_dia + 3.0);
        }
        // Radar radome zone outline + 24GHz wave icon
        translate([radar_cx, radar_cz]) {
            ring_rrect(21.0, 21.0, 3.0, 0.65);
            radar_symbol_2d();
        }
        // Buzzer acoustic ring
        translate([buzzer_x, buzzer_z]) difference() {
            circle(d = buzzer_holder_od + 0.6);
            circle(d = buzzer_holder_od - 0.6);
        }
    }

    // 2. Through-hole: 1.3" OLED viewing window
    prism_y(-0.05, front_wall + 0.25)
        translate([oled_cx, oled_cz])
            rrect(oled_win_w, oled_win_h, oled_win_r);

    // 3. Through-hole: ESP32-CAM OV2640 lens aperture + outer chamfer
    cyl_y(cam_lens_x, cam_lens_z, cam_lens_dia/2, -0.05, front_wall + 0.25, 48);
    cone_y(cam_lens_x, cam_lens_z, -0.05, 1.05, cam_lens_dia/2, cam_lens_dia/2 + 1.0, 48);

    // 4. Through-hole: ESP32-CAM Flash LED pinhole + chamfer
    cyl_y(cam_flash_x, cam_flash_z, cam_flash_dia/2, -0.05, front_wall + 0.25, 36);
    cone_y(cam_flash_x, cam_flash_z, -0.05, 0.85, cam_flash_dia/2, cam_flash_dia/2 + 0.7, 36);

    // 5. Through-holes: 5V Active Buzzer acoustic sound grille
    cyl_y(buzzer_x, buzzer_z, buzzer_centre_hole_d/2, -0.05, front_wall + 0.25, 28);
    for (i = [0 : buzzer_holes - 1])
        translate([buzzer_x + (buzzer_hole_pcd/2)*cos(360*i/buzzer_holes),
                   0,
                   buzzer_z + (buzzer_hole_pcd/2)*sin(360*i/buzzer_holes)])
            cyl_y(0, 0, buzzer_hole_d/2, -0.05, front_wall + 0.25, 24);

    // 6. Thinned 1.6 mm RF membrane behind MF RC522 (from inside face only!)
    prism_y(rf_wall_target, rf_relief + 0.2)
        translate([rc_cx, rc_cz])
            rrect(rc_pcb_w + 0.8, rc_pcb_h + 0.8, 3.0);

    // 7. Thinned 1.6 mm radome behind HLK-LD2402 24GHz Radar (from inside face only!)
    prism_y(rf_wall_target, rf_relief + 0.2)
        translate([radar_cx, radar_cz])
            rrect(radar_pcb_w + 0.8, radar_pcb_h + 0.8, 2.0);

    // 8. Front panel header, labels, contactless symbol & HRMDC College Crest
    engrave_text("HRMDC", 0, 87.5, 6.0, -0.05, engrave_d + 0.05);
    translate([0, 0, 81.2])
        prism_y(-0.05, engrave_d + 0.05) rrect(108.0, 0.8, 0.4);

    engrave_text("CAM", cam_lens_x, cam_lens_z - 9.2, 2.1, -0.05, engrave_d + 0.05);
    engrave_text("24GHz", radar_cx, radar_cz - 13.0, 1.9, -0.05, engrave_d + 0.05);
    engrave_text("ALARM", buzzer_x, buzzer_z - 11.2, 2.0, -0.05, engrave_d + 0.05);

    prism_y(-0.05, engrave_d + 0.05)
        translate([scan_cx, scan_cz + 3.0]) rfid_symbol_2d();
    engrave_text("PLACE CARD", scan_cx, scan_cz - 25.5, 3.7, -0.05, engrave_d + 0.05);
    engrave_text("13.56 MHz", scan_cx, scan_cz - 31.5, 2.0, -0.05, engrave_d + 0.05);

    // Full HRMDC College Crest Logo at bottom front panel
    prism_y(-0.05, engrave_d + 0.05)
        translate([0, -61.5]) hrmdc_logo_2d(34.0);
    engrave_text("SMART ATTENDANCE & SECURITY GATE", 0, -86.5, 2.5, -0.05, engrave_d + 0.05);
}

module front_graphics_inlay() {
    if (show_graphics_inlay) {
        color(graphics_inlay_color) {
            prism_y(engrave_d - 0.10, 0.08) {
                ring_rrect(outer_w - 6.0, outer_h - 6.0, corner_r - 3.0, 0.7);
                translate([scan_cx, scan_cz])
                    ring_rrect(scan_w, scan_h, scan_r, 0.8);
                scan_corner_ticks_2d();
                translate([oled_cx, oled_cz])
                    ring_rrect(oled_win_w + 2*oled_win_bezel,
                               oled_win_h + 2*oled_win_bezel,
                               oled_win_r + 1.0, 0.8);
                translate([cam_lens_x, cam_lens_z]) difference() {
                    circle(d = cam_lens_dia + 4.4);
                    circle(d = cam_lens_dia + 3.0);
                }
                translate([radar_cx, radar_cz]) {
                    ring_rrect(21.0, 21.0, 3.0, 0.65);
                    radar_symbol_2d();
                }
                translate([buzzer_x, buzzer_z]) difference() {
                    circle(d = buzzer_holder_od + 0.6);
                    circle(d = buzzer_holder_od - 0.6);
                }
                translate([0, 87.5])
                    text("HRMDC", size = 6.0, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([0, 81.2]) rrect(108.0, 0.8, 0.4);
                translate([cam_lens_x, cam_lens_z - 9.2])
                    text("CAM", size = 2.1, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([radar_cx, radar_cz - 13.0])
                    text("24GHz", size = 1.9, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([buzzer_x, buzzer_z - 11.2])
                    text("ALARM", size = 2.0, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([scan_cx, scan_cz + 3.0]) rfid_symbol_2d();
                translate([scan_cx, scan_cz - 25.5])
                    text("PLACE CARD", size = 3.7, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([scan_cx, scan_cz - 31.5])
                    text("13.56 MHz", size = 2.0, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([0, -86.5])
                    text("SMART ATTENDANCE & SECURITY GATE", size = 2.5,
                         font = "Arial:style=Bold", halign = "center", valign = "center");
            }
            // Right side Micro-USB label inlay
            prism_x(outer_w/2 - engrave_d + 0.02, 0.08) {
                translate([usb_port_y, usb_port_z + 9.2])
                    text("FLASH", size = 2.1, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([usb_port_y, usb_port_z - 9.0])
                    usb_icon_2d(1.1);
            }
            // Bottom USB-C 5V 3A label inlay
            prism_z(-outer_h/2 + engrave_d - 0.10, 0.08)
                mirror([0, 1, 0]) {
                    translate([usbc_port_x + 15.0, -usbc_port_y])
                        text("5V 3A", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([usbc_port_x - 15.0, -usbc_port_y])
                        text("USB-C", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
                }
        }
        // Full-color HRMDC College Crest inlay at bottom front panel
        translate([0, 0, -61.5])
            hrmdc_logo_colored_inlay(34.0, engrave_d - 0.10, 0.08);
    }
}

module body_side_and_bottom_cuts() {
    // 1. Subtle side cooling louvers (left & right walls, clear of rear spigot)
    for (sx = [-1, 1]) {
        for (z = [50.0, 58.0, 66.0])
            translate([sx*(outer_w/2 - 1.5), 24.0, z])
                cube([4.0, 2.2, 5.5], center = true);
        for (z = [-46.0, -38.0])
            translate([sx*(outer_w/2 - 1.5), 28.0, z])
                cube([4.0, 2.2, 5.5], center = true);
        // Subtle grip ribs along mid-height side edges
        for (k = [-2 : 2])
            translate([sx*(outer_w/2 - 0.15), 18.0, 2.0 + k*4.5])
                cube([0.7, 13.0, 1.4], center = true);
    }

    // 2. Stepped NodeMCU Micro-USB flashing port through +X right side wall
    prism_x(inner_w/2 - 0.5, wall - usb_hood_depth + 0.8)
        translate([usb_port_y, usb_port_z])
            rrect(usb_inner_h_y, usb_inner_w_z, 1.1);
    prism_x(outer_w/2 - usb_hood_depth, usb_hood_depth + 0.05)
        translate([usb_port_y, usb_port_z])
            rrect(usb_hood_h_y, usb_hood_w_z, 1.8);
    hull() {
        prism_x(outer_w/2 - 0.45, 0.05)
            translate([usb_port_y, usb_port_z])
                rrect(usb_hood_h_y, usb_hood_w_z, 1.8);
        prism_x(outer_w/2 + 0.05, 0.05)
            translate([usb_port_y, usb_port_z])
                rrect(usb_hood_h_y + 0.8, usb_hood_w_z + 0.8, 2.1);
    }
    prism_x(outer_w/2 - engrave_d, engrave_d + 0.05) {
        translate([usb_port_y, usb_port_z + 9.2])
            text("FLASH", size = 2.1, font = "Arial:style=Bold", halign = "center", valign = "center");
        translate([usb_port_y, usb_port_z - 9.0])
            usb_icon_2d(1.1);
    }

    // 3. Stepped USB Type-C 5V 3A main power port through -Z bottom wall (NO toggle switch!)
    prism_z(-inner_h/2 - wall + usbc_hood_depth - 0.3, wall - usbc_hood_depth + 0.8)
        translate([usbc_port_x, usbc_port_y])
            rrect(usbc_inner_w_x, usbc_inner_h_y, 1.3);
    prism_z(-outer_h/2 - 0.05, usbc_hood_depth + 0.05)
        translate([usbc_port_x, usbc_port_y])
            rrect(usbc_hood_w_x, usbc_hood_h_y, 2.0);
    hull() {
        prism_z(-outer_h/2 + 0.40, 0.05)
            translate([usbc_port_x, usbc_port_y])
                rrect(usbc_hood_w_x, usbc_hood_h_y, 2.0);
        prism_z(-outer_h/2 - 0.05, 0.05)
            translate([usbc_port_x, usbc_port_y])
                rrect(usbc_hood_w_x + 0.8, usbc_hood_h_y + 0.8, 2.3);
    }
    prism_z(-outer_h/2 - 0.05, engrave_d + 0.05)
        mirror([0, 1, 0]) {
            translate([usbc_port_x + 15.0, -usbc_port_y])
                text("5V 3A", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
            translate([usbc_port_x - 15.0, -usbc_port_y])
                text("USB-C", size = 2.4, font = "Arial:style=Bold", halign = "center", valign = "center");
        }
}

module body_solid() {
    difference() {
        union() {
            body_shell();
            body_internal_features();
        }
        body_front_cuts();
        body_side_and_bottom_cuts();
    }
}

// ============================================================================
//  REAR COVER (Keyhole Wall Mounts + Gasket Groove + Mirrored HRMDC Crest)
// ============================================================================

module keyhole_slot_2d() {
    translate([0, -keyhole_slot_l/2]) circle(d = keyhole_entry_d);
    hull() {
        translate([0, -keyhole_slot_l/2]) circle(d = keyhole_slot_w);
        translate([0,  keyhole_slot_l/2]) circle(d = keyhole_slot_w);
    }
}

module keyhole_narrow_2d() {
    hull() {
        translate([0, -keyhole_slot_l/2]) circle(d = keyhole_slot_w);
        translate([0,  keyhole_slot_l/2]) circle(d = keyhole_slot_w);
    }
}

module keyhole_head_2d() {
    hull() {
        translate([0, -keyhole_slot_l/2]) circle(d = keyhole_head_d);
        translate([0,  keyhole_slot_l/2]) circle(d = keyhole_head_d);
    }
}

module cover_solid() {
    y_out = body_depth + cover_t;
    chamfer_h = (keyhole_head_d - keyhole_slot_w) / 2;

    difference() {
        union() {
            prism_y(body_depth, cover_t)
                rrect(outer_w, outer_h, corner_r);
            // Perimeter alignment tongue/spigot
            prism_y(body_depth - cover_tongue, cover_tongue + 0.2)
                ring_rrect(inner_w - 2*cover_clr, inner_h - 2*cover_clr,
                           inner_r - cover_clr, 3.0);
            // Internal horizontal stiffening ribs tied cleanly into the perimeter spigot (zero degenerate tris!)
            for (z = [36.0, -4.0, -36.0]) {
                translate([0, body_depth - 0.8, z])
                    cube([124.5, 2.0, 1.8], center = true);
            }
            // Reinforced blind pads for 3 wall-mount keyhole slots (Y = 36 .. 40)
            for (p = [[-wall_keyhole_x, wall_keyhole_z],
                      [ wall_keyhole_x, wall_keyhole_z],
                      [0, wall_keyhole_low_z]])
                translate([p[0], 0, p[1]])
                    prism_y(body_depth - 4.0, 4.2)
                        hull() {
                            translate([0, -keyhole_slot_l/2]) circle(r = 8.0);
                            translate([0,  keyhole_slot_l/2]) circle(r = 8.0);
                        }
        }

        // 4 corner M3 countersunk screw clearance holes
        for (sx = [-1, 1]) for (sz = [-1, 1]) {
            x = sx*cover_screw_x;
            z = sz*cover_screw_z;
            cyl_y(x, z, 1.7, body_depth - 0.1, cover_t + 0.2, 32);
            cone_y(x, z, y_out - 1.5, 1.55, cover_cs_d/2 + 0.05, 1.65, 32);
        }
        // Clear spigot around the 4 screw bosses
        for (sx = [-1, 1]) for (sz = [-1, 1])
            cyl_y(sx*cover_screw_x, sz*cover_screw_z,
                  4.9, body_depth - cover_tongue - 0.2,
                  cover_tongue + 0.25, 36);

        // 3 support-free chamfered blind keyhole slots
        for (p = [[-wall_keyhole_x, wall_keyhole_z],
                  [ wall_keyhole_x, wall_keyhole_z],
                  [0, wall_keyhole_low_z]]) {
            translate([p[0], 0, p[1]]) {
                prism_y(y_out - keyhole_lip_t - 0.05, keyhole_lip_t + 0.1)
                    keyhole_slot_2d();
                hull() {
                    prism_y(y_out - keyhole_lip_t - 0.05, 0.05)
                        keyhole_narrow_2d();
                    prism_y(y_out - keyhole_lip_t - chamfer_h - 0.05, 0.05)
                        keyhole_head_2d();
                }
                prism_y(y_out - keyhole_depth,
                        keyhole_depth - keyhole_lip_t - chamfer_h + 0.05)
                    keyhole_head_2d();
            }
            prism_y(y_out - 0.35, 0.40)
                translate([p[0], p[1] + keyhole_slot_l/2 + 4.5])
                    polygon([[0, 1.6], [-1.6, -0.6], [1.6, -0.6]]);
        }

        // Rear cover nameplate & HRMDC crest (mirrored in X to read cleanly from +Y)
        prism_y(y_out - 0.35, 0.40)
            mirror([1, 0, 0]) {
                translate([0, 22.0]) hrmdc_logo_2d(52.0);
                translate([0, -24.0])
                    ring_rrect(76.0, 24.0, 3.0, 0.55);
                translate([0, -17.0])
                    text("HRMDC-GATE-V2", size = 4.2, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
                translate([0, -24.0])
                    text("DUAL-BOARD RFID + CAM + 24GHz RADAR", size = 2.0,
                         font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([0, -30.5])
                    text("INPUT: 5V 3A USB-C (BOTTOM)  |  FLASH: MICRO-USB", size = 1.75,
                         font = "Arial:style=Bold", halign = "center", valign = "center");
            }

        // Perimeter TPU gasket groove
        prism_y(body_depth - 0.05, gasket_d + 0.05)
            ring_rrect(outer_w - 3.2, outer_h - 3.2, corner_r - 1.6, gasket_t);
    }
}

module cover_gasket() {
    color([0.035, 0.035, 0.04])
        prism_y(body_depth - 0.15, 0.9)
            ring_rrect(outer_w - 3.2 + 0.2, outer_h - 3.2 + 0.2,
                       corner_r - 1.6, 1.0);
}

// ============================================================================
//  DETAILED REALISTIC 3D COMPONENT MODELS (WITH EXACT PIN SILKSCREENS!)
// ============================================================================

module pcb_board(cx, cz, y_front, w, h, t, col, cr = 1.2) {
    color(col)
        prism_y(y_front, t) translate([cx, cz]) rrect(w, h, cr);
}

module gold_pin_y(x, z, y0, len, w = 0.64) {
    color(gold_color)
        translate([x, y0 + len/2, z])
            cube([w, len, w], center = true);
}

module smd_part(x, y, z, sx, sy, sz, body_col) {
    color(metal_color)
        for (s = [-1, 1])
            translate([x + s*sx*0.36, y + sy/2, z])
                cube([sx*0.28, sy, sz], center = true);
    color(body_col)
        translate([x, y + sy/2, z])
            cube([sx*0.56, sy*0.95, sz*0.95], center = true);
}

module dupont_housing(x, y0, z, len = 7.4) {
    color([0.07, 0.075, 0.085])
        difference() {
            translate([x, y0 + len/2, z])
                cube([2.44, len, 2.44], center = true);
            translate([x, y0 + len*0.42, z + 1.15])
                cube([1.1, 2.2, 0.4], center = true);
        }
    color(metal_color)
        translate([x, y0 + len*0.42, z + 1.05])
            cube([0.9, 1.8, 0.2], center = true);
}

module solder_bead(pos, r = 0.58) {
    color(metal_color)
        translate(pos) sphere(r = r, $fn = 14);
}

// Realistic 1/4W axial resistor mounted horizontally along X on Veroboard
module axial_resistor_x(cx, y_res, cz, bands, lbl = "") {
    color([0.84, 0.73, 0.55]) {
        translate([cx, y_res, cz])
            rotate([0, 90, 0])
                cylinder(h = resistor_body_l - 1.4, r = resistor_body_d/2, center = true, $fn = 24);
        for (sx = [-1, 1])
            translate([cx + sx*(resistor_body_l/2 - 0.9), y_res, cz])
                sphere(r = resistor_body_d/2 + 0.10, $fn = 18);
    }
    // Ordered +X -> -X so bands read left-to-right from the open rear (+Y) view!
    bpos = [1.6, 0.6, -0.4, -1.65];
    for (i = [0 : 3])
        color(bands[i])
            translate([cx + bpos[i], y_res, cz])
                rotate([0, 90, 0])
                    cylinder(h = 0.55, r = resistor_body_d/2 + 0.04, center = true, $fn = 20);
    for (sx = [-1, 1]) {
        color(metal_color)
            translate([cx + sx*(resistor_body_l/2 + 1.0), y_res, cz])
                rotate([0, 90, 0])
                    cylinder(h = 2.2, r = 0.24, center = true, $fn = 14);
        solder_bead([cx + sx*4.1, y_res, cz], 0.52);
    }
    if (show_silkscreen && lbl != "")
        color([0.98, 0.98, 0.98])
            prism_y(y_res - 1.42, 0.06)
                translate([cx, cz + 2.35])
                    mirror([1, 0, 0])
                        text(lbl, size = 1.35, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
}

// Realistic DO-41 axial diode (1N4007 / 1N5819) with cathode stripe at stripe_dir (+1 or -1 X)
module axial_diode_x(cx, y_d, cz, stripe_dir = 1, stripe_col = [0.85, 0.88, 0.92], lbl = "") {
    color([0.07, 0.07, 0.08])
        translate([cx, y_d, cz])
            rotate([0, 90, 0])
                cylinder(h = 5.0, r = 1.32, center = true, $fn = 24);
    color(stripe_col)
        translate([cx + stripe_dir*1.45, y_d, cz])
            rotate([0, 90, 0])
                cylinder(h = 0.95, r = 1.36, center = true, $fn = 24);
    for (sx = [-1, 1]) {
        color(metal_color)
            translate([cx + sx*3.3, y_d, cz])
                rotate([0, 90, 0])
                    cylinder(h = 2.0, r = 0.30, center = true, $fn = 14);
        solder_bead([cx + sx*4.2, y_d, cz], 0.55);
    }
    if (show_silkscreen && lbl != "")
        color([0.98, 0.92, 0.35])
            prism_y(y_d - 1.50, 0.06)
                translate([cx, cz + 2.45])
                    mirror([1, 0, 0])
                        text(lbl, size = 1.25, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
}

// Realistic orange 0.1uF (104) ceramic disc bypass capacitor (vertical stand-alone)
module ceramic_cap_104(cx, y_base, cz, lead_dx = 1.27) {
    color(ceramic_color)
        translate([cx, y_base + 3.2, cz])
            scale([1.0, 0.55, 1.0])
                sphere(r = 2.0, $fn = 20);
    for (sx = [-1, 1])
        color(metal_color)
            cyl_y(cx + sx*lead_dx, cz, 0.22, y_base, 2.5, 12);
    if (show_silkscreen)
        color(black_color)
            prism_y(y_base + 4.35, 0.04)
                translate([cx, cz])
                    mirror([1, 0, 0])
                        text("104", size = 1.15, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
}

// Bridged 0.1uF (104) ceramic bypass cap with metal leads terminating directly on p1 & p2!
module ceramic_cap_104_bridged(p1, p2, body_pos) {
    color(ceramic_color)
        translate(body_pos)
            scale([1.0, 0.55, 1.0])
                sphere(r = 1.85, $fn = 20);
    color(metal_color) {
        for (pair = [[p1, [body_pos[0] + (p1[0] >= body_pos[0] ? 0.9 : -0.9), body_pos[1] - 0.6, body_pos[2]]],
                     [p2, [body_pos[0] + (p2[0] >= body_pos[0] ? 0.9 : -0.9), body_pos[1] - 0.6, body_pos[2]]]]) {
            hull() {
                translate(pair[0]) sphere(r = 0.26, $fn = 10);
                translate(pair[1]) sphere(r = 0.26, $fn = 10);
            }
        }
    }
    if (show_silkscreen)
        color(black_color)
            prism_y(body_pos[1] + 1.04, 0.04)
                translate([body_pos[0], body_pos[2]])
                    mirror([1, 0, 0])
                        text("104", size = 1.05, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
}

// Realistic radial electrolytic capacitor (1000uF / 100uF) with white (-) stripe
module electrolytic_cap(cx, y_base, cz, dia, h, stripe_dir = 1, lbl = "", stripe_z = false) {
    color([0.07, 0.09, 0.13])
        cyl_y(cx, cz, dia/2, y_base, h, 32);
    // Silver top vent disc
    color(nickel_color)
        cyl_y(cx, cz, dia/2 - 0.5, y_base + h - 0.15, 0.22, 28);
    // White/silver negative (-) polarity stripe on side
    color([0.85, 0.88, 0.92])
        if (stripe_z)
            translate([cx, y_base + h/2, cz + stripe_dir*(dia/2 - 0.35)])
                cube([1.8, h - 0.8, 0.8], center = true);
        else
            translate([cx + stripe_dir*(dia/2 - 0.35), y_base + h/2, cz])
                cube([0.8, h - 0.8, 1.8], center = true);
    if (show_silkscreen && lbl != "")
        color([0.65, 0.85, 1.0])
            prism_y(y_base + h + 0.10, 0.04)
                translate([cx, cz])
                    mirror([1, 0, 0])
                        text(lbl, size = 1.3, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
}

// Exact Pin Coordinate Helper Functions (Shared by Components AND Wires!)
// Real AI-Thinker ESP32-CAM upright (MicroSD + OV2640 at TOP +Z, FPC + Flash + Wi-Fi ant at BOT -Z):
// Both 8-pin headers occupy the UPPER portion, running TOP (+Z, k=0) -> BOTTOM (-Z, k=7)!
function cam_pin_z(k)      = cam_cz + 15.4 - k * header_pitch; // k=0..7: +15.40 down to -2.38 rel to cam_cz
function cam_left_x()      = cam_cx - 11.43; // Front LEFT / Rear (+Y) screen RIGHT, TOP->BOT: 5V,GND,IO12,IO13,IO15,IO14,IO2,IO4
function cam_right_x()     = cam_cx + 11.43; // Front RIGHT / Rear (+Y) screen LEFT, TOP->BOT: 3V3,IO16,IO0,GND,VCC,U0R,U0T,GND
function cam_ty()          = cam_front_y + cam_pcb_t + 8.8; // 18.6

function oled_pin_x(i)     = oled_cx + (i - 1.5) * header_pitch; // 0:VCC 1:GND 2:SCL 3:SDA
function oled_ty()         = oled_front_y + oled_pcb_t + 8.8; // 16.6

function radar_pin_x(i)    = radar_cx + (i - 2) * header_pitch; // 0:3V3 1:IO 2:GND 3:TX 4:RX (from front antenna side)
function radar_ty()        = radar_front_y + radar_pcb_t + 8.8; // 12.6

// Real MF RC522 (looking at QFN IC + crystal side from +Y, pins at bottom):
// Left-to-Right (+X to -X): SDA(SS), SCK, MOSI, MISO, IRQ, GND, RST, 3.3V!
function rc_pin_x(k)       = rc_cx + (k - 3.5) * header_pitch; // 0:3.3V(-X) 1:RST 2:GND 3:IRQ 4:MISO 5:MOSI 6:SCK 7:SDA(+X)
function rc_ty()           = rc_front_y + rc_pcb_t + 8.8; // 13.0

function vib_pin_x(i)      = vib_cx + (i - 1.5) * header_pitch; // 0:VCC 1:GND 2:DO 3:AO
function vib_ty()          = vib_front_y + vib_pcb_t + 8.8; // 14.6

function nm_x(i)           = nodemcu_cx + (i - 7) * header_pitch; // i=0..14 (-X ant -> +X USB)
function nm_bot_z()        = nodemcu_cz - nodemcu_row_half; // -72.47 (A0..VU..GND..VIN row when pins-up!)
function nm_top_z()        = nodemcu_cz + nodemcu_row_half; // -44.53 (D0..D8..RX..TX row when pins-up!)
function nm_ty()           = nodemcu_front_y + nodemcu_t + 8.8; // 19.4

function usbc_pad_x(i)     = usbc_cx + (i - 2.5) * header_pitch; // 0:VBUS 1:GND 2:D+ 3:D- 4:CC1 5:CC2
function usbc_pad_z()      = usbc_cz + 4.8; // -83.3
function usbc_ty()         = usbc_front_y + usbc_t + 2.6; // 13.2

// --- 1. ESP32-CAM AI-THINKER (OV2640) ---
module esp32cam_component() {
    pcb_board(cam_cx, cam_cz, cam_front_y, cam_pcb_w, cam_pcb_h, cam_pcb_t, pcb_black, 1.2);
    yb = cam_front_y + cam_pcb_t; // 11.0

    // Front side (-Y): Metal MicroSD card cage (flush/slightly overhanging TOP +Z edge, behind OV2640)
    color(nickel_color)
        translate([cam_cx, cam_front_y - 0.95, cam_cz + 12.2])
            cube([14.5, 1.9, 16.5], center = true);
    // Front side (-Y): 24-pin FPC connector (below header span) + Kapton ribbon + OV2640 cube & lens
    color([0.92, 0.92, 0.90])
        translate([cam_cx, cam_front_y - 0.75, cam_cz - 7.5])
            cube([16.0, 1.5, 5.2], center = true);
    color(black_color)
        translate([cam_cx, cam_front_y - 1.55, cam_cz - 6.0])
            cube([14.6, 0.5, 2.0], center = true);
    color(kapton_color)
        translate([cam_cx, cam_front_y - 2.3, cam_cz + 0.0])
            cube([5.4, 0.35, 9.6], center = true);
    // OV2640 8x8x3.6 mm base cube sits cleanly BEHIND front_wall (Y=3.5..7.1) inside centering collar!
    color(ic_color)
        translate([cam_lens_x, cam_front_y - 4.1, cam_lens_z])
            cube([8.0, 3.6, 8.0], center = true);
    // Only the Ø 7.5 mm cylindrical lens barrel extends into the Ø 9.2 mm front aperture (recessed 1.4 mm)!
    color([0.06, 0.07, 0.09])
        cyl_y(cam_lens_x, cam_lens_z, 3.75, 1.4, cam_front_y - 6.9, 36);
    color([0.12, 0.42, 0.72])
        cyl_y(cam_lens_x, cam_lens_z, 2.0, 1.38, 0.3, 28);
    // Front side (-Y): Realistic 3535 High-Power White SMD Flash LED (GPIO4) at BOTTOM-RIGHT (+X, -Z)
    color([0.96, 0.96, 0.94])
        translate([cam_flash_x, cam_front_y - 0.6, cam_flash_z])
            cube([3.5, 1.2, 3.5], center = true);
    color([0.98, 0.86, 0.22])
        cyl_y(cam_flash_x, cam_flash_z, 1.35, cam_front_y - 1.65, 0.55, 20);

    // Rear side (+Y): ESP32-S metal RF shield (above -Z Wi-Fi antenna, clear of all 16 pin labels!)
    color(nickel_color)
        translate([cam_cx, yb + 1.6, cam_cz - 2.5])
            cube([11.8, 3.2, 15.5], center = true);
    if (show_silkscreen)
        color([0.28, 0.30, 0.34])
            prism_y(yb + 3.22, 0.04)
                mirror([1, 0, 0]) {
                    translate([-cam_cx, cam_cz - 0.5])
                        text("ESP32-S", size = 1.65, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-cam_cx, cam_cz - 4.2])
                        text("OV2640", size = 1.35, font = "Arial:style=Bold", halign = "center", valign = "center");
                }
    // Gold PCB antenna trace at bottom (-Z)
    color(gold_color) {
        for (i = [-2 : 2])
            translate([cam_cx + i*2.2, yb + 0.06, cam_cz - 16.5])
                cube([0.8, 0.10, 4.5], center = true);
        translate([cam_cx, yb + 0.06, cam_cz - 14.3])
            cube([9.8, 0.10, 0.8], center = true);
    }
    // Reset tactile button on rear at true AI-Thinker TOP-RIGHT (-X, +Z near 5V, clear of pin labels!)
    color(metal_color)
        translate([cam_cx - 4.6, yb + 0.7, cam_cz + 15.6])
            cube([3.2, 1.4, 2.6], center = true);
    color(black_color)
        cyl_y(cam_cx - 4.6, cam_cz + 15.6, 0.72, yb + 1.4, 0.6, 16);

    // Dual 8-pin headers running TOP (+Z, k=0) -> BOTTOM (-Z, k=7)
    // Front-left (-X / rear screen RIGHT): 5V, GND, IO12, IO13, IO15, IO14, IO2, IO4
    // Front-right (+X / rear screen LEFT): 3V3, IO16, IO0, GND, VCC, U0R, U0T, GND
    l_lbl  = ["5V","GND","IO12","IO13","IO15","IO14","IO2","IO4"];
    l_used = [true, true, false, true, false, true, false, false];
    r_lbl  = ["3V3","IO16","IO0","GND","VCC","U0R","U0T","GND"];
    r_used = [false, false, false, false, false, true, true, false];

    for (side = [-1, 1]) {
        px = (side < 0) ? cam_left_x() : cam_right_x();
        color(black_color)
            translate([px, yb + 1.25, (cam_pin_z(0) + cam_pin_z(7))/2])
                cube([2.54, 2.5, 8*header_pitch], center = true);
        for (k = [0 : 7]) {
            pz = cam_pin_z(k);
            gold_pin_y(px, pz, yb, 5.5);
            if ((side < 0 && l_used[k]) || (side > 0 && r_used[k]))
                dupont_housing(px, yb + 1.5, pz);
            if (show_silkscreen)
                color(silk_color)
                    prism_y(yb, 0.05)
                        translate([px - side*1.75, pz])
                            mirror([1, 0, 0])
                                text(side < 0 ? l_lbl[k] : r_lbl[k],
                                     size = 0.92, font = "Arial:style=Bold",
                                     halign = side < 0 ? "right" : "left",
                                     valign = "center");
        }
    }
}

// --- 1b. ESP32-CAM LOCAL ANTI-BROWNOUT CAPS (1000uF 16V + 0.1uF 104) ---
// Mounted RUBBER-BUNG UP (+Y rear) so leads emerge cleanly for soldering; (+) at TOP (+Z)
// and (-) at BOTTOM (-Z, matching white stripe) -> ZERO crossing between +5V & GND leads!
module cam_caps_component() {
    y_base = front_wall + 0.8;
    // Aluminum sleeve + white (-) polarity stripe along BOTTOM (-Z) edge
    color([0.07, 0.09, 0.13])
        cyl_y(cam_cap_x, cam_cap_z, cam_cap_d/2, y_base, cam_cap_h, 36);
    color([0.88, 0.90, 0.94])
        translate([cam_cap_x, y_base + cam_cap_h/2, cam_cap_z - cam_cap_d/2 + 0.35])
            cube([2.2, cam_cap_h - 0.8, 0.8], center = true);
    // Dark rubber bung at rear (+Y) where radial leads actually emerge!
    color([0.14, 0.14, 0.16])
        cyl_y(cam_cap_x, cam_cap_z, cam_cap_d/2 - 0.5, y_base + cam_cap_h - 0.15, 0.25, 32);
    // (+) TOP (+Z) and (-) BOTTOM (-Z) radial leads emerging cleanly from rubber bung
    color(metal_color) {
        cyl_y(cam_cap_x, cam_cap_z + 2.1, 0.32, y_base + cam_cap_h, 2.6, 12); // (+) TOP
        cyl_y(cam_cap_x, cam_cap_z - 2.1, 0.32, y_base + cam_cap_h, 2.6, 12); // (-) BOTTOM
    }
    if (show_silkscreen) {
        color(wire_red)
            prism_y(y_base + cam_cap_h + 0.14, 0.05)
                translate([cam_cap_x + 2.8, cam_cap_z + 2.2])
                    mirror([1, 0, 0])
                        text("+", size = 2.0, font = "Arial:style=Bold", halign = "center", valign = "center");
        color(silk_color)
            prism_y(y_base + cam_cap_h + 0.14, 0.05)
                translate([cam_cap_x + 2.8, cam_cap_z - 2.2])
                    mirror([1, 0, 0])
                        text("-", size = 2.2, font = "Arial:style=Bold", halign = "center", valign = "center");
        color([0.65, 0.85, 1.0])
            prism_y(y_base + cam_cap_h + 0.14, 0.05)
                translate([cam_cap_x + 1.6, cam_cap_z])
                    mirror([1, 0, 0])
                        text("1000uF", size = 1.15, font = "Arial:style=Bold", halign = "center", valign = "center");
    }
    // Adjacent 0.1uF (104) ceramic bypass cap with vertical leads aligned to (+) TOP & (-) BOTTOM!
    color(ceramic_color)
        translate([cam_cer_x, front_wall + 12.2, cam_cer_z])
            scale([0.60, 0.55, 1.0])
                sphere(r = 2.0, $fn = 20);
    for (sz = [-1, 1])
        color(metal_color)
            cyl_y(cam_cer_x, cam_cer_z + sz*2.1, 0.24, front_wall + 12.2, 3.0, 12);
    if (show_silkscreen)
        color(black_color)
            prism_y(front_wall + 13.34, 0.04)
                translate([cam_cer_x, cam_cer_z])
                    mirror([1, 0, 0])
                        text("104", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
}

// --- 2. 1.3" SH1106 I2C OLED DISPLAY ---
module oled_component() {
    pcb_board(oled_cx, oled_cz, oled_front_y,
              oled_pcb_w, oled_pcb_h, oled_pcb_t, pcb_blue, 1.2);
    yb = oled_front_y + oled_pcb_t;

    // Glass & active display showing smiling face (from HLK-LD2402 proximity!)
    color([0.08, 0.09, 0.12])
        translate([oled_cx, oled_front_y - 0.5, oled_cz + 1.2])
            cube([oled_pcb_w - 1.4, 1.0, 21.0], center = true);
    color(oled_glass_col)
        translate([oled_cx, oled_front_y - 1.2, oled_cz + 1.2])
            cube([oled_pcb_w - 2.2, 0.4, 20.2], center = true);
    color(oled_active_col)
        translate([oled_cx, oled_front_y - oled_glass_t - 0.05, oled_cz])
            cube([oled_active_w, 0.12, oled_active_h], center = true);
    if (show_silkscreen)
        color(oled_px_col)
            prism_y(oled_front_y - oled_glass_t - 0.12, 0.05) {
                translate([oled_cx - 3.2, oled_cz + 4.8])
                    text("HRMDC GATE", size = 1.65, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
                // Smiling face icon on left + TAP CARD on right
                translate([oled_cx - 8.5, oled_cz - 1.5]) {
                    difference() { circle(r = 4.2, $fn = 24); circle(r = 3.5, $fn = 24); }
                    translate([-1.5, 1.1]) circle(r = 0.65, $fn = 12);
                    translate([ 1.5, 1.1]) circle(r = 0.65, $fn = 12);
                    intersection() {
                        difference() {
                            translate([0, -0.2]) circle(r = 2.3, $fn = 20);
                            translate([0, -0.2]) circle(r = 1.7, $fn = 20);
                        }
                        translate([0, -2.5]) square([6, 4], center = true);
                    }
                }
                translate([oled_cx + 4.8, oled_cz - 0.3])
                    text("WELCOME!", size = 1.65, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
                translate([oled_cx + 4.8, oled_cz - 3.8])
                    text("TAP ID CARD", size = 1.35, font = "Arial:style=Bold",
                         halign = "center", valign = "center");
            }

    // Kapton FPC ribbon folding neatly at TOP (+Z), opposite the 4-pin bottom header (matches real SH1106!)
    color(kapton_color) {
        hull() {
            translate([oled_cx, oled_front_y - 0.8, oled_cz + 11.4])
                cube([13.0, 0.35, 1.4], center = true);
            translate([oled_cx, oled_front_y - 0.8, oled_cz + 12.6])
                cube([13.0, 0.35, 0.4], center = true);
            translate([oled_cx, yb + 0.15, oled_cz + 12.6])
                cube([13.0, 0.35, 0.4], center = true);
        }
        translate([oled_cx, yb + 0.15, oled_cz + 11.6])
            cube([13.0, 0.3, 2.4], center = true);
    }
    for (p = [[5.0, -2.2], [7.5, -2.2], [10.0, -2.2], [-3.0, -3.0], [0, -3.5]])
        smd_part(oled_cx + p[0], yb, oled_cz + p[1], 1.6, 0.7, 0.8, [0.55, 0.40, 0.20]);

    // 4-pin header along bottom: VCC, GND, SCL, SDA (verify order on physical PCB!)
    color(black_color)
        translate([oled_cx, yb + 1.25, oled_header_z])
            cube([10.4, 2.5, 2.54], center = true);
    oled_labels = ["VCC", "GND", "SCL", "SDA"];
    for (i = [0 : 3]) {
        px = oled_pin_x(i);
        gold_pin_y(px, oled_header_z, yb, 5.5);
        dupont_housing(px, yb + 1.5, oled_header_z);
        if (show_silkscreen)
            color(silk_color)
                prism_y(yb, 0.05)
                    translate([px, oled_header_z + 2.0])
                        mirror([1, 0, 0])
                            rotate([0, 0, 90])
                                text(oled_labels[i], size = 1.1, font = "Arial:style=Bold",
                                     halign = "left", valign = "center");
    }
}

// --- 3. HLK-LD2402 24GHz RADAR MODULE (HLK-LD2402-V1.0 Blue PCB) ---
// Verified against RoboticsBD #3792 photo: front (-Y) holds the 2 gold 24GHz patch antennas
// + central QFN radar SoC; with J2 along bottom (-Z), front left->right is V,IO,G,TX,RX,
// so rear (+Y) screen left->right is RX, TX, GND, IO, 3V3!
module radar_component() {
    pcb_board(radar_cx, radar_cz, radar_front_y,
              radar_pcb_w, radar_pcb_h, radar_pcb_t, pcb_blue, 0.8);
    yb = radar_front_y + radar_pcb_t; // 4.4

    // Front face (-Y): 2 diagonal gold 24GHz planar microstrip patch antennas + central QFN SoC
    color(gold_color) {
        translate([radar_cx - 4.8, radar_front_y - 0.08, radar_cz + 5.2])
            cube([6.4, 0.16, 2.6], center = true);
        translate([radar_cx + 4.8, radar_front_y - 0.08, radar_cz - 2.2])
            cube([6.4, 0.16, 2.6], center = true);
    }
    color(ic_color)
        translate([radar_cx, radar_front_y - 0.45, radar_cz + 1.2])
            cube([5.2, 0.9, 5.2], center = true);

    // Rear face (+Y): silkscreen + unpopulated SWD pads (DO NOT USE!)
    if (show_silkscreen)
        color(silk_color)
            prism_y(yb + 0.06, 0.04)
                mirror([1, 0, 0]) {
                    translate([-radar_cx, radar_cz + 6.0])
                        text("J1 SWD(NC)", size = 0.95, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-radar_cx, radar_cz + 1.8])
                        text("HLK-LD2402", size = 1.15, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-radar_cx, radar_cz - 1.2])
                        text("V1.0 24GHz", size = 0.95, font = "Arial:style=Bold", halign = "center", valign = "center");
                }

    // Top 4-pin unpopulated J1 SWD gold pads (DO NOT USE!)
    for (i = [0 : 3])
        color(gold_color)
            cyl_y(radar_cx + (i - 1.5)*2.0, radar_cz + 8.5, 0.55, yb, 0.10, 14);

    // Bottom 5-pin J2 header (2.54 mm): 1:3V3, 2:IO(nc), 3:GND, 4:TX, 5:RX
    color(black_color)
        translate([radar_cx, yb + 1.25, radar_j2_z])
            cube([5*header_pitch, 2.5, 2.54], center = true);
    j2_lbl  = ["3V3", "IO", "GND", "TX", "RX"];
    j2_used = [true, false, true, true, true];
    for (i = [0 : 4]) {
        px = radar_pin_x(i);
        gold_pin_y(px, radar_j2_z, yb, 5.5);
        if (j2_used[i])
            dupont_housing(px, yb + 1.5, radar_j2_z);
        if (show_silkscreen)
            color(silk_color)
                prism_y(yb, 0.05)
                    translate([px, radar_j2_z + 2.2])
                        mirror([1, 0, 0])
                            rotate([0, 0, 90])
                                text(j2_lbl[i], size = 1.0, font = "Arial:style=Bold",
                                     halign = "left", valign = "center");
    }

    // Local 0.1uF (104) ceramic bypass cap soldered directly across J2 3V3 (i=0) & GND (i=2)
    // Positioned cleanly above compartment wall & inside header notch — zero wall collision!
    ceramic_cap_104_bridged(
        [radar_pin_x(0), yb + 2.2, radar_j2_z],
        [radar_pin_x(2), yb + 2.2, radar_j2_z],
        [(radar_pin_x(0) + radar_pin_x(2))/2, yb + 5.6, radar_j2_z - 1.2]
    );
}

// --- 4. 5V ACTIVE BUZZER ---
module buzzer_component() {
    y0 = front_wall + 0.1;
    color(black_color) {
        cyl_y(buzzer_x, buzzer_z, buzzer_d/2, y0 + 0.6, buzzer_h - 0.6, 40);
        cone_y(buzzer_x, buzzer_z, y0, 0.6, buzzer_d/2, buzzer_d/2 - 0.6, 40);
    }
    color([0.75, 0.62, 0.22])
        cyl_y(buzzer_x, buzzer_z, 2.2, y0 - 0.02, 0.5, 24);
    color([0.14, 0.14, 0.16])
        cyl_y(buzzer_x, buzzer_z, buzzer_d/2 - 0.5, y0 + buzzer_h - 0.3, 0.35, 36);
    if (show_silkscreen)
        color(silk_color)
            prism_y(y0 + buzzer_h, 0.05) {
                translate([buzzer_x, buzzer_z + 3.25])
                    mirror([1, 0, 0])
                        text("+", size = 2.0, font = "Arial:style=Bold", halign = "center", valign = "center");
                translate([buzzer_x, buzzer_z - 3.25])
                    mirror([1, 0, 0])
                        text("-", size = 2.2, font = "Arial:style=Bold", halign = "center", valign = "center");
            }
    for (sz = [-1, 1])
        color(metal_color)
            cyl_y(buzzer_x, buzzer_z + sz*3.25, 0.35, y0 + buzzer_h, 3.6, 16);
    color(wire_red)
        cyl_y(buzzer_x, buzzer_z + 3.25, 0.75, y0 + buzzer_h + 1.4, 2.4, 16);
    color(wire_teal)
        cyl_y(buzzer_x, buzzer_z - 3.25, 0.75, y0 + buzzer_h + 1.4, 2.4, 16);
}

// --- 5. MF RC522 13.56MHz RFID READER ---
module rc522_component() {
    pcb_board(rc_cx, rc_cz, rc_front_y, rc_pcb_w, rc_pcb_h, rc_pcb_t, pcb_blue, 1.5);
    yb = rc_front_y + rc_pcb_t; // 4.2

    // Copper 13.56MHz 5-turn spiral coil (on BOTH faces of real RC522, visible on chip side!)
    color(copper_color) {
        for (i = [0 : 4]) {
            w = 36.4 - i*3.2;
            h = 37.0 - i*3.2;
            prism_y(rc_front_y - 0.05, 0.05)
                translate([rc_cx, rc_cz + 9.0])
                    ring_rrect(w, h, 2.5, 0.55);
            prism_y(yb, 0.04)
                translate([rc_cx, rc_cz + 9.0])
                    ring_rrect(w, h, 2.5, 0.45);
        }
        for (sx = [-1, 1])
            translate([rc_cx + sx*1.4, rc_front_y - 0.025, rc_cz - 12.0])
                cube([0.6, 0.05, 6.0], center = true);
    }
    if (show_silkscreen)
        color(silk_color)
            prism_y(yb + 0.04, 0.04)
                mirror([1, 0, 0]) {
                    translate([-rc_cx, rc_cz + 11.0])
                        text("RFID-RC522", size = 2.3, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-rc_cx, rc_cz + 6.8])
                        text("13.56 MHz", size = 1.5, font = "Arial:style=Bold", halign = "center", valign = "center");
                }

    // Rear face (+Y): 45°-rotated MFRC522 QFN IC + 27.12MHz crystal + SMDs (clear of pin labels!)
    translate([rc_cx, yb, rc_cz - 12.2])
        rotate([0, 45, 0]) {
            color(ic_color)
                translate([0, 0.5, 0])
                    cube([rc_chip_w, 1.0, rc_chip_w], center = true);
            color(gold_color)
                for (i = [-3.5 : 1 : 3.5]) {
                    translate([i*0.55, 0.12,  2.75]) cube([0.3, 0.24, 0.6], center = true);
                    translate([i*0.55, 0.12, -2.75]) cube([0.3, 0.24, 0.6], center = true);
                    translate([ 2.75, 0.12, i*0.55]) cube([0.6, 0.24, 0.3], center = true);
                    translate([-2.75, 0.12, i*0.55]) cube([0.6, 0.24, 0.3], center = true);
                }
        }
    color(nickel_color)
        translate([rc_cx, yb + 1.5, rc_cz - 18.8])
            hull() {
                for (sx = [-1, 1])
                    translate([sx*3.2, 0, 0])
                        rotate([90, 0, 0])
                            cylinder(h = 2.6, r = 1.8, center = true, $fn = 20);
            }
    for (p = [[-11, -18], [11, -18], [-11, -14], [11, -14], [-8, -21], [8, -21]])
        smd_part(rc_cx + p[0], yb, rc_cz + p[1], 1.8, 0.7, 0.9, [0.68, 0.50, 0.28]);
    smd_part(rc_cx + 12.0, yb, rc_cz + 22.0, 1.6, 0.65, 0.8, red_color);

    // 8-pin SPI header along bottom (IRQ k=3 left open!)
    color(black_color)
        translate([rc_cx, yb + 1.25, rc_hz])
            cube([20.6, 2.5, 2.54], center = true);
    rc_labels = ["3.3V", "RST", "GND", "IRQ", "MISO", "MOSI", "SCK", "SDA"];
    for (k = [0 : 7]) {
        px = rc_pin_x(k);
        gold_pin_y(px, rc_hz, yb, 5.5);
        if (k != 3)
            dupont_housing(px, yb + 1.5, rc_hz);
        if (show_silkscreen)
            color(silk_color)
                prism_y(yb, 0.05)
                    translate([px, rc_hz + 2.2])
                        mirror([1, 0, 0])
                            rotate([0, 0, 90])
                                text(rc_labels[k], size = 1.1, font = "Arial:style=Bold",
                                     halign = "left", valign = "center");
    }

    // Local 0.1uF (104) ceramic bypass cap bridged directly across RC522 3.3V (k=0) & GND (k=2)
    // Positioned cleanly above compartment wall notch — zero wall collision & 100% wired!
    ceramic_cap_104_bridged(
        [rc_pin_x(0), yb + 2.2, rc_hz],
        [rc_pin_x(2), yb + 2.2, rc_hz],
        [(rc_pin_x(0) + rc_pin_x(2))/2, yb + 5.6, rc_hz - 1.2]
    );
}

// --- 6. 801S VIBRATION TAMPER SENSOR (4-PIN VCC/GND/DO/AO) ---
module vib801s_component() {
    pcb_board(vib_cx, vib_cz, vib_front_y, vib_pcb_w, vib_pcb_h, vib_pcb_t, pcb_blue, 1.2);
    yb = vib_front_y + vib_pcb_t; // 5.8

    // Gold 801S shock sensor probe (upper half)
    color([0.92, 0.72, 0.16])
        translate([vib_cx, yb + 4.4, vib_cz + 8.5])
            cube([11.0, 8.8, 9.0], center = true);
    color([0.78, 0.56, 0.10])
        cyl_y(vib_cx, vib_cz + 8.5, 3.6, yb + 8.6, 0.4, 24);

    // Blue 10k sensitivity trimpot with Phillips cross screw (rear-accessible!)
    color([0.04, 0.44, 0.80])
        translate([vib_cx - 3.5, yb + 3.2, vib_cz - 2.5])
            cube([7.5, 6.4, 7.5], center = true);
    color(metal_color)
        cyl_y(vib_cx - 3.5, vib_cz - 2.5, 2.2, yb + 6.3, 0.4, 20);
    color([0.25, 0.25, 0.28]) {
        translate([vib_cx - 3.5, yb + 6.72, vib_cz - 2.5]) cube([2.8, 0.15, 0.55], center = true);
        translate([vib_cx - 3.5, yb + 6.72, vib_cz - 2.5]) cube([0.55, 0.15, 2.8], center = true);
    }

    // LM393 SOIC-8 comparator IC + PWR & DO LEDs
    color(ic_color)
        translate([vib_cx + 4.8, yb + 0.7, vib_cz - 2.5])
            cube([4.0, 1.4, 5.0], center = true);
    smd_part(vib_cx + 5.2, yb, vib_cz - 8.5, 1.6, 0.7, 0.9, red_color);
    smd_part(vib_cx + 1.5, yb, vib_cz - 8.5, 1.6, 0.7, 0.9, wire_green);

    if (show_silkscreen)
        color(silk_color)
            prism_y(yb + 9.02, 0.04)
                translate([vib_cx, vib_cz + 8.5])
                    mirror([1, 0, 0])
                        text("801S", size = 1.9, font = "Arial:style=Bold",
                             halign = "center", valign = "center");

    // 4-pin header along bottom: VCC, GND, DO, AO
    color(black_color)
        translate([vib_cx, yb + 1.25, vib_hz])
            cube([4*header_pitch, 2.5, 2.54], center = true);
    vib_lbl = ["VCC", "GND", "DO", "AO"];
    for (i = [0 : 3]) {
        px = vib_pin_x(i);
        gold_pin_y(px, vib_hz, yb, 5.5);
        dupont_housing(px, yb + 1.5, vib_hz);
        if (show_silkscreen)
            color(silk_color)
                prism_y(yb, 0.05)
                    translate([px, vib_hz + 2.3])
                        mirror([1, 0, 0])
                            rotate([0, 0, 90])
                                text(vib_lbl[i], size = 1.05, font = "Arial:style=Bold",
                                     halign = "left", valign = "center");
    }
}

// --- 7. POWER, PROTECTION & BUZZER DRIVER VEROBOARD (ALL DISCRETE PARTS!) ---
// Cleanly zoned 48 x 36 mm Dot Veroboard (X: -60.5 .. -12.5, Z: -74.5 .. -38.5)
// Every component has >= 3.3 mm clearance, >= 2.3 mm board margin, and ZERO crossed bodies!
vb_yb      = pwr_front_y + pwr_t; // 7.6
vb_5v_z    = pwr_cz - 15.8;       // -72.3 (MAIN +5V bus bar)
vb_gnd_z   = pwr_cz - 11.5;       // -68.0 (COMMON GND bus bar)
vb_3v3_z   = pwr_cz + 16.0;       // -40.5 (CLEAN +3.3V bus bar)

// AMS1117-3.3V module (23.0 x 11.5 mm) at top-right (-X, +Z) of Veroboard
ams_cx     = pwr_cx - 9.5;        // -46.0 (X: -57.5 .. -34.5)
ams_cz     = pwr_cz + 8.5;        // -48.0 (Z: -53.75 .. -42.25)

// 100uF 16V clean 3.3V filter cap beside AMS1117 OUT (2.25 mm clear gap!)
cap100_x   = pwr_cx + 7.0;        // -29.5 (X: -32.25 .. -26.75)
cap100_z   = pwr_cz + 8.5;        // -48.0

// BC547 NPN Transistor (TO-92 upright, legs going into Veroboard -Y, top facing +Y rear):
// Holding BC547 with FLAT FACE toward you & legs DOWN -> Left=C, Mid=B, Right=E.
// Rotating +90° so legs enter board (-Y) & top faces +Y puts FLAT FACE on -Z (BOTTOM)!
// Looking from open rear (+Y): screen LEFT (+X) = C, middle = B, screen RIGHT (-X) = E!
bc_cx      = pwr_cx - 17.0;       // -53.5 (X: -55.8 .. -51.2)
bc_cz      = pwr_cz - 5.0;        // -61.5
bc_c_pos   = [bc_cx + 1.35, vb_yb + 1.2, bc_cz - 0.5]; // Collector (C) -> 1N4007 Anode + Buzzer (-)
bc_b_pos   = [bc_cx,        vb_yb + 1.2, bc_cz - 0.5]; // Base (B)      <- R1 (1k) <- GPIO14
bc_e_pos   = [bc_cx - 1.35, vb_yb + 1.2, bc_cz - 0.5]; // Emitter (E)   -> GND Bus

// 1N4007 flyback diode right above R1: Anode (-X = -47.7) faces BC547 C; Cathode stripe (+X = -39.3) -> +5V!
d4007_cx   = pwr_cx - 7.0;        // -43.5 (leads at -47.7 and -39.3)
d4007_cz   = pwr_cz + 0.0;        // -56.5

// Left Signal & Power Column (X = -19.0, leads at -23.1 and -14.9, 2.4 mm inside +X edge -12.5!)
r3_1k_cx   = pwr_cx + 17.5; r3_1k_cz  = pwr_cz + 14.0; // -19.0, -42.5 (801S DO -> MCU D4)
r2_1k_cx   = pwr_cx + 17.5; r2_1k_cz  = pwr_cz + 7.0;  // -19.0, -49.5 (MCU D8 -> CAM IO13)
r4_10k_cx  = pwr_cx + 17.5; r4_10k_cz = pwr_cz + 0.0;  // -19.0, -56.5 (CAM IO13 -> GND PD)
d5819_cx   = pwr_cx + 17.5; d5819_cz  = pwr_cz - 6.5;  // -19.0, -63.0 (Anode -X <- +5V; Stripe +X -> MCU VIN)

// Bottom Buzzer Resistors cleanly spaced between BC547 (-51.2) and 1N5819 (-23.2)!
r1_1k_cx   = pwr_cx - 7.0;  r1_1k_cz  = pwr_cz - 6.0;  // -43.5, -62.5 (IO14 -> BC547 B; leads -47.6..-39.4)
r5_10k_cx  = pwr_cx + 4.5;  r5_10k_cz = pwr_cz - 6.0;  // -32.0, -62.5 (IO14 -> GND PD;  leads -36.1..-27.9)

bands_1k   = [[0.42,0.20,0.06], [0.06,0.06,0.07], [0.85,0.06,0.05], gold_color]; // Brn-Blk-Red-Gld
bands_10k  = [[0.42,0.20,0.06], [0.06,0.06,0.07], [0.95,0.42,0.04], gold_color]; // Brn-Blk-Org-Gld

module power_veroboard_component() {
    pcb_board(pwr_cx, pwr_cz, pwr_front_y, pwr_w, pwr_h, pwr_t, pcb_vero, 1.0);
    yb = vb_yb;

    // Subtle Veroboard copper pad grid (2.54 mm visual reference)
    color(copper_color)
        for (ix = [-8 : 8])
            for (iz = [-5 : 5])
                cyl_y(pwr_cx + ix*2.54, pwr_cz + iz*2.54, 0.42, yb, 0.05, 10);

    // 3 Color-Coded Solder Bus Bars (+5V Red, GND Black, +3.3V Orange)
    color(wire_red)
        translate([pwr_cx, yb + 0.45, vb_5v_z])
            cube([44.0, 0.9, 1.8], center = true);
    color(wire_black)
        translate([pwr_cx, yb + 0.45, vb_gnd_z])
            cube([44.0, 0.9, 1.8], center = true);
    color(wire_amber)
        translate([pwr_cx - 5.5, yb + 0.45, vb_3v3_z])
            cube([33.0, 0.9, 1.8], center = true);

    if (show_silkscreen)
        color(silk_color)
            prism_y(yb + 0.92, 0.04)
                mirror([1, 0, 0]) {
                    translate([-(pwr_cx - 4.0), vb_5v_z])
                        text("+5V BUS", size = 1.25, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(pwr_cx - 4.0), vb_gnd_z])
                        text("GND BUS", size = 1.25, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(pwr_cx - 6.0), vb_3v3_z])
                        text("+3.3V BUS", size = 1.25, font = "Arial:style=Bold", halign = "center", valign = "center");
                }

    // AMS1117-3.3V Step-Down Regulator Module (Red PCB 23.0 x 11.5 mm)
    pcb_board(ams_cx, ams_cz, yb + 1.2, 23.0, 11.5, 1.4, pcb_red, 0.8);
    // AMS1117 SOT-223 chip + tab + red LED
    color(ic_color)
        translate([ams_cx, yb + 3.5, ams_cz])
            cube([6.5, 1.8, 3.6], center = true);
    color(metal_color)
        translate([ams_cx, yb + 3.1, ams_cz + 2.3])
            cube([3.0, 1.0, 1.2], center = true);
    smd_part(ams_cx - 6.5, yb + 2.6, ams_cz + 2.5, 1.6, 0.6, 0.9, red_color);
    // Input (-X: IN & GND) and Output (+X: 3V3 & GND) 2-pin headers on AMS1117
    for (sx = [-1, 1]) for (sz = [-1, 1])
        gold_pin_y(ams_cx + sx*10.0, ams_cz + sz*2.54, yb, 3.8);
    if (show_silkscreen)
        color(silk_color)
            prism_y(yb + 4.45, 0.04)
                mirror([1, 0, 0]) {
                    translate([-ams_cx, ams_cz - 3.6])
                        text("AMS1117-3.3V", size = 1.35, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
                    translate([-(ams_cx - 7.0), ams_cz - 2.5])
                        text("IN", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(ams_cx - 6.8), ams_cz + 2.5])
                        text("G", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(ams_cx + 6.8), ams_cz + 2.5])
                        text("3V3", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(ams_cx + 6.8), ams_cz - 2.5])
                        text("G", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                }

    // 100uF 16V Electrolytic Filter Cap right at AMS1117 3.3V OUT (white - stripe at -Z bottom!)
    electrolytic_cap(cap100_x, yb + 0.4, cap100_z, 5.5, 9.2, -1, "100uF", true);

    // BC547 NPN Transistor (TO-92 upright: FLAT FACE on -Z bottom, rounded dome +Z top!
    // Viewing flat face with legs down -> Left (+X) = C, Mid = B, Right (-X) = E!)
    color(ic_color)
        difference() {
            cyl_y(bc_cx, bc_cz, 2.3, yb + 1.6, 4.8, 24);
            // Flat face cleanly cut along -Z (bottom chord at bc_cz - 1.3 mm)
            translate([bc_cx, yb + 4.0, bc_cz - 2.4])
                cube([5.2, 6.0, 2.2], center = true);
        }
    for (dx = [-1.35, 0, 1.35]) {
        color(metal_color)
            cyl_y(bc_cx + dx, bc_cz - 0.5, 0.25, yb, 2.0, 12);
        solder_bead([bc_cx + dx, yb + 0.4, bc_cz - 0.5], 0.42);
    }
    if (show_silkscreen)
        color([0.38, 0.96, 0.88])
            prism_y(yb + 6.45, 0.04)
                mirror([1, 0, 0]) {
                    translate([-bc_cx, bc_cz + 0.5])
                        text("BC547", size = 1.1, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(bc_cx + 1.5), bc_cz - 2.6])
                        text("C", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-bc_cx, bc_cz - 2.6])
                        text("B", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([-(bc_cx - 1.5), bc_cz - 2.6])
                        text("E", size = 1.05, font = "Arial:style=Bold", halign = "center", valign = "center");
                }

    // 1N4007 Flyback Diode (Anode at -X -> BC547 C / Buzzer -; Silver Cathode stripe at +X -> +5V!)
    axial_diode_x(d4007_cx, yb + 1.6, d4007_cz, +1, [0.88, 0.90, 0.94], "1N4007");

    // 1N5819 Schottky Diode (Anode at -X <- +5V BUS; Sky-silver Cathode stripe at +X -> NodeMCU VIN!)
    axial_diode_x(d5819_cx, yb + 1.6, d5819_cz, +1, [0.65, 0.88, 1.00], "1N5819");

    // 5 Precision 1/4W Resistors with Exact EIA Color Bands (Left->Right readable from open rear!)
    axial_resistor_x(r1_1k_cx,  yb + 1.5, r1_1k_cz,  bands_1k,  "R1 1k");
    axial_resistor_x(r5_10k_cx, yb + 1.5, r5_10k_cz, bands_10k, "R5 10k");
    axial_resistor_x(r2_1k_cx,  yb + 1.5, r2_1k_cz,  bands_1k,  "R2 1k");
    axial_resistor_x(r4_10k_cx, yb + 1.5, r4_10k_cz, bands_10k, "R4 10k");
    axial_resistor_x(r3_1k_cx,  yb + 1.5, r3_1k_cz,  bands_1k,  "R3 1k");
}

// --- 8. ESP8266 NODEMCU V3 (LOLIN CH340G — 58.0 x 31.0 mm, REAL-LIFE PINS-UP!) ---
// Mounted identically to a stock RoboticsBD LoLin NodeMCU V3: 30 pre-soldered pins
// point +Y (rear) for easy Dupont wiring; ESP-12E shield, CH340G & Micro-USB sit on
// the -Y underside aligned dead-center with the stepped +X side-wall FLASH port!
module nodemcu_component() {
    pcb_board(nodemcu_cx, nodemcu_cz, nodemcu_front_y,
              nodemcu_w, nodemcu_h, nodemcu_t, pcb_dark_blue, 1.5);
    yf = nodemcu_front_y;              // 9.0 (component underside facing front wall -Y)
    yb = nodemcu_front_y + nodemcu_t;  // 10.6 (pin/solder side facing open rear +Y)

    // Underside (-Y): ESP-12E module + gold PCB Wi-Fi meander antenna on -X end
    color([0.11, 0.12, 0.14])
        translate([nodemcu_cx - 16.0, yf - 0.4, nodemcu_cz])
            cube([24.0, 0.8, 16.0], center = true);
    color(gold_color) {
        for (i = [0 : 7])
            for (sz = [-1, 1])
                translate([nodemcu_cx - 22.8 + i*2.0, yf - 0.4, nodemcu_cz + sz*7.8])
                    cube([0.9, 0.85, 0.8], center = true);
        translate([nodemcu_cx - 25.0, yf - 0.82, nodemcu_cz + 5.2])
            cube([5.2, 0.08, 0.7], center = true);
        for (k = [0 : 2]) {
            translate([nodemcu_cx - 26.6 + k*1.8, yf - 0.82, nodemcu_cz - 0.6])
                cube([0.65, 0.08, 11.2], center = true);
            translate([nodemcu_cx - 25.7 + k*1.8, yf - 0.82, nodemcu_cz + (k%2 == 0 ? -5.9 : 4.7)])
                cube([1.8, 0.08, 0.65], center = true);
        }
    }
    color(nickel_color)
        translate([nodemcu_cx - 13.5, yf - 0.8 - esp_shield_t/2, nodemcu_cz])
            cube([esp_shield_w, esp_shield_t, esp_shield_h], center = true);

    // Underside (-Y): Onboard AMS1117 + CH340G SOIC-16 + RST/FLASH buttons
    color(ic_color)
        translate([nodemcu_cx + 3.5, yf - 0.9, nodemcu_cz - 4.0])
            cube([6.4, 1.8, 3.6], center = true);
    color(ic_color)
        translate([nodemcu_cx + 12.0, yf - 0.7, nodemcu_cz + 1.5])
            cube([10.0, 1.4, 4.2], center = true);
    for (sz = [-1, 1]) {
        bx = nodemcu_cx + 21.5;
        bz = nodemcu_cz + sz*7.2;
        color(metal_color)
            translate([bx, yf - 0.7, bz]) cube([3.8, 1.4, 3.0], center = true);
        color([0.15, 0.15, 0.17])
            cyl_y(bx, bz, 0.95, yf - 2.2, 0.8, 20);
    }

    // Underside (-Y): Micro-USB receptacle on +X edge — aligned DEAD-CENTER with usb_port_y = 7.5!
    ux = nodemcu_cx + nodemcu_w/2 + usb_overhang - usb_len/2;
    color(nickel_color) {
        difference() {
            translate([ux, yf - usb_t/2, nodemcu_cz])
                cube([usb_len, usb_t, usb_w], center = true);
            translate([ux + 0.8, yf - usb_t/2, nodemcu_cz])
                cube([usb_len, usb_t - 0.7, usb_w - 0.8], center = true);
        }
    }
    color(black_color)
        translate([ux + 0.6, yf - usb_t/2, nodemcu_cz])
            cube([usb_len - 1.5, 0.7, 5.2], center = true);

    // Pin-side (+Y) back silkscreen (just like real LoLin NodeMCU V3 underside markings!)
    if (show_silkscreen)
        color(silk_color)
            prism_y(yb, 0.05)
                mirror([1, 0, 0]) {
                    translate([-nodemcu_cx, nodemcu_cz + 3.2])
                        text("LoLin NodeMCU V3 (PINS-UP)", size = 1.95, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
                    translate([-nodemcu_cx, nodemcu_cz - 0.5])
                        text("ESP-12E & Micro-USB on underside", size = 1.25, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
                    translate([-nodemcu_cx, nodemcu_cz - 3.8])
                        text("<- USB FLASH PORT   |   RX/TX FREE", size = 1.15, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
                }
    // Subtle gold keep-out outline on rear showing where underside Wi-Fi antenna sits
    color(gold_color)
        prism_y(yb, 0.04)
            translate([nodemcu_cx - 24.5, nodemcu_cz])
                ring_rrect(7.5, 14.0, 0.8, 0.35);

    // Exact Flipped Pins-Up LoLin NodeMCU V3 Dual 15-Pin Headers (RX/TX stay 100% FREE!)
    // Top row    (+Z): D0,D1,D2,D3,D4,3V,G,D5,D6,D7,D8,RX,TX,G,3V
    // Bottom row (-Z): A0,G,VU,S3,S2,S1,SC,S0,SK,G,3V,EN,RT,G,VN
    top_used = [true, true, true, true, true, false, false, true, true, true, true, false, false, false, false];
    bot_used = [true, false, false, false, false, false, false, false, false, false, false, false, false, true, true];
    top_lbl  = ["D0","D1","D2","D3","D4","3V","G","D5","D6","D7","D8","RX","TX","G","3V"];
    bot_lbl  = ["A0","G","VU","S3","S2","S1","SC","S0","SK","G","3V","EN","RT","G","VN"];

    for (sz = [-1, 1]) {
        z = (sz < 0) ? nm_bot_z() : nm_top_z();
        color(black_color)
            translate([nodemcu_cx, yb + 1.25, z])
                cube([15*header_pitch, 2.5, 2.54], center = true);
        for (i = [0 : 14]) {
            px = nm_x(i);
            gold_pin_y(px, z, yb, 5.5);
            if ((sz < 0 && bot_used[i]) || (sz > 0 && top_used[i]))
                dupont_housing(px, yb + 1.5, z);
            if (show_silkscreen)
                color(silk_color)
                    prism_y(yb, 0.05)
                        translate([px, z - sz*2.3])
                            mirror([1, 0, 0])
                                rotate([0, 0, 90])
                                    text(sz < 0 ? bot_lbl[i] : top_lbl[i],
                                         size = 1.05, font = "Arial:style=Bold",
                                         halign = sz < 0 ? "left" : "right",
                                         valign = "center");
        }
    }

    // Local 0.1uF (104) ceramic bypass cap bridged INSIDE PCB directly across VIN (i=14) & GND (i=13)!
    ceramic_cap_104_bridged(
        [nm_x(13), yb + 2.2, nm_bot_z()],
        [nm_x(14), yb + 2.2, nm_bot_z()],
        [(nm_x(13) + nm_x(14))/2, yb + 5.6, nm_bot_z() + 2.4]
    );
}

// --- 9. USB TYPE-C FEMALE BREAKOUT (6-PIN ROBOTICSBD 21.6 x 12.8 mm) ---
module usbc_breakout_component() {
    pcb_board(usbc_cx, usbc_cz, usbc_front_y, usbc_w, usbc_h, usbc_t, pcb_teal, 1.0);
    yb = usbc_front_y + usbc_t; // 10.6

    // Metallic oval USB Type-C female shell facing -Z bottom wall
    color(nickel_color)
        difference() {
            translate([usbc_cx, yb + usbc_shell_h/2, usbc_cz - usbc_h/2 + usbc_shell_l/2 - 1.2])
                cube([usbc_shell_w, usbc_shell_h, usbc_shell_l], center = true);
            translate([usbc_cx, yb + usbc_shell_h/2, usbc_cz - usbc_h/2 + usbc_shell_l/2 - 2.0])
                cube([usbc_shell_w - 1.0, usbc_shell_h - 0.9, usbc_shell_l], center = true);
        }
    color(black_color)
        translate([usbc_cx, yb + usbc_shell_h/2, usbc_cz - usbc_h/2 + 2.0])
            cube([6.5, 0.7, 5.0], center = true);

    // 6 Breakout Pads: VBUS, GND, D+, D-, CC1, CC2
    u_lbl = ["VBUS", "GND", "D+", "D-", "CC1", "CC2"];
    for (i = [0 : 5]) {
        px = usbc_pad_x(i);
        pz = usbc_pad_z();
        color(gold_color)
            cyl_y(px, pz, 0.85, yb, 0.15, 16);
        if (i < 2)
            solder_bead([px, yb + 0.5, pz], 0.72);
        if (show_silkscreen)
            color(silk_color)
                prism_y(yb, 0.05)
                    translate([px, pz - 2.1])
                        mirror([1, 0, 0])
                            rotate([0, 0, 90])
                                text(u_lbl[i], size = 0.95, font = "Arial:style=Bold",
                                     halign = "right", valign = "center");
    }
}

module external_cables() {
    // Optional Micro-USB flashing cable seated in +X side port
    if (show_usb_cable) {
        color(metal_color)
            translate([outer_w/2 - 3.5, usb_port_y, usb_port_z])
                cube([5.8, 1.85, 6.85], center = true);
        color([0.07, 0.075, 0.085]) {
            translate([outer_w/2 + 1.5, usb_port_y, usb_port_z])
                cube([4.0, 6.2, 10.6], center = true);
            translate([outer_w/2 + 10.5, usb_port_y, usb_port_z])
                rotate([0, 90, 0]) cylinder(h = 16.0, r1 = 3.0, r2 = 1.9, $fn = 24);
        }
    }
    // Optional 5V 3A USB-C power plug seated in -Z bottom port
    if (show_usbc_cable) {
        color(metal_color)
            translate([usbc_port_x, usbc_port_y, -outer_h/2 + 2.5])
                cube([8.2, 2.4, 6.0], center = true);
        color([0.08, 0.08, 0.09]) {
            translate([usbc_port_x, usbc_port_y, -outer_h/2 - 6.0])
                cube([11.4, 6.2, 13.0], center = true);
            translate([usbc_port_x, usbc_port_y, -outer_h/2 - 22.0])
                cylinder(h = 20.0, r = 2.1, $fn = 20);
        }
    }
}

// ============================================================================
//  COMPLETE PIN-TO-PIN 3D WIRING LOOM (100% AUDITED NETLIST + WIRE FILTER!)
// ============================================================================
//  Set wire_filter in Customizer to isolate any single circuit group:
//    "all"     : Complete color-coded wiring loom
//    "pwr5v"   : MAIN +5V (USB-C -> Veroboard -> AMS1117, 1N5819->VIN,
//                1000uF+104->ESP32-CAM 5V, 1N4007->Buzzer +)
//    "pwr3v3"  : CLEAN +3.3V (AMS1117->100uF -> OLED, RC522, LD2402, 801S)
//    "gnd"     : COMMON GND (ALL 9 boards + caps + pull-downs + BC547 E tied!)
//    "rfid"    : RC522 SPI (NodeMCU D3->SS, D0->RST, D5->SCK, D6->MISO, D7->MOSI)
//    "oled"    : 1.3" OLED I2C (NodeMCU D1->SCL, D2->SDA)
//    "vib"     : 801S Vibration (DO->R3 1k->NodeMCU D4 IRQ; AO->NodeMCU A0)
//    "trigger" : Alert Link (NodeMCU D8->R2 1k->[R4 10k PD]->ESP32-CAM IO13)
//    "radar"   : HLK-LD2402 UART0 (J2 TX->CAM U0R, J2 RX<-CAM U0T)
//    "buzzer"  : 5V Buzzer Driver (CAM IO14->[R5 10k PD]+R1 1k->BC547 B,
//                BC547 C + 1N4007->Buzzer -)
// ============================================================================

function cr_point(p0, p1, p2, p3, t) =
    let(t2 = t*t, t3 = t2*t)
    0.5 * ( 2*p1
          + (-p0 + p2) * t
          + (2*p0 - 5*p1 + 4*p2 - p3) * t2
          + (-p0 + 3*p1 - 3*p2 + p3) * t3 );

module smooth_wire(pts, col, r = wire_r, steps = wire_steps) {
    color(col)
        for (i = [0 : len(pts) - 2]) {
            p0 = pts[max(i - 1, 0)];
            p1 = pts[i];
            p2 = pts[i + 1];
            p3 = pts[min(i + 2, len(pts) - 1)];
            for (j = [0 : steps - 1]) {
                a = cr_point(p0, p1, p2, p3, j / steps);
                b = cr_point(p0, p1, p2, p3, (j + 1) / steps);
                hull() {
                    translate(a) sphere(r = r, $fn = 10);
                    translate(b) sphere(r = r, $fn = 10);
                }
            }
        }
}

module wire_if(grp, pts, col, r = wire_r) {
    if (wire_filter == "all" || wire_filter == grp) {
        smooth_wire(pts, col, r);
    }
}

module cable_tie_band(pos, rx = 3.8, ry = 2.0) {
    color([0.08, 0.08, 0.09])
        translate(pos)
            difference() {
                scale([1, ry/rx, 1]) cylinder(h = 2.2, r = rx, center = true, $fn = 24);
                scale([1, ry/rx, 1]) cylinder(h = 2.6, r = rx - 0.65, center = true, $fn = 24);
            }
}

module wiring() {
    if (show_wires) {
        // Exact terminal Y planes (4 disciplined Y-depth layers: Y = 9.2 .. 31.5 mm,
        // staying >= 4.5 mm clear of cover keyhole pads Y=36.0 & cover ribs Y=38.2!)
        vy     = vb_yb + 1.6;        // 9.2  (Veroboard solder plane)
        cy     = cam_ty();           // 19.8 (ESP32-CAM Dupont tip)
        oy     = oled_ty();          // 16.6 (OLED Dupont tip)
        ry     = radar_ty();         // 13.2 (HLK-LD2402 Dupont tip)
        rcy    = rc_ty();            // 13.0 (RC522 Dupont tip)
        vby    = vib_ty();           // 14.6 (801S Dupont tip)
        nmy    = nm_ty();            // 19.4 (NodeMCU pins-up Dupont tip)
        bzy    = front_wall + 0.1 + buzzer_h + 3.4; // 16.2 (Buzzer lead tip)
        uy     = usbc_ty();          // 13.2 (USB-C solder pads)
        cap_ly = front_wall + 0.8 + cam_cap_h + 2.0; // 19.0 (1000uF rubber-bung lead tip)
        cer_ly = front_wall + 12.2 + 2.4;            // 17.8 (0.1uF ceramic lead tip)

        // ====================================================================
        // 1. MAIN +5V POWER RAIL (RED, heavy 20 AWG trunks!)
        // ====================================================================
        // USB-C VBUS -> Veroboard +5V Bus
        wire_if("pwr5v", [
            [usbc_pad_x(0), uy, usbc_pad_z()],
            [-10.5, 15.5, -79.5],
            [-21.5, 13.0, -75.0],
            [pwr_cx + 10.0, vy, vb_5v_z]
        ], wire_red, pwr_wire_r);

        // Veroboard +5V Bus -> AMS1117 IN (+) along outer -X edge (clear of BC547 & AMS body!)
        wire_if("pwr5v", [
            [-56.0, vy, vb_5v_z],
            [-58.2, 11.0, -61.5],
            [-58.4, 12.8, ams_cz - 4.0],
            [ams_cx - 10.0, vb_yb + 3.8, ams_cz - 2.54]
        ], wire_red, 0.50);

        // Veroboard +5V Bus -> 1N5819 Anode (-X, lifts cleanly over GND bus!) -> [1N5819 Stripe (+X)] -> NodeMCU VIN (bot i=14)!
        wire_if("pwr5v", [
            [d5819_cx - 4.2, vy, vb_5v_z],
            [d5819_cx - 4.2, 12.2, vb_gnd_z],
            [d5819_cx - 4.2, vy + 0.8, d5819_cz]
        ], wire_red, 0.60);
        wire_if("pwr5v", [
            [d5819_cx + 4.2, vy + 0.4, d5819_cz],
            [-11.5, 16.0, -65.0],
            [-7.0, 17.8, -71.5],
            [18.0, 18.2, -74.6],
            [48.5, 18.2, -74.6],
            [nm_x(14), 18.2, -74.4],
            [nm_x(14), nmy, nm_bot_z()]
        ], wire_red, pwr_wire_r);

        // Veroboard +5V Bus -> Local 1000uF (+) TOP & 0.1uF Cap Cradle (above CAM) -> ESP32-CAM TOP 5V (k=0)!
        // Runs up outer -X channel (Y=20.4), ducks cleanly under upper-left M3 boss (-56, +86) to 1000uF (+) TOP!
        wire_if("pwr5v", [
            [-59.0, vy, vb_5v_z],
            [-62.2, 15.0, -66.0],
            [-62.2, 20.2, -55.0],
            [-62.2, 20.4, -10.0],
            [-62.2, 20.4,  32.0],
            [-62.2, 20.4,  72.0],
            [-58.5, 20.4,  78.0],
            [-51.0, 20.4,  82.2],
            [-47.5, 19.8,  88.0],
            [cam_cap_x, cap_ly, cam_cap_z + 2.1]
        ], wire_red, pwr_wire_r);
        // Ultra-short (~19 mm) direct drop from 1000uF (+) TOP -> ESP32-CAM 5V (k=0, TOP!) in Y=17.4 under trunk!
        wire_if("pwr5v", [
            [cam_cap_x, cap_ly, cam_cap_z + 2.1],
            [-48.0, 17.4, 83.2],
            [-52.0, 17.8, 76.0],
            [cam_left_x(), cy, cam_pin_z(0)]
        ], wire_red, pwr_wire_r);
        // Clean horizontal TOP bridge from 1000uF (+) to adjacent 0.1uF (104) (+) — ZERO crossing with GND!
        wire_if("pwr5v", [
            [cam_cap_x, cap_ly, cam_cap_z + 2.1],
            [(cam_cap_x + cam_cer_x)/2, cap_ly - 0.3, cam_cap_z + 2.1],
            [cam_cer_x, cer_ly, cam_cer_z + 2.1]
        ], wire_red, 0.44);

        // Veroboard +5V Bus -> 1N4007 Cathode (+X stripe) -> 5V Buzzer (+)
        // Drops cleanly through gap between R1 (-39.4) and R5 (-36.1), then lifts to Layer 4 (Y=28.8) above AMS1117!
        wire_if("pwr5v", [
            [d4007_cx + 5.7, vy, vb_5v_z],
            [d4007_cx + 5.7, 11.8, -62.5],
            [d4007_cx + 4.2, vy + 0.6, d4007_cz]
        ], wire_red, 0.56);
        wire_if("pwr5v", [
            [d4007_cx + 4.2, vy + 0.6, d4007_cz],
            [-36.5, 22.0, -49.0],
            [-31.5, 29.0, -41.0],
            [-21.5, 29.0, -30.5],
            [ 31.6, 29.0, -27.5],
            [ 31.6, 25.6,  14.0],
            [ 36.5, 21.0,  38.0],
            [buzzer_x, bzy, buzzer_z + 3.25]
        ], wire_red, 0.58);

        // ====================================================================
        // 2. CLEAN +3.3V POWER RAIL (ORANGE/AMBER, from AMS1117 + 100uF)
        // ====================================================================
        // AMS1117 OUT (3V3) -> 100uF (+) -> Veroboard +3.3V Bus (clean over-top arch, zero body clipping!)
        wire_if("pwr3v3", [
            [ams_cx + 10.0, vb_yb + 3.8, ams_cz + 2.54],
            [-33.4, 12.8, ams_cz + 3.8],
            [cap100_x, vy + 1.4, cap100_z + 3.8],
            [cap100_x, vy, vb_3v3_z]
        ], wire_amber, 0.54);

        // +3.3V Bus -> 801S Vibration VCC
        wire_if("pwr3v3", [
            [vib_pin_x(0), vy, vb_3v3_z],
            [vib_pin_x(0) - 1.5, 15.2, -31.0],
            [vib_pin_x(0), vby, vib_hz]
        ], wire_amber);

        // +3.3V Bus -> MF RC522 3.3V (k=0, right beside Veroboard!)
        wire_if("pwr3v3", [
            [cap100_x + 2.0, vy, vb_3v3_z],
            [-18.5, 15.6, -33.5],
            [rc_pin_x(0), rcy, rc_hz]
        ], wire_amber);

        // +3.3V Bus -> 1.3" OLED VCC (lifts cleanly over 801S DO at Z=-38 -> Layer 2 lane X=-27.8, Y=19.6!)
        wire_if("pwr3v3", [
            [pwr_cx - 4.0, vy, vb_3v3_z],
            [-40.5, 18.8, -38.0],
            [-29.2, 19.6, -28.0],
            [-27.8, 19.6,  10.0],
            [-19.0, 19.6,  35.0],
            [-5.6,  18.0,  40.2],
            [oled_pin_x(0), oy, oled_header_z]
        ], wire_amber);

        // +3.3V Bus -> HLK-LD2402 Radar J2 Pin 1 (3V3) (lifts cleanly over OLED GND & Trigger -> Layer 3 Y=25.8 -> right trunk!)
        wire_if("pwr3v3", [
            [cap100_x - 3.0, vy, vb_3v3_z],
            [-32.5, 25.8, -39.5],
            [-20.5, 25.8, -32.2],
            [ 26.2, 25.8, -31.0],
            [ 26.4, 22.4,  14.0],
            [ 27.6, 22.0,  48.0],
            [radar_pin_x(0), ry, radar_j2_z]
        ], wire_amber);

        // ====================================================================
        // 3. COMMON GND RAIL (DARK SLATE / BLACK — ALL 9 MODULES + CAPS TIED!)
        // ====================================================================
        // USB-C GND -> Veroboard GND Bus (taps at X=-18.5 cleanly east of 1N5819 Anode at -23.2!)
        wire_if("gnd", [
            [usbc_pad_x(1), uy, usbc_pad_z()],
            [-6.0, 16.0, -78.0],
            [-15.0, 14.0, -71.5],
            [-18.5, vy, vb_gnd_z]
        ], wire_black, pwr_wire_r);

        // Veroboard GND Bus -> AMS1117 IN GND, AMS1117 OUT GND + 100uF (-), BC547 E, R5 10k, R4 10k
        wire_if("gnd", [
            [-60.2, vy, vb_gnd_z],
            [-60.4, 14.2, -56.0],
            [-58.8, 14.2, ams_cz + 3.4],
            [ams_cx - 10.0, vb_yb + 3.8, ams_cz + 2.54]
        ], wire_black, 0.48);
        wire_if("gnd", [
            [ams_cx + 10.0, vb_yb + 3.8, ams_cz - 2.54],
            [-33.4, 12.8, ams_cz - 3.8],
            [cap100_x, vy + 1.4, cap100_z - 3.8],
            [-26.4, 11.4, -57.5],
            [-26.4, vy, vb_gnd_z]
        ], wire_black, 0.48);
        wire_if("gnd", [
            [bc_e_pos[0], vy, vb_gnd_z],
            [bc_e_pos[0], vy + 0.4, bc_e_pos[2]]
        ], wire_black, 0.48);
        wire_if("gnd", [
            [r5_10k_cx + 4.1, vy, vb_gnd_z],
            [r5_10k_cx + 4.1, vy + 0.5, r5_10k_cz]
        ], wire_black, 0.48);
        wire_if("gnd", [
            [-13.2, vy, vb_gnd_z],
            [-13.2, 9.8, -62.5],
            [r4_10k_cx + 4.1, vy + 0.5, r4_10k_cz]
        ], wire_black, 0.48);

        // Veroboard GND Bus -> NodeMCU GND (bot i=13, cleanly behind/below VIN at Y=23.4, Z=-78.2, zero overshoot!)
        wire_if("gnd", [
            [-15.5, vy, vb_gnd_z],
            [-4.5, 19.5, -74.5],
            [18.0, 23.4, -78.2],
            [45.5, 23.4, -78.2],
            [nm_x(13), 23.2, -77.6],
            [nm_x(13), nmy, nm_bot_z()]
        ], wire_black, pwr_wire_r);

        // Veroboard GND Bus -> Local 1000uF (-) BOTTOM Cap Cradle (above CAM) -> ESP32-CAM TOP GND (k=1)!
        wire_if("gnd", [
            [-58.5, vy, vb_gnd_z],
            [-58.6, 19.0, -64.5],
            [-59.8, 23.2, -55.0],
            [-59.8, 23.4, -10.0],
            [-59.8, 23.4,  32.0],
            [-59.8, 23.6,  72.0],
            [-56.2, 24.4,  77.2],
            [-48.5, 24.4,  81.8],
            [-45.2, 23.0,  84.0],
            [cam_cap_x, cap_ly, cam_cap_z - 2.1]
        ], wire_black, pwr_wire_r);
        // Short (~27 mm) drop from 1000uF (-) BOTTOM -> outside (-X) into ESP32-CAM TOP GND (k=1) in Y=21.8 (between W5 & W21)!
        wire_if("gnd", [
            [cam_cap_x, cap_ly, cam_cap_z - 2.1],
            [-49.8, 21.8, 78.2],
            [-56.0, 21.8, 71.2],
            [-56.0, 20.8, 68.4],
            [cam_left_x(), cy, cam_pin_z(1)]
        ], wire_black, pwr_wire_r);
        // Clean horizontal BOTTOM bridge from 1000uF (-) to adjacent 0.1uF (104) (-) — ZERO crossing with +5V!
        wire_if("gnd", [
            [cam_cap_x, cap_ly, cam_cap_z - 2.1],
            [(cam_cap_x + cam_cer_x)/2, cap_ly - 0.3, cam_cap_z - 2.1],
            [cam_cer_x, cer_ly, cam_cer_z - 2.1]
        ], wire_black, 0.44);

        // Veroboard GND Bus -> 801S Vibration GND (taps at X=-52.2 clear of W17/W21, lifts above BC547 & AMS1117!)
        wire_if("gnd", [
            [-52.2, vy, vb_gnd_z],
            [-52.2, 17.2, -62.0],
            [-56.5, 17.5, -42.0],
            [-49.5, 17.2, -31.0],
            [vib_pin_x(1), vby, vib_hz]
        ], wire_black);

        // Veroboard GND Bus -> MF RC522 GND (k=2, taps west of 1N5819 at X=-24.0, passes south of R2/W38 in Layer 1!)
        wire_if("gnd", [
            [-24.0, vy, vb_gnd_z],
            [-23.6, 13.6, -59.0],
            [-9.5,  13.6, -55.0],
            [-6.5,  13.8, -44.0],
            [rc_pin_x(2), 14.0, -34.0],
            [rc_pin_x(2), rcy, rc_hz]
        ], wire_black);

        // Veroboard GND Bus -> 1.3" OLED GND (taps at X=-32.0 east of W7 & W43, lifts over 100uF to Layer 3 X=-30.8, Y=22.2!)
        wire_if("gnd", [
            [-32.0, vy, vb_gnd_z],
            [-32.0, 16.5, -65.5],
            [-32.0, 21.6, -52.0],
            [-31.2, 22.2, -28.0],
            [-30.6, 22.6,  10.0],
            [-17.5, 22.8,  37.2],
            [-2.2,  21.0,  41.2],
            [oled_pin_x(1), oy, oled_header_z]
        ], wire_black);

        // Veroboard GND Bus -> HLK-LD2402 Radar J2 Pin 3 (GND) (taps at X=-29.5, Layer 3 cross Y=27.2 -> right trunk X=29.0!)
        wire_if("gnd", [
            [-29.5, vy, vb_gnd_z],
            [-28.5, 19.0, -56.0],
            [-16.0, 27.2, -34.0],
            [ 28.8, 27.2, -30.5],
            [ 29.0, 24.0,  14.0],
            [ 31.2, 23.6,  50.0],
            [radar_pin_x(2), ry, radar_j2_z]
        ], wire_black);

        // ====================================================================
        // 4. 1.3" OLED I2C BUS (BLUE SCL -> TOP D1, CYAN SDA -> TOP D2)
        // ====================================================================
        // Clean parallel right-trunk pair passing UNDER RC522 SPI & Radar buses at Y=15.8..16.2!
        wire_if("oled", [
            [oled_pin_x(2), oy, oled_header_z],
            [ 7.5, 17.6, 39.6],
            [21.2, 16.0, 27.0],
            [21.2, 16.0, -14.0],
            [21.2, 16.0, -37.5],
            [nm_x(1), nmy, nm_top_z()]
        ], wire_blue);

        wire_if("oled", [
            [oled_pin_x(3), oy, oled_header_z],
            [12.0, 20.6, 36.4],
            [23.8, 16.4, 24.5],
            [23.8, 16.0, -14.0],
            [23.6, 16.0, -37.5],
            [nm_x(2), nmy, nm_top_z()]
        ], wire_cyan);

        // ====================================================================
        // 5. MF RC522 HARDWARE SPI BUS (SHORT DIRECT RUNS, STRATIFIED IN Y!)
        // ====================================================================
        // RC522 RST (k=1, -6.35) -> NodeMCU TOP D0 (i=0) [Sky Blue, lifts over RC522 GND to Y=18.6!]
        wire_if("rfid", [
            [rc_pin_x(1), rcy, rc_hz],
            [-5.6, 17.8, -30.2],
            [ 2.0, 18.8, -34.8],
            [nm_x(0), 19.4, -40.2],
            [nm_x(0), nmy, nm_top_z()]
        ], wire_sky);

        // RC522 SDA/SS (k=7, +8.89) -> NodeMCU TOP D3 (i=3) [Indigo, Y=19.2]
        wire_if("rfid", [
            [rc_pin_x(7), rcy, rc_hz],
            [15.2, 19.2, -32.4],
            [nm_x(3), 20.0, -39.2],
            [nm_x(3), nmy, nm_top_z()]
        ], wire_indigo);

        // RC522 SCK (k=6, +6.35) -> NodeMCU TOP D5 (i=7) [Yellow, Y=21.2]
        wire_if("rfid", [
            [rc_pin_x(6), rcy, rc_hz],
            [16.2, 21.2, -34.2],
            [nm_x(7), 21.6, -40.2],
            [nm_x(7), nmy, nm_top_z()]
        ], wire_yellow);

        // RC522 MISO (k=4, +1.27) -> NodeMCU TOP D6 (i=8) [Green, Y=22.6]
        wire_if("rfid", [
            [rc_pin_x(4), rcy, rc_hz],
            [14.8, 22.6, -36.0],
            [nm_x(8), 22.8, -40.8],
            [nm_x(8), nmy, nm_top_z()]
        ], wire_green);

        // RC522 MOSI (k=5, +3.81) -> NodeMCU TOP D7 (i=9) [Orange, Y=24.0]
        wire_if("rfid", [
            [rc_pin_x(5), rcy, rc_hz],
            [18.0, 24.0, -35.2],
            [nm_x(9), 24.0, -40.8],
            [nm_x(9), nmy, nm_top_z()]
        ], wire_orange);

        // ====================================================================
        // 6. 801S VIBRATION TAMPER (DO -> R3 1k -> TOP D4 [Pink]; AO -> BOT A0 [Magenta])
        // ====================================================================
        // 801S DO -> Veroboard R3 (1k) right (-X) -> left (+X) -> NodeMCU TOP D4 (i=4)
        wire_if("vib", [
            [vib_pin_x(2), vby, vib_hz],
            [-36.8, 13.8, -31.8],
            [-27.8, 12.2, -38.8],
            [r3_1k_cx - 4.1, vy + 0.5, r3_1k_cz]
        ], wire_pink);
        wire_if("vib", [
            [r3_1k_cx + 4.1, vy + 0.5, r3_1k_cz],
            [-10.0, 17.8, -41.5],
            [ 4.5, 20.8, -40.8],
            [nm_x(4), 21.4, -41.8],
            [nm_x(4), nmy, nm_top_z()]
        ], wire_pink);

        // 801S AO -> NodeMCU BOTTOM A0 (bot i=0, Layer 4 Y=32.6 over crossroad, clear of Wi-Fi antenna!)
        wire_if("vib", [
            [vib_pin_x(3), vby, vib_hz],
            [-35.0, 29.5, -24.0],
            [-31.0, 32.8, -32.0],
            [-16.0, 32.0, -47.0],
            [ -2.0, 27.5, -64.0],
            [nm_x(0) - 2.0, 24.0, nm_bot_z() - 1.5],
            [nm_x(0), nmy, nm_bot_z()]
        ], wire_magenta);

        // ====================================================================
        // 7. BOARD-TO-BOARD ALERT TRIGGER (NodeMCU TOP D8 -> R2 1k -> [R4 10k PD] -> CAM IO13)
        // ====================================================================
        // NodeMCU TOP D8 (i=10) -> Veroboard R2 (1k) left (+X) (clean Layer 3 Y=26.4 over SPI!)
        wire_if("trigger", [
            [nm_x(10), nmy, nm_top_z()],
            [nm_x(10), 26.4, -39.5],
            [ 4.0, 26.4, -42.5],
            [-8.5, 21.5, -47.5],
            [r2_1k_cx + 4.1, vy + 0.5, r2_1k_cz]
        ], wire_violet);
        // Clean vertical junction R2 (-X = -23.1) -> R4 (-X = -23.1) — ZERO body crossing!
        wire_if("trigger", [
            [r2_1k_cx - 4.1, vy + 0.5, r2_1k_cz],
            [r4_10k_cx - 4.1, vy + 0.5, r4_10k_cz]
        ], wire_violet);
        // R4/R2 junction -> up center-left channel (Y=23.2 under W13) -> below CAM PCB & up -X edge (100% clear of Wi-Fi ant!) -> IO13 (k=3)
        wire_if("trigger", [
            [r4_10k_cx - 4.1, vy + 0.5, r4_10k_cz],
            [-25.4, 23.0, -36.0],
            [-25.4, 24.2,  10.0],
            [-30.0, 24.8,  29.5],
            [-55.4, 22.6,  31.2],
            [-56.4, 22.4,  46.0],
            [-56.6, 22.0,  62.0],
            [cam_left_x(), cy, cam_pin_z(3)]
        ], wire_violet);

        // ====================================================================
        // 8. HLK-LD2402 RADAR HARDWARE UART0 (TX -> CAM U0R; RX <- CAM U0T)
        // ====================================================================
        // Both float cleanly in Layer 4 (Y=28.2 & Y=30.4) OVER Radar 3V3/GND & OLED SCL/SDA!
        // HLK-LD2402 J2 Pin 4 TX (i=3) -> ESP32-CAM U0R (right k=5, UPPER of UART pair, outer lane!) [Emerald Green]
        wire_if("radar", [
            [radar_pin_x(3), ry, radar_j2_z],
            [36.5, 27.6, 52.5],
            [22.0, 28.2, 42.5],
            [ 0.0, 28.2, 39.0],
            [-21.4, 27.2, 50.5],
            [-23.2, 24.4, 58.6],
            [-26.8, 21.4, 58.6],
            [cam_right_x(), cy, cam_pin_z(5)]
        ], wire_emerald);

        // HLK-LD2402 J2 Pin 5 RX (i=4) <- ESP32-CAM U0T (right k=6, LOWER of UART pair, inner lane — ZERO crossing!) [Lime Green]
        wire_if("radar", [
            [radar_pin_x(4), ry, radar_j2_z],
            [39.0, 29.6, 51.0],
            [23.5, 30.4, 40.5],
            [ 0.0, 30.4, 36.6],
            [-24.4, 29.0, 47.5],
            [-25.6, 24.8, 54.8],
            [cam_right_x(), cy, cam_pin_z(6)]
        ], wire_lime);

        // ====================================================================
        // 9. 5V BUZZER NPN DRIVER (CAM IO14 -> [R5 10k PD] + R1 1k -> BC547 B;
        //    BC547 C + 1N4007 Anode -> Buzzer -)
        // ====================================================================
        // ESP32-CAM GPIO14 (left k=5) -> arches over IO13/GND/+5V into outer -X channel (Y=26.2)
        // (100% clear of Wi-Fi antenna, 801S trimpot & AMS1117!) -> Veroboard R5 (-X) / R1 (+X) node
        wire_if("buzzer", [
            [cam_left_x(), cy, cam_pin_z(5)],
            [-55.8, 25.4,  57.6],
            [-59.2, 26.4,  57.0],
            [-62.6, 26.2,  52.5],
            [-62.6, 26.2,  14.0],
            [-62.6, 26.2, -10.0],
            [-62.6, 26.2, -24.0],
            [-60.0, 26.0, -36.0],
            [-43.5, 22.0, -54.0],
            [-36.5, 15.5, -59.5],
            [r5_10k_cx - 4.1, vy + 0.6, r5_10k_cz]
        ], wire_teal);
        // Short clean bridge from R5 (-X = -36.1) to R1 (+X = -39.4)
        wire_if("buzzer", [
            [r5_10k_cx - 4.1, vy + 0.6, r5_10k_cz],
            [r1_1k_cx + 4.1,  vy + 0.6, r1_1k_cz]
        ], wire_teal);
        // R1 (-X = -47.6) -> BC547 Base (B = -53.5) curving cleanly under C on solder plane Y=8.2!
        wire_if("buzzer", [
            [r1_1k_cx - 4.1, vy + 0.6, r1_1k_cz],
            [-50.5, vb_yb + 0.6, bc_b_pos[2] - 2.6],
            [-53.5, vb_yb + 0.6, bc_b_pos[2] - 1.3],
            [bc_b_pos[0], vb_yb + 0.6, bc_b_pos[2]]
        ], wire_teal, 0.44);
        // BC547 Collector (C = -52.15) -> 1N4007 Anode (-X = -47.7) — stays cleanly outside BC547 body!
        wire_if("buzzer", [
            [bc_c_pos[0], vb_yb + 0.6, bc_c_pos[2]],
            [-50.2, vb_yb + 0.6, -59.5],
            [d4007_cx - 4.2, vy + 0.6, d4007_cz]
        ], wire_teal, 0.44);
        // 1N4007 Anode (-X) -> lifts cleanly over AMS1117 into Layer 4 (Y=30.6) -> right trunk X=33.8, Y=27.2 -> 5V Buzzer (-)
        wire_if("buzzer", [
            [d4007_cx - 4.2, vy + 0.6, d4007_cz],
            [-46.8, 16.5, -51.5],
            [-36.0, 24.5, -42.0],
            [-25.0, 30.6, -26.5],
            [ 33.8, 30.6, -25.0],
            [ 34.0, 27.2,  14.0],
            [ 38.5, 22.5,  36.0],
            [buzzer_x, bzy, buzzer_z - 3.25]
        ], wire_teal);

        // Neat cable-tie bands bundling the main left, right, center-right & radar looms
        if (wire_filter == "all") {
            cable_tie_band([-61.2, 23.2, -10.0], 3.2, 4.0);
            cable_tie_band([ 28.0, 24.0,  14.0], 7.4, 4.2);
            cable_tie_band([-28.0, 22.8,  10.0], 3.8, 4.0);
            cable_tie_band([  0.0, 29.3,  37.8], 2.4, 2.2);
            cable_tie_band([ 18.0, 21.7, -76.6], 2.6, 2.6);
        }
    }
}

module components_assembled() {
    if (show_components) {
        esp32cam_component();
        cam_caps_component();
        oled_component();
        radar_component();
        buzzer_component();
        rc522_component();
        vib801s_component();
        power_veroboard_component();
        nodemcu_component();
        usbc_breakout_component();
        external_cables();
    }
    wiring();
}

// ============================================================================
//  COVER SCREWS & VIEW ASSEMBLIES
// ============================================================================

module threaded_shaft_y(x, z, r, y0, len, pitch = 0.65) {
    cyl_y(x, z, r*0.86, y0, len, 20);
    steps = floor(len / pitch);
    if (steps > 0)
        for (k = [0 : steps - 1])
            cone_y(x, z, y0 + k*pitch, pitch*0.55, r, r*0.86, 18);
}

module cover_screws() {
    if (show_screws)
        for (sx = [-1, 1]) for (sz = [-1, 1]) {
            x = sx*cover_screw_x;
            z = sz*cover_screw_z;
            y_out = body_depth + cover_t;
            color(metal_color) {
                difference() {
                    union() {
                        cone_y(x, z, y_out - 1.5, 1.5, 3.0, 1.5, 32);
                        threaded_shaft_y(x, z, 1.45, y_out - 14.0, 12.6, 0.70);
                    }
                    translate([x, y_out - 0.1, z]) cube([3.2, 0.9, 0.85], center = true);
                    translate([x, y_out - 0.1, z]) cube([0.85, 0.9, 3.2], center = true);
                }
            }
        }
}

module cover_graphics_inlay() {
    if (show_graphics_inlay) {
        y_out = body_depth + cover_t;
        color(graphics_inlay_color)
            prism_y(y_out - 0.30, 0.08)
                mirror([1, 0, 0]) {
                    for (p = [[-wall_keyhole_x, wall_keyhole_z],
                              [ wall_keyhole_x, wall_keyhole_z],
                              [0, wall_keyhole_low_z]])
                        translate([p[0], p[1] + keyhole_slot_l/2 + 4.5])
                            polygon([[0, 1.6], [-1.6, -0.6], [1.6, -0.6]]);
                    translate([0, -24.0])
                        ring_rrect(76.0, 24.0, 3.0, 0.55);
                    translate([0, -17.0])
                        text("HRMDC-GATE-V2", size = 4.2, font = "Arial:style=Bold",
                             halign = "center", valign = "center");
                    translate([0, -24.0])
                        text("DUAL-BOARD RFID + CAM + 24GHz RADAR", size = 2.0,
                             font = "Arial:style=Bold", halign = "center", valign = "center");
                    translate([0, -30.5])
                        text("INPUT: 5V 3A USB-C (BOTTOM)  |  FLASH: MICRO-USB", size = 1.75,
                             font = "Arial:style=Bold", halign = "center", valign = "center");
                }
        translate([0, 0, 22.0])
            hrmdc_logo_colored_inlay_rear(52.0, y_out - 0.30, 0.08);
    }
}

module assembled_view() {
    color(body_color) body_solid();
    front_graphics_inlay();
    components_assembled();
    if (show_gasket) cover_gasket();
    color(cover_color) cover_solid();
    cover_graphics_inlay();
    cover_screws();
}

module internal_view() {
    color(body_color) body_solid();
    front_graphics_inlay();
    components_assembled();
    if (show_gasket) cover_gasket();
}

module wiring_guide_view() {
    %color(body_color, 0.22) body_solid();
    components_assembled();
}

module exploded_view() {
    color(body_color) body_solid();
    front_graphics_inlay();

    translate([0, 48, 0]) {
        esp32cam_component();
        cam_caps_component();
        oled_component();
        radar_component();
        buzzer_component();
    }
    translate([0, 82, 0]) {
        rc522_component();
        vib801s_component();
    }
    translate([0, 114, 0]) {
        power_veroboard_component();
        nodemcu_component();
        usbc_breakout_component();
    }

    translate([168, 20, 0])
        rotate([0, 0, 180]) {
            color(cover_color) cover_solid();
            cover_graphics_inlay();
            cover_screws();
            if (show_gasket) cover_gasket();
        }
}

module components_only() {
    components_assembled();
}

// ============================================================================
//  OUTPUT SELECTOR
// ============================================================================

if (part == "preview") {
    assembled_view();
} else if (part == "internal") {
    internal_view();
} else if (part == "wiring_guide") {
    wiring_guide_view();
} else if (part == "exploded") {
    exploded_view();
} else if (part == "rear_view") {
    rotate([0, 0, 180]) assembled_view();
} else if (part == "body") {
    body_solid();
} else if (part == "cover") {
    cover_solid();
} else if (part == "body_print") {
    rotate([90, 0, 0]) body_solid();
} else if (part == "cover_print") {
    translate([0, 0, body_depth + cover_t])
        rotate([-90, 0, 0]) cover_solid();
} else if (part == "components") {
    components_only();
} else {
    internal_view();
}
