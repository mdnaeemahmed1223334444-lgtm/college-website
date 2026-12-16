"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { publicNav } from "@/config/navigation/public";
import type { BrandingSettings } from "@/features/website/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import {
  localizeCollegeName,
  localizeMotto,
  localizeNavTitle,
} from "@/lib/i18n/translations";
import LanguageSwitcher from "@/components/common/LanguageSwitcher";

interface NavNode {
  title: string;
  href: string;
  hidden?: boolean;
  children?: NavNode[];
}

type GlassTone = "dark" | "gold" | "light";

interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

const DARK_MEDIA_SELECTOR =
  ".scroll-expand__stage, .scroll-expand__frame, .scroll-expand__media, .hero, .hero-bg, .hero-overlay, .cta, .cta-overlay";

function parseRgba(color: string): RgbaColor | null {
  if (!color || color === "transparent") return null;
  // Supports both legacy rgb(r, g, b) / rgba(r, g, b, a) and CSS Color 4 rgb(r g b / a)
  const match = color.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i
  );
  if (!match) return null;
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  let a = 1;
  if (match[4] !== undefined) {
    a = match[4].endsWith("%") ? parseFloat(match[4]) / 100 : Number(match[4]);
  }
  if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
  return { r, g, b, a };
}

function extractGradientColor(bgImage: string): RgbaColor | null {
  if (!bgImage || bgImage === "none" || !bgImage.includes("gradient")) return null;
  const matches = bgImage.match(/rgba?\(\s*[\d.]+[^)]*\)/gi);
  if (!matches || matches.length === 0) return null;

  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumA = 0;
  let weightTotal = 0;
  let visibleStops = 0;

  for (const token of matches) {
    const parsed = parseRgba(token);
    if (!parsed || parsed.a < 0.05) continue;
    sumR += parsed.r * parsed.a;
    sumG += parsed.g * parsed.a;
    sumB += parsed.b * parsed.a;
    sumA += parsed.a;
    weightTotal += parsed.a;
    visibleStops++;
  }

  if (weightTotal <= 0 || visibleStops === 0) return null;

  return {
    r: sumR / weightTotal,
    g: sumG / weightTotal,
    b: sumB / weightTotal,
    a: Math.min(1, sumA / visibleStops),
  };
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (channel: number) => {
    const s = Math.max(0, Math.min(255, channel)) / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

interface SampleResult {
  r: number;
  g: number;
  b: number;
  hitPageContent: boolean;
}

function sampleColorAtPoint(
  x: number,
  y: number,
  headerEl: HTMLElement,
  styleCache?: Map<Element, CSSStyleDeclaration>
): SampleResult {
  if (typeof document.elementsFromPoint !== "function") {
    return { r: 16, g: 31, b: 50, hitPageContent: false };
  }

  const stack = document.elementsFromPoint(x, y);
  let accR = 0;
  let accG = 0;
  let accB = 0;
  let rem = 1;
  let hitPageContent = false;

  for (const el of stack) {
    if (el === headerEl || headerEl.contains(el)) continue;
    if (el.closest(".topbar, .scroll-progress, .back-top")) continue;

    const isRootContainer = el.tagName === "HTML" || el.tagName === "BODY";
    if (!isRootContainer) {
      hitPageContent = true;
    }

    if (el.matches(".gallery-item, .campus-feature")) {
      // Gallery cards use background: #000 purely as an unseen fallback behind object-cover photos;
      // skip it so scrolling across bright daytime photo grids doesn't strobe dark/light between rows.
      continue;
    }

    let style = styleCache?.get(el);
    if (!style) {
      style = window.getComputedStyle(el);
      styleCache?.set(el, style);
    }

    if (style.visibility === "hidden") continue;
    const opacity = parseFloat(style.opacity);
    if (Number.isNaN(opacity) || opacity < 0.05) continue;

    if (el.matches(DARK_MEDIA_SELECTOR)) {
      const a = Math.min(1, opacity);
      accR += 16 * a * rem;
      accG += 31 * a * rem;
      accB += 50 * a * rem;
      rem *= 1 - a;
      if (rem <= 0.04) break;
      continue;
    }

    if (el.tagName === "IMG" || el.tagName === "VIDEO") {
      // Non-hero content media (e.g. About / Gallery photos) blends lightly with its section bg
      // so bright/mixed photos inside light sections stay crisp with dark-ink crystal glass
      const a = 0.22 * opacity;
      accR += 135 * a * rem;
      accG += 140 * a * rem;
      accB += 148 * a * rem;
      rem *= 1 - a;
      if (rem <= 0.04) break;
      continue;
    }

    const gradColor = extractGradientColor(style.backgroundImage);
    if (gradColor && gradColor.a > 0.05) {
      const a = Math.min(1, gradColor.a * opacity);
      accR += gradColor.r * a * rem;
      accG += gradColor.g * a * rem;
      accB += gradColor.b * a * rem;
      rem *= 1 - a;
      if (rem <= 0.04) break;
    }

    const bgColor = parseRgba(style.backgroundColor);
    if (bgColor && bgColor.a > 0.02) {
      const a = Math.min(1, bgColor.a * opacity);
      accR += bgColor.r * a * rem;
      accG += bgColor.g * a * rem;
      accB += bgColor.b * a * rem;
      rem *= 1 - a;
      if (rem <= 0.04) break;
    }
  }

  // Composite remaining transparency over default site cream (#f7f5ef)
  if (rem > 0.001) {
    accR += 247 * rem;
    accG += 245 * rem;
    accB += 239 * rem;
  }

  return { r: accR, g: accG, b: accB, hitPageContent };
}

function classifyTone(r: number, g: number, b: number, prevTone: GlassTone): GlassTone {
  const lum = relativeLuminance(r, g, b);
  const isGold = r > 155 && g > 120 && r - b > 42 && lum >= 0.20 && lum <= 0.64;
  if (isGold) return "gold";
  if (lum < 0.20) return "dark";
  if (lum > 0.26) return "light";
  return prevTone === "gold" ? (lum < 0.23 ? "dark" : "light") : prevTone;
}

export default function PublicHeader({
  branding,
}: {
  branding?: Partial<BrandingSettings>;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const { locale, pick } = useLanguage();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [dismissedGroup, setDismissedGroup] = useState<string | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [glassTone, setGlassTone] = useState<GlassTone>(isHome ? "dark" : "light");

  const topbarRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);

  const currentToneRef = useRef<GlassTone>(isHome ? "dark" : "light");
  const currentScrolledRef = useRef<boolean>(false);
  const pointerActiveRef = useRef<boolean>(false);
  const pointerXRef = useRef<number>(50);
  const rafIdRef = useRef<number>(0);
  const lerpRafRef = useRef<number>(0);
  const lerpLastTimeRef = useRef<number>(0);
  const lastSampleTimeRef = useRef<number>(0);
  const settleTimerRef = useRef<number>(0);
  const cachedTopbarHRef = useRef<number>(39);
  const cachedBarHRef = useRef<number>(64);
  const lastWrittenTopbarHRef = useRef<number>(39);
  const reducedMotionRef = useRef<boolean>(false);
  const lastWrittenStyleRef = useRef<{ r: number; g: number; b: number; caustic: string }>({
    r: -1,
    g: -1,
    b: -1,
    caustic: "",
  });

  const defaultRgb = isHome ? { r: 16, g: 31, b: 50 } : { r: 247, g: 245, b: 239 };
  const targetTintRef = useRef(defaultRgb);
  const displayTintRef = useRef({ ...defaultRgb });
  const targetCausticRef = useRef(50);
  const displayCausticRef = useRef(50);

  const blurHeaderFocus = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && headerRef.current?.contains(active)) {
      active.blur();
    }
  }, []);

  const dismissDesktopDropdown = useCallback(
    (groupHref?: string) => {
      blurHeaderFocus();
      if (groupHref) {
        setDismissedGroup(groupHref);
      }
    },
    [blurHeaderFocus]
  );

  // Sync default tone, blur lingering dropdown focus, & close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
    setExpandedMenu(null);
    blurHeaderFocus();

    const defaultTone: GlassTone = isHome ? "dark" : "light";
    const initRgb = isHome ? { r: 16, g: 31, b: 50 } : { r: 247, g: 245, b: 239 };
    currentToneRef.current = defaultTone;
    setGlassTone(defaultTone);
    targetTintRef.current = { ...initRgb };
    displayTintRef.current = { ...initRgb };
    if (headerRef.current) {
      headerRef.current.style.setProperty("--lg-tint-r", `${initRgb.r}`);
      headerRef.current.style.setProperty("--lg-tint-g", `${initRgb.g}`);
      headerRef.current.style.setProperty("--lg-tint-b", `${initRgb.b}`);
      lastWrittenStyleRef.current.r = initRgb.r;
      lastWrittenStyleRef.current.g = initRgb.g;
      lastWrittenStyleRef.current.b = initRgb.b;
    }
  }, [pathname, isHome, blurHeaderFocus]);

  // Escape key dismisses keyboard-opened desktop dropdowns or mobile menu drawer
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (mobileOpen) {
        setMobileOpen(false);
      }
      blurHeaderFocus();
      // Also dismiss any currently hovered dropdown group
      const hoveredGroup = headerRef.current?.querySelector(".nav-group:hover");
      const href = hoveredGroup?.getAttribute("data-nav-href");
      if (href) {
        setDismissedGroup(href);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, blurHeaderFocus]);

  const flushTintToDom = useCallback(() => {
    const headerEl = headerRef.current;
    if (!headerEl) return;
    const d = displayTintRef.current;
    const rr = Math.round(d.r);
    const rg = Math.round(d.g);
    const rb = Math.round(d.b);
    const last = lastWrittenStyleRef.current;

    if (rr !== last.r || rg !== last.g || rb !== last.b) {
      headerEl.style.setProperty("--lg-tint-r", `${rr}`);
      headerEl.style.setProperty("--lg-tint-g", `${rg}`);
      headerEl.style.setProperty("--lg-tint-b", `${rb}`);
      last.r = rr;
      last.g = rg;
      last.b = rb;
    }

    // Scope --lg-caustic-x strictly to .site-header__glass so updating the sheen
    // never invalidates styles on nav links, dropdowns, or brand children.
    const glassEl = glassRef.current;
    if (glassEl) {
      const causticStr = `${(Math.round(displayCausticRef.current * 2) / 2).toFixed(1)}%`;
      if (causticStr !== last.caustic) {
        glassEl.style.setProperty("--lg-caustic-x", causticStr);
        last.caustic = causticStr;
      }
    }
  }, []);

  const kickFluidLerp = useCallback(
    (immediate = false) => {
      if (immediate || reducedMotionRef.current) {
        if (lerpRafRef.current) {
          window.cancelAnimationFrame(lerpRafRef.current);
          lerpRafRef.current = 0;
        }
        displayTintRef.current = { ...targetTintRef.current };
        displayCausticRef.current = targetCausticRef.current;
        flushTintToDom();
        return;
      }

      if (lerpRafRef.current) return;
      lerpLastTimeRef.current = performance.now();

      const step = (now: number) => {
        const cur = displayTintRef.current;
        const tgt = targetTintRef.current;
        const dt = Math.min(50, Math.max(1, now - lerpLastTimeRef.current));
        lerpLastTimeRef.current = now;
        const factor = dt / 16.667;
        const alphaTint = 1 - Math.pow(1 - 0.24, factor);
        const alphaCaustic = 1 - Math.pow(1 - 0.22, factor);

        cur.r += (tgt.r - cur.r) * alphaTint;
        cur.g += (tgt.g - cur.g) * alphaTint;
        cur.b += (tgt.b - cur.b) * alphaTint;
        displayCausticRef.current +=
          (targetCausticRef.current - displayCausticRef.current) * alphaCaustic;

        const done =
          Math.abs(tgt.r - cur.r) < 0.6 &&
          Math.abs(tgt.g - cur.g) < 0.6 &&
          Math.abs(tgt.b - cur.b) < 0.6 &&
          Math.abs(targetCausticRef.current - displayCausticRef.current) < 0.35;

        if (done) {
          cur.r = tgt.r;
          cur.g = tgt.g;
          cur.b = tgt.b;
          displayCausticRef.current = targetCausticRef.current;
          flushTintToDom();
          lerpRafRef.current = 0;
          return;
        }

        flushTintToDom();
        lerpRafRef.current = window.requestAnimationFrame(step);
      };

      lerpRafRef.current = window.requestAnimationFrame(step);
    },
    [flushTintToDom]
  );

  const measureHeaderDims = useCallback(() => {
    const headerEl = headerRef.current;
    const topbarH = topbarRef.current?.offsetHeight || 39;
    const barH = barRef.current?.offsetHeight || 64;
    cachedTopbarHRef.current = topbarH;
    cachedBarHRef.current = barH;
    const roundedTopbarH = Math.round(topbarH);
    if (headerEl && roundedTopbarH !== lastWrittenTopbarHRef.current) {
      headerEl.style.setProperty("--topbar-height", `${roundedTopbarH}px`);
      lastWrittenTopbarHRef.current = roundedTopbarH;
    }
  }, []);

  const applyLiquidGlassMetrics = useCallback(
    (immediate = false, forceSample = false) => {
      const headerEl = headerRef.current;
      if (!headerEl) return;

      const topbarH = cachedTopbarHRef.current || 39;
      const barH = cachedBarHRef.current || 64;
      const scrollY = window.scrollY || 0;
      const topbarBottom = Math.max(0, topbarH - scrollY);
      const nextScrolled = isHome ? scrollY >= Math.max(1, topbarH - 1) : scrollY > 8;
      const scrolledChanged = nextScrolled !== currentScrolledRef.current;

      // Apply DOM positioning class immediately in the same frame so fast scrolls never lag or sample behind .topbar
      if (scrolledChanged) {
        currentScrolledRef.current = nextScrolled;
        headerEl.classList.toggle("scrolled", nextScrolled);
        headerEl.dataset.scrolled = nextScrolled ? "true" : "false";
        setIsScrolled(nextScrolled);
      }

      const scrollCaustic = 50 + Math.sin(scrollY * 0.0045) * 34;
      const causticX = pointerActiveRef.current
        ? scrollCaustic * 0.3 + pointerXRef.current * 0.7
        : scrollCaustic;
      targetCausticRef.current = causticX;

      const now = performance.now();
      const shouldSampleNow =
        immediate ||
        forceSample ||
        scrolledChanged ||
        scrollY <= 2 ||
        now - lastSampleTimeRef.current >= 95;

      if (!shouldSampleNow) {
        kickFluidLerp(false);
        if (settleTimerRef.current) {
          window.clearTimeout(settleTimerRef.current);
        }
        settleTimerRef.current = window.setTimeout(() => {
          settleTimerRef.current = 0;
          applyLiquidGlassMetrics(false, true);
        }, 110);
        return;
      }

      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = 0;
      }
      lastSampleTimeRef.current = now;

      const viewportW = window.innerWidth;
      const viewportH = window.innerHeight;
      if (barH <= 0 || viewportW <= 0) return;

      // Compute target vertical center without forcing a synchronous getBoundingClientRect() reflow
      const expectedHeaderTop = isHome
        ? nextScrolled
          ? 0
          : topbarBottom
        : topbarBottom;

      const sampleBandY = Math.max(
        topbarBottom + 4,
        Math.min(viewportH - 4, expectedHeaderTop + barH * 0.5)
      );

      const contentWidth = Math.min(viewportW, 1280);
      const leftEdge = (viewportW - contentWidth) / 2;
      const sampleFractions =
        viewportW < 768 ? [0.2, 0.5, 0.8] : [0.12, 0.31, 0.5, 0.69, 0.88];

      const sampleRow = (yCoord: number) => {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let contentHits = 0;
        const styleCache = new Map<Element, CSSStyleDeclaration>();
        for (const frac of sampleFractions) {
          const sampleX = Math.max(
            2,
            Math.min(viewportW - 2, leftEdge + contentWidth * frac)
          );
          const sampled = sampleColorAtPoint(sampleX, yCoord, headerEl, styleCache);
          sumR += sampled.r;
          sumG += sampled.g;
          sumB += sampled.b;
          if (sampled.hitPageContent) contentHits++;
        }
        return {
          r: Math.round(sumR / sampleFractions.length),
          g: Math.round(sumG / sampleFractions.length),
          b: Math.round(sumB / sampleFractions.length),
          contentHits,
        };
      };

      let result = sampleRow(sampleBandY);

      // On inner pages at scrollY ≈ 0 (sticky header resting above <main>), peek right below the bar
      // so full-bleed dark pages (e.g. /showcase) get matching dark glass immediately at the top.
      if (!isHome && result.contentHits === 0) {
        const peekY = Math.min(viewportH - 4, expectedHeaderTop + barH + 14);
        const peeked = sampleRow(peekY);
        const minPeekHits = Math.ceil(sampleFractions.length * 0.6);
        if (peeked.contentHits >= minPeekHits) {
          result = peeked;
        }
      }

      targetTintRef.current = { r: result.r, g: result.g, b: result.b };
      kickFluidLerp(immediate);

      const nextTone = classifyTone(result.r, result.g, result.b, currentToneRef.current);
      if (nextTone !== currentToneRef.current) {
        currentToneRef.current = nextTone;
        setGlassTone(nextTone);
      }
    },
    [isHome, kickFluidLerp]
  );

  useEffect(() => {
    const mq =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    reducedMotionRef.current = Boolean(mq?.matches);
    const onMqChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
    };
    mq?.addEventListener?.("change", onMqChange);

    const scheduleSync = () => {
      if (rafIdRef.current) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = 0;
        applyLiquidGlassMetrics(false, false);
      });
    };

    const handleResize = () => {
      measureHeaderDims();
      if (rafIdRef.current) return;
      rafIdRef.current = window.requestAnimationFrame(() => {
        rafIdRef.current = 0;
        applyLiquidGlassMetrics(false, true);
      });
    };

    measureHeaderDims();
    applyLiquidGlassMetrics(true, true);
    const initialRaf = window.requestAnimationFrame(() => {
      measureHeaderDims();
      applyLiquidGlassMetrics(true, true);
    });
    const timers = [100, 320, 700].map((delay) =>
      window.setTimeout(() => {
        measureHeaderDims();
        applyLiquidGlassMetrics(false, true);
      }, delay)
    );

    let dimsObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      dimsObserver = new ResizeObserver(() => {
        measureHeaderDims();
        scheduleSync();
      });
      if (topbarRef.current) dimsObserver.observe(topbarRef.current);
      if (barRef.current) dimsObserver.observe(barRef.current);
    }

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      mq?.removeEventListener?.("change", onMqChange);
      window.cancelAnimationFrame(initialRaf);
      if (rafIdRef.current) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = 0;
      }
      if (lerpRafRef.current) {
        window.cancelAnimationFrame(lerpRafRef.current);
        lerpRafRef.current = 0;
      }
      if (settleTimerRef.current) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = 0;
      }
      timers.forEach((t) => window.clearTimeout(t));
      dimsObserver?.disconnect();
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", handleResize);
    };
  }, [applyLiquidGlassMetrics, measureHeaderDims, pathname, locale]);

  const handleHeaderPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const barEl = barRef.current;
    if (!barEl) return;
    const rect = barEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
    pointerActiveRef.current = true;
    pointerXRef.current = pct;
    const scrollCaustic = 50 + Math.sin((window.scrollY || 0) * 0.0045) * 34;
    targetCausticRef.current = scrollCaustic * 0.25 + pct * 0.75;
    kickFluidLerp(false);
  };

  const handleHeaderPointerLeave = () => {
    pointerActiveRef.current = false;
    targetCausticRef.current = 50 + Math.sin((window.scrollY || 0) * 0.0045) * 34;
    kickFluidLerp(false);
  };

  const rawCollegeName = branding?.collegeName || "Hedayet Rashida Memorial Degree College";
  const collegeName = localizeCollegeName(locale, rawCollegeName);
  const shortName = branding?.shortName || "HRMDC";
  const logoUrl = branding?.logoUrl;
  const motto = localizeMotto(locale, branding?.motto);
  const initialLetter = (shortName || rawCollegeName || "H").charAt(0).toUpperCase();

  const nav = (publicNav as NavNode[]).filter((n) => !n.hidden);

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      {/* ─── TOP BAR ─── */}
      <div ref={topbarRef} className="topbar">
        <div className="max-w-7xl mx-auto px-4 flex items-center justify-between gap-2">
          <span className="font-medium text-xs truncate">
            {pick(`Welcome to ${collegeName}`, `${collegeName}-এ স্বাগতম`)}
          </span>
          <div className="hidden md:flex items-center gap-3 shrink-0">
            <span
              className={`text-[#c5a46d] font-semibold text-xs truncate max-w-[360px] ${
                locale === "bn" ? "tracking-normal" : "tracking-wide"
              }`}
            >
              {motto}
            </span>
            <div className="hidden lg:block">
              <LanguageSwitcher variant="topbar" />
            </div>
          </div>
        </div>
      </div>

      {/* ─── MAIN HEADER (NO backdrop-filter on <header> itself so nested dropdown blur NEVER breaks!) ─── */}
      <header
        ref={headerRef}
        data-glass-tone={glassTone}
        data-scrolled={isScrolled ? "true" : "false"}
        onPointerMove={handleHeaderPointerMove}
        onPointerLeave={handleHeaderPointerLeave}
        className={`site-header ${!isHome ? "site-header--inner" : ""} ${
          isScrolled ? "scrolled" : ""
        }`}
      >
        <div ref={barRef} className="site-header__bar">
          {/* Dedicated SIBLING Liquid Glass optical layer — never an ancestor of nav dropdowns */}
          <div ref={glassRef} className="site-header__glass" aria-hidden="true">
            <div className="site-header__caustic" />
            <div className="site-header__rim" />
          </div>

          <div className="relative z-10 max-w-7xl mx-auto px-4 py-3 sm:py-3.5 flex items-center justify-between gap-3 xl:gap-5">
            {/* Logo with uploaded image or rotating gold symbol */}
            <Link
              href="/"
              onClick={() => {
                setMobileOpen(false);
                dismissDesktopDropdown();
              }}
              className="logo flex items-center gap-2.5 xl:gap-3 group min-w-0 shrink"
            >
              {logoUrl ? (
                <div className="site-header__logo-ring h-10 w-10 sm:h-11 sm:w-11 xl:h-12 xl:w-12 rounded-full overflow-hidden flex items-center justify-center p-0.5 shrink-0 transition-all duration-300 group-hover:scale-105 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoUrl}
                    alt={collegeName}
                    className="h-full w-full object-cover rounded-full"
                  />
                </div>
              ) : (
                <div className="logo-symbol shrink-0">
                  <span>{initialLetter}</span>
                </div>
              )}
              <div className="logo-text min-w-0">
                <strong
                  className={`site-header__brand-title font-serif font-medium tracking-tight block leading-snug max-w-[200px] sm:max-w-[290px] lg:max-w-[215px] xl:max-w-[290px] ${
                    locale === "bn"
                      ? "text-[15px] sm:text-lg lg:text-[15px] xl:text-[18px]"
                      : "text-base sm:text-xl lg:text-[16px] xl:text-xl"
                  }`}
                >
                  {collegeName}
                </strong>
                <small
                  className={`site-header__brand-motto block font-semibold truncate max-w-[200px] sm:max-w-[290px] lg:max-w-[215px] xl:max-w-[290px] ${
                    locale === "bn"
                      ? "text-[10px] tracking-normal normal-case"
                      : "text-[9px] tracking-[1.8px] uppercase"
                  }`}
                >
                  {shortName && shortName !== collegeName ? `${shortName} • ` : ""}
                  {motto}
                </small>
              </div>
            </Link>

            {/* Desktop Nav Links */}
            <nav
              aria-label={pick("Main navigation", "প্রধান নেভিগেশন")}
              className="hidden lg:flex items-center gap-3 xl:gap-5 shrink-0"
            >
              {nav.map((item, idx) => {
                const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                  allowAdminLinkLabel: true,
                });
                const active = isNavActive(item.href);
                const alignRight = idx >= nav.length - 2;
                const isDismissed = dismissedGroup === item.href;
                return (
                  <div
                    key={item.href}
                    data-nav-href={item.href}
                    onMouseEnter={() => {
                      if (dismissedGroup && dismissedGroup !== item.href) {
                        setDismissedGroup(null);
                      }
                    }}
                    onMouseLeave={() => {
                      if (dismissedGroup === item.href) {
                        setDismissedGroup(null);
                      }
                    }}
                    className={`nav-group relative group shrink-0 ${
                      isDismissed ? "nav-group--dismissed" : ""
                    }`}
                  >
                    <Link
                      href={item.href}
                      onFocus={() => {
                        if (dismissedGroup === item.href) setDismissedGroup(null);
                      }}
                      onClick={() => dismissDesktopDropdown(item.href)}
                      className={`nav-link-item inline-flex items-center gap-1 py-2 whitespace-nowrap shrink-0 !text-[12px] xl:!text-[13px] ${
                        active ? "nav-link-item--active" : ""
                      }`}
                    >
                      <span>{itemTitle}</span>
                      {item.children && item.children.length > 0 && (
                        <span
                          aria-hidden="true"
                          className="text-[10px] opacity-75 transition-transform duration-200 group-hover:rotate-180"
                        >
                          ▾
                        </span>
                      )}
                    </Link>

                    {item.children && item.children.length > 0 && (
                      <div
                        className={`nav-dropdown-bridge absolute ${
                          alignRight ? "right-0" : "left-0"
                        } top-full pt-2.5 z-50`}
                      >
                        <div
                          className={`nav-liquid-dropdown ${
                            locale === "bn" ? "min-w-[280px]" : "min-w-[255px]"
                          } w-max max-w-[330px] rounded-2xl py-2 overflow-hidden`}
                        >
                          {item.children.map((child) => {
                            const childTitle = localizeNavTitle(child.href, child.title, locale, {
                              allowAdminLinkLabel: true,
                            });
                            const isChildExact = pathname === child.href;
                            const isChildBranch =
                              !isChildExact &&
                              Boolean(child.children?.some((sub) => pathname === sub.href));
                            return (
                              <div key={child.href} className="relative z-10">
                                <Link
                                  href={child.href}
                                  prefetch={false}
                                  onClick={() => dismissDesktopDropdown(item.href)}
                                  className={`nav-dropdown-link block px-4 py-2 text-[13px] leading-snug whitespace-nowrap border-l-2 transition-colors ${
                                    isChildExact
                                      ? "nav-dropdown-link--exact font-semibold"
                                      : isChildBranch
                                      ? "nav-dropdown-link--branch font-semibold"
                                      : "border-transparent font-medium"
                                  }`}
                                >
                                  {childTitle}
                                </Link>
                                {child.children && child.children.length > 0 && (
                                  <div className="nav-dropdown-subgroup ml-4 mr-2.5 my-1 pl-2.5 border-l space-y-0.5">
                                    {child.children.map((sub) => {
                                      const isSubActive = pathname === sub.href;
                                      return (
                                        <Link
                                          key={sub.href}
                                          href={sub.href}
                                          prefetch={false}
                                          onClick={() => dismissDesktopDropdown(item.href)}
                                          className={`nav-dropdown-sublink flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] leading-snug whitespace-nowrap transition-colors ${
                                            isSubActive
                                              ? "nav-dropdown-sublink--active font-semibold"
                                              : ""
                                          }`}
                                        >
                                          <span
                                            className="nav-dropdown-arrow text-[11px]"
                                            aria-hidden="true"
                                          >
                                            ↳
                                          </span>
                                          <span>{localizeNavTitle(sub.href, sub.title, locale)}</span>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <Link
                href="/admission/apply"
                onClick={() => dismissDesktopDropdown()}
                className={`nav-apply whitespace-nowrap shrink-0 !px-3.5 xl:!px-5 !py-2.5 ${
                  locale === "bn" ? "!text-[12px] !tracking-normal" : ""
                }`}
              >
                {pick("ADMISSIONS ↗", "ভর্তি ↗")}
              </Link>
            </nav>

            {/* Mobile Controls (Language + Menu Button) */}
            <div className="lg:hidden flex items-center gap-2 shrink-0">
              <div className="site-header__lang-wrap">
                <LanguageSwitcher variant="header" />
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(!mobileOpen)}
                className="site-header__mobile-toggle text-2xl p-2 focus:outline-none transition-transform active:scale-90"
                aria-label={pick("Toggle navigation", "নেভিগেশন মেনু খুলুন বা বন্ধ করুন")}
                aria-expanded={mobileOpen}
              >
                {mobileOpen ? "✕" : "☰"}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Dropdown Menu (sibling of .site-header__bar so its own liquid glass blur works!) */}
        {mobileOpen && (
          <div className="site-header__mobile-drawer lg:hidden px-4 py-5 max-h-[calc(100vh-105px)] overflow-y-auto">
            {/* Mobile Header Brand Banner */}
            <div className="site-header__mobile-brand flex items-center gap-3 pb-3 mb-3 border-b">
              {logoUrl ? (
                <div className="site-header__logo-ring h-10 w-10 rounded-full overflow-hidden flex items-center justify-center p-0.5 shrink-0 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt={collegeName} className="h-full w-full object-cover rounded-full" />
                </div>
              ) : (
                <div className="logo-symbol shrink-0 !w-8 !h-8 !text-sm">
                  <span>{initialLetter}</span>
                </div>
              )}
              <div className="min-w-0">
                <strong className="site-header__brand-title text-sm font-serif block truncate">
                  {collegeName}
                </strong>
                <small className="site-header__brand-motto text-[10px] tracking-wider uppercase block truncate">
                  {shortName}
                </small>
              </div>
            </div>

            <div className="flex flex-col space-y-1">
              {nav.map((item) => {
                const itemTitle = localizeNavTitle(item.href, item.title, locale, {
                  allowAdminLinkLabel: true,
                });
                const isExpanded = expandedMenu === item.href;
                const active = isNavActive(item.href);
                return (
                  <div key={item.href} className="site-header__mobile-row border-b pb-1">
                    {item.children && item.children.length > 0 ? (
                      <div>
                        <button
                          type="button"
                          onClick={() => setExpandedMenu(isExpanded ? null : item.href)}
                          aria-expanded={isExpanded}
                          className={`site-header__mobile-link w-full flex items-center justify-between py-2.5 text-sm font-semibold transition-colors ${
                            active ? "site-header__mobile-link--active" : ""
                          }`}
                        >
                          <span>{itemTitle}</span>
                          <span className="site-header__mobile-plus text-xs font-bold px-1">
                            {isExpanded ? "−" : "+"}
                          </span>
                        </button>

                        {isExpanded && (
                          <div className="site-header__mobile-subbox pl-3 pr-2 pb-2.5 pt-1.5 space-y-1 rounded-xl mb-1.5">
                            {item.children.map((child) => {
                              const isChildExact = pathname === child.href;
                              return (
                                <div key={child.href}>
                                  <Link
                                    href={child.href}
                                    prefetch={false}
                                    onClick={() => setMobileOpen(false)}
                                    className={`nav-dropdown-link block rounded-md px-2.5 py-1.5 text-[13px] leading-snug transition-colors ${
                                      isChildExact ? "nav-dropdown-link--exact font-semibold" : ""
                                    }`}
                                  >
                                    {localizeNavTitle(child.href, child.title, locale, {
                                      allowAdminLinkLabel: true,
                                    })}
                                  </Link>

                                  {child.children && child.children.length > 0 && (
                                    <div className="nav-dropdown-subgroup ml-3.5 mt-0.5 mb-1.5 pl-2.5 border-l space-y-0.5">
                                      {child.children.map((sub) => {
                                        const isSubActive = pathname === sub.href;
                                        return (
                                          <Link
                                            key={sub.href}
                                            href={sub.href}
                                            prefetch={false}
                                            onClick={() => setMobileOpen(false)}
                                            className={`nav-dropdown-sublink flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs leading-snug transition-colors ${
                                              isSubActive
                                                ? "nav-dropdown-sublink--active font-semibold"
                                                : ""
                                            }`}
                                          >
                                            <span
                                              className="nav-dropdown-arrow text-[11px]"
                                              aria-hidden="true"
                                            >
                                              ↳
                                            </span>
                                            <span>{localizeNavTitle(sub.href, sub.title, locale)}</span>
                                          </Link>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={`site-header__mobile-link block py-2.5 text-sm font-semibold transition-colors ${
                          active ? "site-header__mobile-link--active" : ""
                        }`}
                      >
                        {itemTitle}
                      </Link>
                    )}
                  </div>
                );
              })}

              <div className="pt-4 flex flex-col gap-2">
                <Link
                  href="/admission/apply"
                  onClick={() => setMobileOpen(false)}
                  className={`nav-apply text-center py-3 w-full ${
                    locale === "bn" ? "!text-xs !tracking-normal" : ""
                  }`}
                >
                  {pick("ADMISSIONS ↗", "অনলাইন ভর্তি ↗")}
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={`site-header__mobile-login btn btn-outline text-center py-2.5 text-xs ${
                    locale === "bn" ? "!tracking-normal !normal-case" : ""
                  }`}
                >
                  {pick("PORTAL LOGIN", "পোর্টাল লগইন")}
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
