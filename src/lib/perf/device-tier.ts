"use client";

import { useEffect, useState } from "react";

export interface DeviceAnimationTier {
  /** True when the device is likely to lag on heavy JS/clip-path/stagger animations */
  isLite: boolean;
  /** True once client hardware & preference checks have completed */
  checked: boolean;
}

let cachedLiteResult: boolean | null = null;

/**
 * Evaluates hardware concurrency, memory, Data Saver, reduced-motion preference,
 * and mobile coarse-pointer viewports to decide whether heavy animations should be skipped.
 */
export function detectLiteAnimationMode(): boolean {
  if (typeof window === "undefined") return false;
  if (cachedLiteResult !== null) return cachedLiteResult;

  try {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      cachedLiteResult = true;
      return true;
    }

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: {
        saveData?: boolean;
        effectiveType?: string;
      };
    };

    if (nav.connection?.saveData) {
      cachedLiteResult = true;
      return true;
    }

    const effType = nav.connection?.effectiveType;
    if (effType === "slow-2g" || effType === "2g") {
      cachedLiteResult = true;
      return true;
    }

    // Low RAM (<= 4 GB) or low CPU core count (<= 4 logical cores)
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4) {
      cachedLiteResult = true;
      return true;
    }

    if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4) {
      cachedLiteResult = true;
      return true;
    }

    // Touch phones/small viewports: clip-path scroll expand & multi-node staggers cause jank
    const isCoarseMobile =
      window.matchMedia?.("(pointer: coarse)").matches && window.innerWidth < 768;
    if (isCoarseMobile) {
      cachedLiteResult = true;
      return true;
    }
  } catch {
    // Safe fallback if browser APIs are restricted
  }

  cachedLiteResult = false;
  return false;
}

export function useDeviceAnimationTier(): DeviceAnimationTier {
  const [tier, setTier] = useState<DeviceAnimationTier>(() => {
    if (typeof window === "undefined") {
      return { isLite: false, checked: false };
    }
    return { isLite: detectLiteAnimationMode(), checked: true };
  });

  useEffect(() => {
    const lite = detectLiteAnimationMode();
    if (lite) {
      document.documentElement.classList.add("perf-lite");
    }
    setTier({ isLite: lite, checked: true });
  }, []);

  return tier;
}
