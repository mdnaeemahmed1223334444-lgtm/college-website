"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { toBanglaDigits } from "@/lib/i18n/translations";

function isAdminPathname(pathname: string | null): boolean {
  return pathname === "/admin" || (pathname?.startsWith("/admin/") ?? false);
}

/**
 * Checks whether the user prefers reduced motion.
 */
function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/**
 * Smooth GPU-friendly number counting animation triggered when visible.
 * Reflects exact database values and immediately settles when reduced motion is enabled.
 */
export function AnimatedCounter({
  value,
  duration = 820,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
  localizeDigits = true,
}: {
  value: number;
  duration?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
  localizeDigits?: boolean;
}) {
  const { locale } = useLanguage();
  const pathname = usePathname();
  const shouldLocalize =
    localizeDigits && locale === "bn" && !isAdminPathname(pathname);
  const safeValue = Number.isFinite(value) ? value : 0;
  const [displayValue, setDisplayValue] = useState<number>(safeValue);
  const elRef = useRef<HTMLSpanElement | null>(null);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setDisplayValue(safeValue);
      return;
    }

    const node = elRef.current;
    if (!node) {
      setDisplayValue(safeValue);
      return;
    }

    let rafId = 0;

    const runAnimation = () => {
      if (hasAnimatedRef.current) {
        setDisplayValue(safeValue);
        return;
      }
      hasAnimatedRef.current = true;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        // Smooth easeOutExpo curve
        const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
        setDisplayValue(safeValue * eased);
        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          setDisplayValue(safeValue);
        }
      };

      setDisplayValue(0);
      rafId = requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver !== "undefined") {
      const observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            runAnimation();
            observer.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(node);
      return () => {
        observer.disconnect();
        if (rafId) cancelAnimationFrame(rafId);
      };
    } else {
      runAnimation();
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }
  }, [safeValue, duration]);

  const rawFormatted =
    decimals > 0 ? displayValue.toFixed(decimals) : String(Math.round(displayValue));
  const formatted = shouldLocalize ? toBanglaDigits(rawFormatted) : rawFormatted;
  const displayPrefix = shouldLocalize ? toBanglaDigits(prefix) : prefix;
  const displaySuffix = shouldLocalize ? toBanglaDigits(suffix) : suffix;

  return (
    <span ref={elRef} className={`tabular-nums ${className}`}>
      {displayPrefix}
      {formatted}
      {displaySuffix}
    </span>
  );
}

/**
 * Animated linear progress bar with optional threshold marker (e.g., 75% eligibility line).
 */
export function AnimatedProgressBar({
  percentage,
  barClassName = "bg-gradient-to-r from-[#101f32] via-blue-600 to-indigo-500",
  trackClassName = "bg-slate-100",
  heightClassName = "h-2.5",
  threshold,
  delayMs = 120,
}: {
  percentage: number;
  barClassName?: string;
  trackClassName?: string;
  heightClassName?: string;
  threshold?: number;
  delayMs?: number;
}) {
  const { locale } = useLanguage();
  const pathname = usePathname();
  const isBanglaNonAdmin = locale === "bn" && !isAdminPathname(pathname);
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0));
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setWidth(clamped);
      return;
    }
    const t = setTimeout(() => setWidth(clamped), delayMs);
    return () => clearTimeout(t);
  }, [clamped, delayMs]);

  return (
    <div className={`relative w-full rounded-full overflow-hidden ${trackClassName} ${heightClassName}`}>
      <div
        className={`h-full rounded-full transition-[width] duration-700 ease-out ${barClassName}`}
        style={{ width: `${width}%` }}
      />
      {typeof threshold === "number" && threshold > 0 && threshold < 100 && (
        <div
          title={
            isBanglaNonAdmin
              ? `${toBanglaDigits(threshold)}% আবশ্যক`
              : `${threshold}% requirement`
          }
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-0.5 bg-slate-900/35"
          style={{ left: `${threshold}%` }}
        />
      )}
    </div>
  );
}

/**
 * Animated SVG Circular Progress Ring with smooth stroke transition and centered counter.
 */
export function CircularProgressRing({
  percentage,
  size = 92,
  strokeWidth = 8,
  colorClass = "text-emerald-500",
  trackClass = "text-slate-200/80",
  label,
  sublabel,
  localizeDigits = true,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  colorClass?: string;
  trackClass?: string;
  label?: string;
  sublabel?: string;
  localizeDigits?: boolean;
}) {
  const { locale } = useLanguage();
  const pathname = usePathname();
  const shouldLocalize =
    localizeDigits && locale === "bn" && !isAdminPathname(pathname);
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percentage) ? percentage : 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const [animatedPct, setAnimatedPct] = useState(0);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setAnimatedPct(clamped);
      return;
    }
    const id = requestAnimationFrame(() => setAnimatedPct(clamped));
    return () => cancelAnimationFrame(id);
  }, [clamped]);

  const offset = circumference - (animatedPct / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className={trackClass}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`transition-[stroke-dashoffset] duration-1000 ease-out ${colorClass}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span className="text-base sm:text-lg font-black tracking-tight text-slate-900">
          {label != null ? (
            shouldLocalize ? (
              toBanglaDigits(label)
            ) : (
              label
            )
          ) : (
            <AnimatedCounter
              value={clamped}
              suffix="%"
              localizeDigits={localizeDigits}
            />
          )}
        </span>
        {sublabel && (
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 mt-1">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Staggered entrance container for cards and dashboard sections.
 */
export function StaggerReveal({
  delayMs = 0,
  className = "",
  children,
}: {
  delayMs?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
      className={`sp-enter ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * Reusable shimmer skeleton block for loading states.
 */
export function ShimmerSkeleton({ className = "h-4 w-full rounded-lg" }: { className?: string }) {
  return <div aria-hidden="true" className={`sp-shimmer ${className}`} />;
}
