// ============================================================================
// HRMDC SMART RFID ATTENDANCE GATE & SECURITY CAMERA — 2-PART ENCLOSURE MODEL
// ============================================================================
// Compact Outer Dimensions : 92.0 mm (W) x 138.0 mm (H) x 42.0 mm (D)
//                            (9.2 cm x 13.8 cm x 4.2 cm — smaller than a phone!)
// Architecture             : Dual-Board Split (ESP8266 NodeMCU V3 + ESP32-CAM)
//                            + MF RC522 + 1.3" SH1106 OLED + HLK-LD2402 Radar
//                            + 801S Vibration + 5V Buzzer (BC547 + 1N4007)
//                            + AMS1117-3.3V + USB-C Power Input
//
// HOW TO USE IN OPENSCAD (https://openscad.org — free):
//   1. Open this file in OpenSCAD.
//   2. Change VIEW_MODE below to inspect or export STLs:
//        - "exploded"    : Inspect Part 1, Part 2, all PCBs & 3D color wires
//        - "assembled"   : Inspect closed 92x138x42 mm machine (toggle GHOST_SHELL)
//        - "part1_front" : Print-ready Part 1 (Front Faceplate, face-down at Z=0)
//        - "part2_back"  : Print-ready Part 2 (Back Chassis, back-down at Z=0)
//        - "both_print"  : Both parts flat side-by-side on the print bed
//   3. Press F5 (Preview) or F6 (Render) -> File -> Export as STL (for 3D printing).
//   4. Custom College Logo: Drop your college logo as "college_logo.svg" in this
//      same folder and set USE_CUSTOM_SVG_LOGO = true below!
//
// RECOMMENDED 3D PRINT SETTINGS:
//   - Material  : PLA or PETG (NON-METALLIC! Never use carbon/metal-filled filament
//                 so 13.56 MHz RFID and 24 GHz mmWave radar pass cleanly!)
//   - Layer     : 0.20 mm | Infill: 20% | Perimeters: 3 | Supports: None needed
// ============================================================================

/* [View & Export Controls] */
VIEW_MODE           = "exploded";  // ["exploded", "assembled", "part1_front", "part2_back", "both_print"]
SHOW_INTERNALS      = true;        // Render realistic internal PCBs & sensors (in exploded/assembled)
SHOW_WIRES          = true;        // Render 3D color-coded wiring connections (matches wiring diagram!)
GHOST_SHELL         = false;       // Make outer enclosure semi-transparent in "assembled" mode
EXPLODE_GAP         = 44;          // Distance (mm) between Part 1 & Part 2 in "exploded" view

/* [College Logo Customization] */
USE_CUSTOM_SVG_LOGO = false;       // Set true + place "college_logo.svg" in same folder to use exact SVG
CUSTOM_SVG_FILE     = "college_logo.svg";
CUSTOM_SVG_SCALE    = 0.32;        // Scale factor so your SVG fits inside ~28x28 mm emblem zone
COLLEGE_SHORT_NAME  = "HRMDC";     // Initials shown when USE_CUSTOM_SVG_LOGO = false
LOGO_STYLE          = "engraved";  // ["engraved", "embossed"] ("engraved" prints 100% flat with ZERO supports!)
LOGO_RELIEF_MM      = 0.5;         // Engraving depth or embossed height on front faceplate (mm)

/* [Precision Quality] */
$fn = 48;

/* [Hidden] */
// ============================================================================
// EXACT MILLIMETER DIMENSIONS (ALL MEASUREMENTS IN mm)
// ============================================================================
CASE_W        = 92.0;   // Outer width  (9.2 cm)
CASE_H        = 138.0;  // Outer height (13.8 cm)
CASE_D        = 42.0;   // Outer total depth (4.2 cm)
CORNER_R      = 6.0;    // Outer rounded corner radius
WALL          = 2.2;    // Perimeter & back wall thickness
RF_THIN_WALL  = 1.6;    // Thinned front plastic behind RC522 & HLK-LD2402 (1.1 mm min under engraved logo)

PART2_D       = 28.0;   // Part 2 (Main Back Chassis) depth
PART1_D       = CASE_D - PART2_D; // Part 1 (Front Cover) depth = 14.0 mm
LIP_H         = 2.6;    // Interlocking stepped lip height
LIP_T         = 1.1;    // Lip thickness
FIT_TOL       = 0.25;   // 3D printer snap-fit clearance tolerance

// 4 Corner M3x16mm Lid Screw Coordinates (clear of all internal modules)
SCREW_XY = [
    [6.5, 6.5],
    [CASE_W - 6.5, 6.5],
    [6.5, CASE_H - 6.5],
    [CASE_W - 6.5, CASE_H - 6.5]
];

// ----------------------------------------------------------------------------
// PART 1 (FRONT COVER) INTERNAL COMPONENT CENTERS (in Case X, Y coordinates)
// ----------------------------------------------------------------------------
// 1. ESP32-CAM (40.5 x 27.0 x 12.0 mm) — Top-Left
CAM_PCB_W     = 40.5;
CAM_PCB_H     = 27.0;
CAM_PCB_D     = 11.5;
CAM_CX        = 33.5;   // X spans 13.25 .. 53.75 (rail 11.65 .. 55.35, clear of top-left boss at 10.7)
CAM_CY        = 113.0;  // Y spans 99.5 .. 126.5 (rail 97.9 .. 128.1, clear of top boss & OLED)
CAM_LENS_X    = 27.0;   // OV2640 lens aperture center X
CAM_LENS_Y    = 113.0;  // OV2640 lens aperture center Y
CAM_LENS_DIA  = 9.2;    // Lens bezel opening (OV2640 barrel = 7.6 mm + clearance)
CAM_FLASH_X   = 39.5;   // Onboard white Flash LED pinhole X
CAM_FLASH_Y   = 113.0;  // Flash LED pinhole Y
CAM_FLASH_DIA = 4.6;

// 2. HLK-LD2402 24GHz Radar (20.0 x 20.0 x 4.5 mm) — Top-Right
RADAR_W       = 20.0;
RADAR_H       = 20.0;
RADAR_D       = 4.5;
RADAR_CX      = 69.5;   // X spans 59.5 .. 79.5 (rail 58.0 .. 81.0, clear of ESP32-CAM & top-right boss)
RADAR_CY      = 113.0;  // Y spans 103.0 .. 123.0

// 3. 1.3" SH1106 I2C OLED (PCB 35.5 x 33.5 x 4.0 mm, Window 31.0 x 16.5 mm) — Middle-Center
OLED_PCB_W    = 35.5;
OLED_PCB_H    = 33.5;
OLED_PCB_D    = 4.2;
OLED_WIN_W    = 31.0;
OLED_WIN_H    = 16.5;
OLED_HOLE_DX  = 30.5;   // M2 mounting hole X spacing
OLED_HOLE_DY  = 28.5;   // M2 mounting hole Y spacing
OLED_STANDOFF = 2.2;    // Glass height clearance behind front window
OLED_CX       = 45.0;   // X spans 27.25 .. 62.75
OLED_CY       = 79.0;   // Y spans 62.25 .. 95.75 (2.15 mm clear below ESP32-CAM rail)

// 4. 5V Active Buzzer (Ø 12.0 x 9.5 mm) — Middle-Right beside OLED
BUZZ_DIA      = 12.4;   // 12.0 mm buzzer + 0.4 mm slip fit
BUZZ_D        = 9.5;
BUZZ_CX       = 76.5;   // X spans 70.3 .. 82.7 (cup 68.9 .. 84.1, 6.15 mm clear of OLED!)
BUZZ_CY       = 79.0;

// 5. MF RC522 RFID Reader (60.0 x 40.0 x 5.0 mm) — Bottom Center behind Logo Tap Zone
RC522_W       = 60.0;
RC522_H       = 40.0;
RC522_D       = 5.0;
RC522_CX      = CASE_W / 2; // 46.0 -> X spans 16.0 .. 76.0 (rail 14.4 .. 77.6)
RC522_CY      = 34.5;       // Y spans 14.5 .. 54.5 (rail 12.9 .. 56.1, clear of bosses & OLED)

// ----------------------------------------------------------------------------
// PART 2 (BACK CHASSIS) INTERNAL COMPONENT CENTERS
// ----------------------------------------------------------------------------
// 6. ESP8266 NodeMCU V3 (31.0 x 58.0 x 12.0 mm vertical) — Back Left
MCU_W         = 31.0;
MCU_H         = 58.0;
MCU_D         = 11.5;
MCU_HOLE_DX   = 25.5;   // LoLin V3 mounting hole X spacing
MCU_HOLE_DY   = 52.5;   // LoLin V3 mounting hole Y spacing
MCU_CX        = 26.5;   // X spans 11.0 .. 42.0
MCU_CY        = 55.0;   // Y spans 26.0 .. 84.0
MCU_STANDOFF  = 4.5;    // Standoff height above inner floor

// 7. 801S Vibration Tamper Sensor (32.0 x 20.0 x 12.0 mm) — Back Right-Mid (rigid mount!)
VIB_W         = 32.0;
VIB_H         = 20.0;
VIB_D         = 11.5;
VIB_CX        = 67.5;   // X spans 51.5 .. 83.5 (cradle 50.0 .. 85.0)
VIB_CY        = 62.0;   // Y spans 52.0 .. 72.0 (cradle 50.5 .. 73.5)

// 8. Compact Power/Driver Strip (34.0 x 24.0 mm Veroboard or 170-pt Mini-Breadboard)
//    Holds AMS1117-3.3V, BC547, 1N4007, 2x 1kOhm, 1000uF, 100uF, 0.1uF
PWR_W         = 34.0;
PWR_H         = 24.0;
PWR_D         = 13.5;
PWR_CX        = 67.5;   // X spans 50.5 .. 84.5 (cradle 49.0 .. 86.0)
PWR_CY        = 32.0;   // Y spans 20.0 .. 44.0 (cradle 18.5 .. 45.5)

// 9. USB-C Female Power Breakout (21.0 x 12.0 x 6.0 mm) — Bottom Wall Center
USBC_W        = 21.0;
USBC_H        = 12.0;
USBC_D        = 5.5;
USBC_CX       = CASE_W / 2; // 46.0 (cradle X = 34.0 .. 58.0, Y = 2.2 .. 15.7)
USBC_CY       = WALL + USBC_H / 2 + 0.5;
USBC_PORT_W   = 10.2;
USBC_PORT_H   = 4.4;
USBC_PORT_Z   = WALL + 5.0; // Center height of USB-C socket from outer back face

// ============================================================================
// UTILITY GEOMETRY HELPERS
// ============================================================================
module rounded_box(w, h, d, r) {
    hull() {
        for (x = [r, w - r], y = [r, h - r])
            translate([x, y, 0]) cylinder(r = r, h = d);
    }
}

module keyhole_slot(z_h = WALL + 1) {
    // Keyhole slot for #6 / M4 wall screw head (Ø 8.0 mm entry -> Ø 4.2 mm upward lock)
    cylinder(d = 8.0, h = z_h);
    hull() {
        cylinder(d = 4.2, h = z_h);
        translate([0, 8.0, 0]) cylinder(d = 4.2, h = z_h);
    }
}

// Smooth 3D wire routing helper (chains spheres/cylinders along a list of [x,y,z] points)
module wire_path(pts, dia = 1.25, col = "red") {
    color(col)
    for (i = [0 : len(pts) - 2]) {
        hull() {
            translate(pts[i])   sphere(d = dia, $fn = 14);
            translate(pts[i+1]) sphere(d = dia, $fn = 14);
        }
    }
}

// ============================================================================
// COLLEGE LOGO + RFID TAP EMBLEM (ENGRAVED OR EMBOSSED ON FRONT FACEPLATE)
// ============================================================================
module college_logo_emblem(extrude_h = LOGO_RELIEF_MM) {
    // Centered at [0, 0, 0], extrudes upward along +Z by extrude_h
    if (USE_CUSTOM_SVG_LOGO) {
        // Drop-in custom SVG logo imported from file
        linear_extrude(height = extrude_h)
            scale([CUSTOM_SVG_SCALE, CUSTOM_SVG_SCALE, 1])
                import(CUSTOM_SVG_FILE, center = true);
    } else {
        // Default crisp 3D-printable HRMDC Crest Shield + Contactless RFID Waves
        linear_extrude(height = extrude_h) {
            // Outer rounded-corner tap-zone ring (54 x 36 mm)
            difference() {
                offset(r = 4) square([48, 30], center = true);
                offset(r = 3) square([46.4, 28.4], center = true);
            }

            // Left: Academic Crest Shield with College Initials
            translate([-10.5, 1.5, 0]) {
                difference() {
                    // Shield silhouette
                    hull() {
                        translate([-7.5, 6.5])  circle(r = 1.8);
                        translate([ 7.5, 6.5])  circle(r = 1.8);
                        translate([-6.5, -2.0]) circle(r = 2.0);
                        translate([ 6.5, -2.0]) circle(r = 2.0);
                        translate([ 0.0, -9.5]) circle(r = 1.5);
                    }
                    hull() {
                        translate([-6.0, 5.2])  circle(r = 1.2);
                        translate([ 6.0, 5.2])  circle(r = 1.2);
                        translate([-5.1, -1.6]) circle(r = 1.4);
                        translate([ 5.1, -1.6]) circle(r = 1.4);
                        translate([ 0.0, -7.6]) circle(r = 1.0);
                    }
                }
                // Graduation cap chevron accent inside top of shield
                translate([0, 3.2]) polygon([[-4.5, 0], [0, 2.2], [4.5, 0], [0, -1.4]]);
                // College Short Name ("HRMDC")
                translate([0, -2.6])
                    text(COLLEGE_SHORT_NAME, size = 3.1, font = "Liberation Sans:style=Bold",
                         halign = "center", valign = "center");
            }

            // Right: Contactless RFID Waves Icon
            translate([11.5, 1.5, 0]) {
                circle(r = 1.3);
                for (rad = [4.0, 7.0, 10.0]) {
                    difference() {
                        intersection() {
                            circle(r = rad);
                            polygon([[0, 0], [rad * 1.4, rad * 1.1], [rad * 1.4, -rad * 1.1]]);
                        }
                        circle(r = rad - 1.3);
                    }
                }
            }

            // Bottom subtle instruction label
            translate([0, -11.8, 0])
                text("TAP STUDENT ID", size = 3.0, font = "Liberation Sans:style=Bold",
                     halign = "center", valign = "center");
        }
    }
}

module front_header_title(extrude_h = LOGO_RELIEF_MM) {
    linear_extrude(height = extrude_h)
        text("SMART ATTENDANCE GATE", size = 3.2, font = "Liberation Sans:style=Bold",
             halign = "center", valign = "center");
}

// ============================================================================
// PART 1: FRONT FACEPLATE / COVER (92 x 138 x 14 mm)
// Coordinates: Z = PART2_D (28.0) .. CASE_D (42.0) in assembled frame
// ============================================================================
module part1_front_cover() {
    z_base = PART2_D; // Bottom mating edge of Part 1 in assembled view

    union() {
        // --- MAIN OUTER SHELL + CUTOUTS ---
        difference() {
            // Solid outer shell (Z = 28 .. 42 mm)
            translate([0, 0, z_base])
                rounded_box(CASE_W, CASE_H, PART1_D, CORNER_R);

            // Hollow inner cavity of Part 1 (starts at z_base, leaves WALL = 2.2 mm front wall)
            translate([WALL, WALL, z_base - 0.1])
                rounded_box(CASE_W - 2*WALL, CASE_H - 2*WALL,
                            PART1_D - WALL + 0.1, CORNER_R - WALL);

            // Thinned RF window behind MF RC522 (reduces front wall to 1.6 mm for strong card read!)
            translate([RC522_CX - RC522_W/2, RC522_CY - RC522_H/2, CASE_D - WALL - 0.1])
                cube([RC522_W, RC522_H, (WALL - RF_THIN_WALL) + 0.1]);

            // Thinned radome window behind HLK-LD2402 (reduces front wall to 1.6 mm for 24GHz radar!)
            translate([RADAR_CX - RADAR_W/2, RADAR_CY - RADAR_H/2, CASE_D - WALL - 0.1])
                cube([RADAR_W, RADAR_H, (WALL - RF_THIN_WALL) + 0.1]);

            // --- FRONT CUTOUT 1: OV2640 Camera Lens Aperture (chamfered bezel) ---
            translate([CAM_LENS_X, CAM_LENS_Y, CASE_D - WALL - 1])
                cylinder(d = CAM_LENS_DIA, h = WALL + 2);
            translate([CAM_LENS_X, CAM_LENS_Y, CASE_D - 1.0])
                cylinder(d1 = CAM_LENS_DIA, d2 = CAM_LENS_DIA + 2.0, h = 1.2);

            // --- FRONT CUTOUT 2: ESP32-CAM Flash LED Pinhole ---
            translate([CAM_FLASH_X, CAM_FLASH_Y, CASE_D - WALL - 1])
                cylinder(d = CAM_FLASH_DIA, h = WALL + 2);

            // --- FRONT CUTOUT 3: 1.3" SH1106 OLED Viewing Window (chamfered) ---
            translate([OLED_CX - OLED_WIN_W/2, OLED_CY - OLED_WIN_H/2, CASE_D - WALL - 1])
                cube([OLED_WIN_W, OLED_WIN_H, WALL + 2]);
            translate([OLED_CX, OLED_CY, CASE_D - 0.9])
                hull() {
                    cube([OLED_WIN_W, OLED_WIN_H, 0.1], center = true);
                    translate([0, 0, 1.0])
                        cube([OLED_WIN_W + 2.0, OLED_WIN_H + 2.0, 0.1], center = true);
                }

            // --- FRONT CUTOUT 4: 5V Buzzer Acoustic Sound Vents (4 neat slots) ---
            for (dy = [-3.6, -1.2, 1.2, 3.6]) {
                translate([BUZZ_CX - 4.2, BUZZ_CY + dy - 0.45, CASE_D - WALL - 1])
                    cube([8.4, 0.9, WALL + 2]);
            }

            // --- ENGRAVED COLLEGE LOGO & HEADER (when LOGO_STYLE == "engraved") ---
            // Recessed 0.5 mm into outer face so Part 1 prints 100% flat face-down!
            if (LOGO_STYLE == "engraved") {
                color("#f59e0b")
                translate([RC522_CX, RC522_CY, CASE_D - LOGO_RELIEF_MM])
                    college_logo_emblem(LOGO_RELIEF_MM + 0.15);

                color("#38bdf8")
                translate([CASE_W / 2, CASE_H - 6.2, CASE_D - LOGO_RELIEF_MM])
                    front_header_title(LOGO_RELIEF_MM + 0.15);
            }
        }

        // --- INTERLOCKING STEPPED ALIGNMENT LIP (seats cleanly into Part 2) ---
        difference() {
            union() {
                // Lower lip tongue projecting into Part 2 (Z = 25.4 .. 28.0 mm)
                translate([WALL + FIT_TOL, WALL + FIT_TOL, z_base - LIP_H])
                    difference() {
                        rounded_box(CASE_W - 2*(WALL + FIT_TOL),
                                    CASE_H - 2*(WALL + FIT_TOL),
                                    LIP_H + 0.2, CORNER_R - WALL);
                        translate([LIP_T, LIP_T, -0.5])
                            rounded_box(CASE_W - 2*(WALL + FIT_TOL + LIP_T),
                                        CASE_H - 2*(WALL + FIT_TOL + LIP_T),
                                        LIP_H + 1.2, max(1.0, CORNER_R - WALL - LIP_T));
                    }
                // Stepped bridge collar fusing lip solidly into Part 1 inner perimeter wall
                translate([WALL - 0.2, WALL - 0.2, z_base])
                    difference() {
                        rounded_box(CASE_W - 2*(WALL - 0.2),
                                    CASE_H - 2*(WALL - 0.2),
                                    1.6, CORNER_R - WALL + 0.2);
                        translate([FIT_TOL + LIP_T + 0.2, FIT_TOL + LIP_T + 0.2, -0.5])
                            rounded_box(CASE_W - 2*(WALL + FIT_TOL + LIP_T),
                                        CASE_H - 2*(WALL + FIT_TOL + LIP_T),
                                        2.6, max(1.0, CORNER_R - WALL - LIP_T));
                    }
            }
            // Interrupt lip cleanly around all 4 corner M3 screw bosses
            for (p = SCREW_XY) {
                translate([p[0], p[1], z_base - LIP_H - 1])
                    cylinder(d = 9.2, h = LIP_H + 3.5);
            }
        }

        // --- INNER RETENTION FEATURES ON PART 1 (all fused +0.2 mm into front wall) ---
        // 4 Corner Screw Bosses (M3 self-tap pilot for M3x16mm screws from back)
        for (p = SCREW_XY) {
            translate([p[0], p[1], z_base]) {
                difference() {
                    cylinder(d = 8.4, h = PART1_D - WALL + 0.2);
                    translate([0, 0, -0.5])
                        cylinder(d = 2.75, h = PART1_D - WALL - 1.5); // M3 thread engagement
                }
            }
        }

        // 1.3" OLED 4x M2 Mounting Standoffs (30.5 x 28.5 mm spacing, 2.2 mm tall)
        for (sx = [-OLED_HOLE_DX/2, OLED_HOLE_DX/2], sy = [-OLED_HOLE_DY/2, OLED_HOLE_DY/2]) {
            translate([OLED_CX + sx, OLED_CY + sy, CASE_D - WALL - OLED_STANDOFF]) {
                difference() {
                    cylinder(d = 4.6, h = OLED_STANDOFF + 0.2);
                    translate([0, 0, -0.2]) cylinder(d = 1.8, h = OLED_STANDOFF); // M2 pilot
                }
            }
        }

        // MF RC522 Retention Frame Walls (holds 60 x 40 mm PCB flush against 1.6 mm RF window)
        translate([RC522_CX, RC522_CY, CASE_D - RF_THIN_WALL - 1.9]) {
            difference() {
                cube([RC522_W + 3.2, RC522_H + 3.2, 4.2], center = true);
                cube([RC522_W + 0.5, RC522_H + 0.5, 4.8], center = true);
                // Top notch for 8-pin SPI header & cable exit
                translate([0, RC522_H/2 + 1.0, 0]) cube([26, 4.0, 5.2], center = true);
            }
        }

        // HLK-LD2402 Radar Retention Pocket (holds 20 x 20 mm PCB behind 1.6 mm radome)
        translate([RADAR_CX, RADAR_CY, CASE_D - RF_THIN_WALL - 1.7]) {
            difference() {
                cube([RADAR_W + 3.0, RADAR_H + 3.0, 3.8], center = true);
                cube([RADAR_W + 0.4, RADAR_H + 0.4, 4.4], center = true);
                // Bottom notch for 5-pin UART header exit
                translate([0, -RADAR_H/2 - 1.0, 0]) cube([14, 3.5, 4.8], center = true);
            }
        }

        // ESP32-CAM Retention Side Rails (holds 40.5 x 27 mm board behind OV2640 aperture)
        translate([CAM_CX, CAM_CY, CASE_D - WALL - 2.9]) {
            difference() {
                cube([CAM_PCB_W + 3.2, CAM_PCB_H + 3.2, 6.2], center = true);
                cube([CAM_PCB_W + 0.5, CAM_PCB_H + 0.5, 6.8], center = true);
                // Cutouts on bottom/right for ESP32-CAM header pins
                translate([0, -CAM_PCB_H/2 - 1.0, 0]) cube([30, 4.0, 7.4], center = true);
                translate([CAM_PCB_W/2 + 1.0, 0, 0]) cube([4.0, 20, 7.4], center = true);
            }
        }

        // 5V Active Buzzer Cylindrical Friction Cup (Ø 12.4 mm ID)
        translate([BUZZ_CX, BUZZ_CY, CASE_D - WALL - 7.0]) {
            difference() {
                cylinder(d = BUZZ_DIA + 2.8, h = 7.2);
                translate([0, 0, -0.5]) cylinder(d = BUZZ_DIA, h = 7.9);
            }
        }

        // --- EMBOSSED COLLEGE LOGO & HEADER (when LOGO_STYLE == "embossed") ---
        if (LOGO_STYLE == "embossed") {
            color("#f59e0b")
            translate([RC522_CX, RC522_CY, CASE_D - 0.05])
                college_logo_emblem(LOGO_RELIEF_MM + 0.05);

            color("#38bdf8")
            translate([CASE_W / 2, CASE_H - 6.2, CASE_D - 0.05])
                front_header_title(LOGO_RELIEF_MM + 0.05);
        }
    }
}

// ============================================================================
// PART 2: MAIN BACK CHASSIS / WALL-MOUNT BODY (92 x 138 x 28 mm)
// Coordinates: Z = 0 .. PART2_D (28.0) in assembled frame
// ============================================================================
module part2_back_chassis() {
    union() {
        difference() {
            union() {
                // Main outer back shell
                rounded_box(CASE_W, CASE_H, PART2_D, CORNER_R);
            }

            // Hollow interior cavity (leaves WALL = 2.2 mm back floor & walls)
            translate([WALL, WALL, WALL])
                rounded_box(CASE_W - 2*WALL, CASE_H - 2*WALL,
                            PART2_D - WALL + 1.0, CORNER_R - WALL);

            // Bottom USB-C 5V 3A Power Port Cutout
            translate([USBC_CX - USBC_PORT_W/2, -0.5, USBC_PORT_Z - USBC_PORT_H/2])
                cube([USBC_PORT_W, WALL + 1.5, USBC_PORT_H]);

            // Side Cooling Louvers (Left & Right walls for AMS1117 & ESP32-CAM airflow)
            for (y_slot = [96, 102, 108, 114, 120]) {
                translate([-0.5, y_slot, 10.0]) cube([WALL + 1.5, 2.2, 10.0]);
                translate([CASE_W - WALL - 0.5, y_slot, 10.0]) cube([WALL + 1.5, 2.2, 10.0]);
            }

            // 2x Upper Keyhole Wall-Mount Slots (40 mm apart, 100% clear of all PCBs!)
            // Prevents twisting/pivoting when students tap RFID cards
            translate([CASE_W / 2 - 20.0, 112.0, -0.5]) keyhole_slot();
            translate([CASE_W / 2 + 20.0, 112.0, -0.5]) keyhole_slot();
            // Optional 3rd center anchor hole (Ø 4.2 mm) in clear zone above NodeMCU/801S
            translate([CASE_W / 2, 94.0, -0.5]) cylinder(d = 4.2, h = WALL + 1.0);

            // Cut rear screw access ports through back floor (columns added below)
            for (p = SCREW_XY) {
                translate([p[0], p[1], -0.5]) cylinder(d = 6.2, h = WALL + 1.0);
            }
        }

        // 4 Corner Internal M3 Screw Columns (recessed for standard M3x16mm screws!)
        // Lower 18 mm is Ø 6.2 mm head recess; upper 10 mm is Ø 3.4 mm clamp shaft
        for (p = SCREW_XY) {
            translate([p[0], p[1], 0]) {
                difference() {
                    cylinder(d = 8.4, h = PART2_D);
                    translate([0, 0, -0.5]) cylinder(d = 3.4, h = PART2_D + 1.0);
                    translate([0, 0, -0.5]) cylinder(d = 6.2, h = 18.5);
                }
            }
        }

        // NodeMCU V3 4x Standoffs (25.5 x 52.5 mm, M2.5 pilot holes, height 4.5 mm)
        for (sx = [-MCU_HOLE_DX/2, MCU_HOLE_DX/2], sy = [-MCU_HOLE_DY/2, MCU_HOLE_DY/2]) {
            translate([MCU_CX + sx, MCU_CY + sy, WALL - 0.2]) {
                difference() {
                    cylinder(d = 5.2, h = MCU_STANDOFF + 0.2);
                    translate([0, 0, 0.7]) cylinder(d = 2.2, h = MCU_STANDOFF);
                }
            }
        }

        // 801S Vibration Sensor Rigid Cradle (centered at VIB_CX, VIB_CY)
        translate([VIB_CX - VIB_W/2 - 1.5, VIB_CY - VIB_H/2 - 1.5, WALL - 0.2]) {
            difference() {
                cube([VIB_W + 3.0, VIB_H + 3.0, 4.4]);
                translate([1.5, 1.5, 0.2]) cube([VIB_W + 0.3, VIB_H + 0.3, 4.8]);
                // Pin exit slot facing NodeMCU
                translate([-0.5, 4.5, 0.2]) cube([2.5, 11.0, 4.8]);
            }
        }
        // Central M3 mounting post inside 801S cradle for direct mechanical vibration coupling
        translate([VIB_CX, VIB_CY, WALL - 0.2]) {
            difference() {
                cylinder(d = 5.5, h = 3.7);
                translate([0, 0, 0.7]) cylinder(d = 2.6, h = 3.5);
            }
        }

        // Compact Power/Driver Strip Cradle (34 x 24 mm: AMS1117 + BC547 + 1N4007 + Caps)
        translate([PWR_CX - PWR_W/2 - 1.5, PWR_CY - PWR_H/2 - 1.5, WALL - 0.2]) {
            difference() {
                cube([PWR_W + 3.0, PWR_H + 3.0, 4.4]);
                translate([1.5, 1.5, 0.2]) cube([PWR_W + 0.3, PWR_H + 0.3, 4.8]);
                translate([-0.5, 5.0, 0.2]) cube([2.5, PWR_H - 10.0, 4.8]);
            }
        }

        // USB-C Female Breakout Cradle (bottom center, aligned with port cutout)
        translate([USBC_CX - USBC_W/2 - 1.5, WALL - 0.2, WALL - 0.2]) {
            difference() {
                cube([USBC_W + 3.0, USBC_H + 1.7, 4.0]);
                translate([1.5, -0.3, 0.2]) cube([USBC_W + 0.3, USBC_H + 0.5, 4.5]);
            }
        }
    }
}

// ============================================================================
// REALISTIC 3D INTERNAL HARDWARE MOCKUPS (FOR DESIGN & CONNECTION INSPECTION)
// ============================================================================
module internal_hardware(z_front_offset = 0) {
    // --- BACK-MOUNTED COMPONENTS (inside Part 2) ---

    // 1. ESP8266 NodeMCU V3 (31 x 58 mm)
    translate([MCU_CX - MCU_W/2, MCU_CY - MCU_H/2, WALL + MCU_STANDOFF]) {
        color("#1d4ed8") cube([MCU_W, MCU_H, 1.6]);
        color("#cbd5e1") translate([7.5, 30, 1.6]) cube([16, 20, 3.0]); // ESP-12E shield
        color("#94a3b8") translate([11.5, -0.5, 1.6]) cube([8, 5.5, 3.0]); // Micro-USB
        // Dual 15-pin headers
        color("#111827") translate([1.2, 6, 1.6]) cube([2.5, 44, 6.0]);
        color("#111827") translate([MCU_W - 3.7, 6, 1.6]) cube([2.5, 44, 6.0]);
    }

    // 2. 801S Vibration Sensor (32 x 20 mm)
    translate([VIB_CX - VIB_W/2, VIB_CY - VIB_H/2, WALL + 3.5]) {
        color("#2563eb") cube([VIB_W, VIB_H, 1.6]);
        color("#f59e0b") translate([20, 4, 1.6]) cube([9, 12, 8.0]);     // Gold 801S element
        color("#0284c7") translate([9, 6, 1.6])  cube([8, 8, 6.0]);      // Blue trimpot
        color("#fbbf24") translate([1, 5, 1.6])  cube([2.5, 10, 5.0]);   // 4-pin header
    }

    // 3. Compact Power/Driver Strip (34 x 24 mm): AMS1117 + BC547 + 1N4007 + 1000uF/100uF
    translate([PWR_CX - PWR_W/2, PWR_CY - PWR_H/2, WALL + 1.5]) {
        color("#b45309") cube([PWR_W, PWR_H, 1.6]);                      // Veroboard/Mini-strip
        color("#dc2626") translate([2, 11, 1.6]) cube([22, 11, 4.5]);    // AMS1117-3.3V module
        color("#0f172a") translate([28, 17, 1.6]) cylinder(d = 8.0, h = 11.0); // 1000uF 16V cap
        color("#1e293b") translate([28, 6,  1.6]) cylinder(d = 5.5, h = 8.5);  // 100uF cap
        color("#111827") translate([16, 4,  1.6]) cylinder(d = 4.6, h = 5.0);  // BC547 NPN
        color("#334155") translate([6,  4,  1.6]) cube([6.5, 2.8, 2.8]);       // 1N4007 diode
    }

    // 4. USB-C Female Breakout (21 x 12 mm)
    translate([USBC_CX - USBC_W/2, WALL + 0.5, WALL + 1.0]) {
        color("#0f766e") cube([USBC_W, USBC_H, 1.6]);
        color("#cbd5e1") translate([USBC_W/2 - 4.5, -1.0, 1.6]) cube([9.0, 7.2, 3.2]);
    }

    // --- FRONT-MOUNTED COMPONENTS (mounted inside Part 1, move with z_front_offset) ---

    // 5. ESP32-CAM (40.5 x 27.0 mm) + OV2640 Lens
    translate([CAM_CX - CAM_PCB_W/2, CAM_CY - CAM_PCB_H/2, CASE_D - WALL - 4.0 + z_front_offset]) {
        color("#1e293b") cube([CAM_PCB_W, CAM_PCB_H, 1.6]);
        color("#cbd5e1") translate([18, 5, -2.8]) cube([16, 17, 2.8]);   // ESP32-S shield
    }
    translate([CAM_LENS_X, CAM_LENS_Y, CASE_D - WALL - 2.4 + z_front_offset]) {
        color("#0f172a") cylinder(d = 7.6, h = 3.8);                     // OV2640 Lens barrel
        color("#38bdf8") translate([0, 0, 3.6]) cylinder(d = 4.0, h = 0.5);
    }
    translate([CAM_FLASH_X, CAM_FLASH_Y, CASE_D - WALL - 2.2 + z_front_offset])
        color("#fef08a") cylinder(d = 3.2, h = 2.0);                     // Flash LED

    // 6. HLK-LD2402 24GHz Radar (20 x 20 mm)
    translate([RADAR_CX - RADAR_W/2, RADAR_CY - RADAR_H/2, CASE_D - RF_THIN_WALL - 2.2 + z_front_offset]) {
        color("#15803d") cube([RADAR_W, RADAR_H, 1.4]);
        // Gold 24GHz planar patch antennas facing front
        for (ax = [3, 8.5, 14], ay = [5, 11.5])
            color("#f59e0b") translate([ax, ay, 1.4]) cube([3.6, 4.2, 0.3]);
    }

    // 7. 1.3" SH1106 I2C OLED (35.5 x 33.5 mm)
    translate([OLED_CX - OLED_PCB_W/2, OLED_CY - OLED_PCB_H/2, CASE_D - WALL - OLED_STANDOFF - 1.6 + z_front_offset]) {
        color("#1e3a8a") cube([OLED_PCB_W, OLED_PCB_H, 1.6]);
        color("#020617") translate([1.5, 7.5, 1.6]) cube([32.5, 18.5, 1.8]); // Glass panel
        color("#38bdf8") translate([2.5, 8.8, 3.3]) cube([30.5, 15.8, 0.3]); // Active blue screen
    }

    // 8. 5V Active Buzzer (Ø 12 x 9.5 mm)
    translate([BUZZ_CX, BUZZ_CY, CASE_D - WALL - BUZZ_D + z_front_offset])
        color("#111827") cylinder(d = 12.0, h = BUZZ_D);

    // 9. MF RC522 RFID Reader (60 x 40 mm)
    translate([RC522_CX - RC522_W/2, RC522_CY - RC522_H/2, CASE_D - RF_THIN_WALL - 2.2 + z_front_offset]) {
        color("#1d4ed8") cube([RC522_W, RC522_H, 1.6]);
        // Copper 13.56MHz spiral coil outline
        color("#93c5fd") translate([8, 4, 1.6])
            difference() {
                cube([40, 32, 0.3]);
                translate([4, 4, -0.1]) cube([32, 24, 0.5]);
            }
    }
}

// ============================================================================
// 3D COLOR-CODED CONNECTION WIRES (MATCHES rfid_security_wiring_diagram.html)
// ============================================================================
module connection_wires(z_front_offset = 0) {
    z_mcu   = WALL + MCU_STANDOFF + 7.5;
    z_pwr   = WALL + 8.5;
    z_mid   = PART2_D - 5.0 + z_front_offset * 0.45;
    z_front = CASE_D - WALL - 5.0 + z_front_offset;

    // 1. RED (+5V Main Rail): USB-C -> Power Strip -> NodeMCU VIN, ESP32-CAM 5V, Buzzer (+)
    wire_path([[USBC_CX - 3, USBC_CY + 4, WALL + 4], [PWR_CX - 10, PWR_CY - 8, z_pwr]], 1.6, "#ef4444");
    wire_path([[PWR_CX - 10, PWR_CY - 4, z_pwr], [MCU_CX + 12, MCU_CY - 22, z_mcu]], 1.4, "#ef4444");
    wire_path([[PWR_CX - 8,  PWR_CY + 6, z_pwr], [48, 92, z_mid], [CAM_CX + 12, CAM_CY - 10, z_front]], 1.4, "#ef4444");
    wire_path([[PWR_CX + 10, PWR_CY + 6, z_pwr], [BUZZ_CX + 3, BUZZ_CY - 3, z_front]], 1.2, "#ef4444");

    // 2. SLATE (Common GND Rail): USB-C -> Power Strip -> NodeMCU GND & ESP32-CAM GND
    wire_path([[USBC_CX + 3, USBC_CY + 4, WALL + 4], [PWR_CX - 4, PWR_CY - 8, z_pwr]], 1.6, "#64748b");
    wire_path([[PWR_CX - 4,  PWR_CY - 6, z_pwr], [MCU_CX + 12, MCU_CY - 18, z_mcu]], 1.4, "#64748b");
    wire_path([[PWR_CX - 2,  PWR_CY + 8, z_pwr], [52, 92, z_mid], [CAM_CX + 8, CAM_CY - 10, z_front]], 1.4, "#64748b");

    // 3. ORANGE (Clean +3.3V Rail from AMS1117 -> OLED, RC522, HLK-LD2402, 801S)
    wire_path([[PWR_CX - 12, PWR_CY + 6, z_pwr], [VIB_CX - 12, VIB_CY - 4, WALL + 8]], 1.2, "#f59e0b");
    wire_path([[PWR_CX - 12, PWR_CY + 6, z_pwr], [RC522_CX + 12, RC522_CY + 16, z_front]], 1.2, "#f59e0b");
    wire_path([[PWR_CX - 12, PWR_CY + 8, z_pwr], [OLED_CX + 4, OLED_CY - 14, z_front]], 1.2, "#f59e0b");
    wire_path([[PWR_CX + 4,  PWR_CY + 8, z_pwr], [RADAR_CX - 6, RADAR_CY - 8, z_front]], 1.2, "#f59e0b");

    // 4. BLUE & CYAN (OLED I2C: NodeMCU D1->SCL, D2->SDA)
    wire_path([[MCU_CX + 12, MCU_CY + 14, z_mcu], [38, 74, z_mid], [OLED_CX - 4, OLED_CY - 14, z_front]], 1.1, "#2563eb");
    wire_path([[MCU_CX + 12, MCU_CY + 10, z_mcu], [40, 72, z_mid], [OLED_CX + 0, OLED_CY - 14, z_front]], 1.1, "#06b6d4");

    // 5. INDIGO (MF RC522 SPI Bus: NodeMCU D3/D0/D5/D6/D7 -> RC522)
    for (i = [0 : 4]) {
        wire_path([
            [MCU_CX - 12, MCU_CY - 16 + i*4.5, z_mcu],
            [24 + i*3.5,  46,                  z_mid],
            [RC522_CX - 14 + i*4.5, RC522_CY + 16, z_front]
        ], 1.0, "#6366f1");
    }

    // 6. MAGENTA (801S Vibration AO -> NodeMCU A0)
    wire_path([[VIB_CX - 14, VIB_CY, WALL + 8], [MCU_CX - 12, MCU_CY + 18, z_mcu]], 1.2, "#d946ef");

    // 7. VIOLET (Board Trigger: NodeMCU D8 -> 1kOhm -> ESP32-CAM GPIO13)
    wire_path([[MCU_CX + 12, MCU_CY - 10, z_mcu], [44, 88, z_mid], [CAM_CX + 4, CAM_CY - 10, z_front]], 1.3, "#8b5cf6");

    // 8. GREEN & LIME (HLK-LD2402 Radar UART0 <-> ESP32-CAM U0R/U0T)
    wire_path([[CAM_CX + 18, CAM_CY - 4, z_front], [RADAR_CX - 2, RADAR_CY - 8, z_front]], 1.2, "#10b981");
    wire_path([[CAM_CX + 18, CAM_CY - 8, z_front], [RADAR_CX + 3, RADAR_CY - 8, z_front]], 1.2, "#84cc16");

    // 9. TEAL (5V Buzzer Driver: ESP32-CAM GPIO14 -> BC547 on Power Strip -> Buzzer -)
    wire_path([[CAM_CX + 16, CAM_CY - 10, z_front], [PWR_CX + 0, PWR_CY - 6, z_pwr]], 1.2, "#14b8a6");
    wire_path([[PWR_CX + 2,  PWR_CY - 6,  z_pwr],   [BUZZ_CX - 3, BUZZ_CY - 3, z_front]], 1.2, "#14b8a6");
}

// ============================================================================
// MAIN RENDER DISPATCHER
// ============================================================================
PART1_PRINT_Z = CASE_D + (LOGO_STYLE == "embossed" ? LOGO_RELIEF_MM : 0);

if (VIEW_MODE == "exploded") {
    // Part 2 (Back Chassis) at Z = 0
    color("#1e293b") part2_back_chassis();

    // Part 1 (Front Cover) lifted upward by EXPLODE_GAP
    translate([0, 0, EXPLODE_GAP])
        color("#0f172a") part1_front_cover();

    if (SHOW_INTERNALS) internal_hardware(EXPLODE_GAP);
    if (SHOW_WIRES)     connection_wires(EXPLODE_GAP);
}
else if (VIEW_MODE == "assembled") {
    if (GHOST_SHELL) {
        %color("#1e293b", 0.35) part2_back_chassis();
        %color("#0f172a", 0.35) part1_front_cover();
    } else {
        color("#1e293b") part2_back_chassis();
        color("#0f172a") part1_front_cover();
    }
    if (SHOW_INTERNALS) internal_hardware(0);
    if (SHOW_WIRES)     connection_wires(0);
}
else if (VIEW_MODE == "part1_front") {
    // Flip Part 1 face-down flat on the 3D-printer build plate (Z = 0)
    // With default LOGO_STYLE = "engraved", the entire front face sits 100% flat at Z = 0!
    translate([CASE_W, 0, PART1_PRINT_Z])
        rotate([0, 180, 0])
            part1_front_cover();
}
else if (VIEW_MODE == "part2_back") {
    // Part 2 rests flat back-down on build plate (Z = 0)
    part2_back_chassis();
}
else if (VIEW_MODE == "both_print") {
    // Both parts flat side-by-side ready to slice in one print job
    part2_back_chassis();
    translate([CASE_W + 12 + CASE_W, 0, PART1_PRINT_Z])
        rotate([0, 180, 0])
            part1_front_cover();
}
