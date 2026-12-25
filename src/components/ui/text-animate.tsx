"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDeviceAnimationTier } from "@/lib/perf/device-tier";

export type AnimationType =
  | "fadeIn"
  | "fadeInUp"
  | "popIn"
  | "shiftInUp"
  | "rollIn"
  | "whipIn"
  | "whipInUp"
  | "calmInUp";

export interface TextAnimateProps {
  text: string;
  type?: AnimationType;
  className?: string;
  /** Optional delay (in seconds) before the stagger starts */
  delay?: number;
  /** Optional duration (in seconds) override */
  duration?: number;
  /**
   * "auto" animates word-by-word (and short Latin words <= 12 chars optionally by character)
   * while keeping Bangla/Indic scripts in word mode so conjuncts & vowel signs never break.
   */
  splitBy?: "auto" | "character" | "word";
  /** Trigger immediately on mount instead of waiting for viewport intersection */
  immediate?: boolean;
  /** Render wrapper tag (defaults to "span" so parent h1/h2/p styles & CSS selectors stay intact) */
  as?: "span" | "div" | "p" | "h1" | "h2" | "h3";
}

const BANGLA_OR_INDIC_REGEX = /[\u0900-\u0DFF]/;
const MASKED_TYPES = new Set<AnimationType>(["shiftInUp", "whipInUp", "calmInUp"]);

function getHiddenTransform(type: AnimationType): string {
  switch (type) {
    case "fadeIn":
      return "translate3d(0, 0, 0)";
    case "fadeInUp":
      return "translate3d(0, 14px, 0)";
    case "popIn":
      return "translate3d(0, 8px, 0) scale(0.9)";
    case "shiftInUp":
      return "translate3d(0, 100%, 0)";
    case "rollIn":
      return "translate3d(0, 10px, 0)";
    case "whipIn":
      return "translate3d(-8px, 8px, 0) rotate(-3deg)";
    case "whipInUp":
    case "calmInUp":
    default:
      return "translate3d(0, 105%, 0)";
  }
}

export default function TextAnimate({
  text,
  type = "calmInUp",
  className = "",
  delay = 0,
  duration,
  splitBy = "auto",
  immediate = false,
  as = "span",
}: TextAnimateProps) {
  const Tag = as;
  const ref = useRef<HTMLElement | null>(null);
  const { isLite, checked } = useDeviceAnimationTier();
  const [visible, setVisible] = useState<boolean>(immediate);

  useEffect(() => {
    if (isLite || immediate) {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.08) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px 60px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [immediate, isLite, text]);

  const useCharMode = useMemo(() => {
    if (isLite || type === "fadeIn") return false;
    if (BANGLA_OR_INDIC_REGEX.test(text)) return false;
    if (splitBy === "character") return text.length <= 24;
    if (splitBy === "word") return false;
    // Keep DOM lightweight: only split very short English strings into characters
    return text.length <= 12;
  }, [isLite, splitBy, text, type]);

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text]);

  // Low-power devices & reduced-motion: zero animation overhead
  if (checked && isLite) {
    return <Tag className={className}>{text}</Tag>;
  }

  const effDuration = Math.round((duration ?? (type === "fadeIn" ? 0.5 : 0.45)) * 1000);
  const baseDelayMs = Math.round(delay * 1000);
  const easing = "cubic-bezier(0.22, 1, 0.36, 1)";
  const hiddenTransform = getHiddenTransform(type);
  const isMasked = MASKED_TYPES.has(type);

  // Single-node smooth fadeIn (zero extra spans)
  if (type === "fadeIn") {
    return (
      <Tag
        ref={ref as React.Ref<never>}
        className={className}
        style={{
          display: as === "span" ? "inline-block" : undefined,
          opacity: visible ? 1 : 0,
          transition: `opacity ${effDuration}ms ease-out ${baseDelayMs}ms`,
        }}
      >
        {text}
      </Tag>
    );
  }

  let runningIdx = 0;

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={className}
      aria-label={text}
    >
      {words.map((word, wIdx) => {
        if (!useCharMode) {
          const itemDelay = baseDelayMs + runningIdx * 36;
          runningIdx++;
          return (
            <React.Fragment key={`${word}-${wIdx}`}>
              <span
                aria-hidden="true"
                className={
                  isMasked
                    ? "inline-block overflow-hidden align-bottom py-[0.12em] -my-[0.12em]"
                    : "inline-block"
                }
              >
                <span
                  className="inline-block"
                  style={{
                    opacity: visible ? 1 : 0.001,
                    transform: visible ? "translate3d(0, 0, 0) scale(1)" : hiddenTransform,
                    transition: `opacity ${effDuration}ms ${easing} ${itemDelay}ms, transform ${effDuration}ms ${easing} ${itemDelay}ms`,
                  }}
                >
                  {word}
                </span>
              </span>
              {wIdx < words.length - 1 ? " " : null}
            </React.Fragment>
          );
        }

        return (
          <React.Fragment key={`${word}-${wIdx}`}>
            <span
              aria-hidden="true"
              className={
                isMasked
                  ? "inline-block whitespace-nowrap overflow-hidden align-bottom py-[0.12em] -my-[0.12em]"
                  : "inline-block whitespace-nowrap"
              }
            >
              {Array.from(word).map((char, cIdx) => {
                const itemDelay = baseDelayMs + runningIdx * 22;
                runningIdx++;
                return (
                  <span
                    key={`${wIdx}-${cIdx}`}
                    className="inline-block"
                    style={{
                      opacity: visible ? 1 : 0.001,
                      transform: visible ? "translate3d(0, 0, 0) scale(1)" : hiddenTransform,
                      transition: `opacity ${effDuration}ms ${easing} ${itemDelay}ms, transform ${effDuration}ms ${easing} ${itemDelay}ms`,
                    }}
                  >
                    {char}
                  </span>
                );
              })}
            </span>
            {wIdx < words.length - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </Tag>
  );
}
