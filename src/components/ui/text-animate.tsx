"use client";

import React, { useMemo, useRef } from "react";
import { motion, useInView, useReducedMotion, type Variants } from "motion/react";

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
  /** Optional duration multiplier or override */
  duration?: number;
  /**
   * "auto" animates character-by-character for Latin/English text
   * and word-by-word for complex scripts like Bangla so conjuncts & vowel signs never break.
   */
  splitBy?: "auto" | "character" | "word";
  /** Trigger immediately on mount instead of waiting for viewport intersection */
  immediate?: boolean;
  /** Render wrapper tag (defaults to "span" so parent h1/h2/p styles & CSS selectors stay intact) */
  as?: "span" | "div" | "p" | "h1" | "h2" | "h3";
}

const BANGLA_OR_INDIC_REGEX = /[\u0900-\u0DFF]/;

const MASKED_TYPES = new Set<AnimationType>(["shiftInUp", "whipInUp", "calmInUp"]);

function getVariants(
  type: AnimationType,
  isWordMode: boolean,
  delay: number,
  durationOverride?: number
): { container: Variants; child: Variants } {
  // Slightly wider stagger for word-mode (Bangla) so the cadence feels just as rhythmic as letter-mode
  const staggerFactor = isWordMode ? 2.4 : 1;

  switch (type) {
    case "fadeIn":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.028 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              duration: durationOverride ?? 0.45,
              ease: "easeOut",
            },
          },
        },
      };

    case "fadeInUp":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.028 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { opacity: 0, y: 18 },
          visible: {
            opacity: 1,
            y: 0,
            transition: {
              duration: durationOverride ?? 0.48,
              ease: [0.22, 1, 0.36, 1],
            },
          },
        },
      };

    case "popIn":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.025 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { opacity: 0, scale: 0.65, y: 10 },
          visible: {
            opacity: 1,
            scale: 1,
            y: 0,
            transition: {
              type: "spring",
              damping: 14,
              stiffness: 260,
            },
          },
        },
      };

    case "shiftInUp":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.024 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { y: "105%", opacity: 0.001 },
          visible: {
            y: "0%",
            opacity: 1,
            transition: {
              duration: durationOverride ?? 0.52,
              ease: [0.22, 1, 0.36, 1],
            },
          },
        },
      };

    case "rollIn":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.032 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { opacity: 0, y: "0.35em", rotateX: -75 },
          visible: {
            opacity: 1,
            y: "0em",
            rotateX: 0,
            transition: {
              duration: durationOverride ?? 0.55,
              ease: [0.2, 0.65, 0.3, 0.9],
            },
          },
        },
      };

    case "whipIn":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.022 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { opacity: 0, y: "0.45em", x: "-0.2em", rotate: -6 },
          visible: {
            opacity: 1,
            y: "0em",
            x: "0em",
            rotate: 0,
            transition: {
              type: "spring",
              damping: 12,
              stiffness: 220,
            },
          },
        },
      };

    case "whipInUp":
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.024 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { y: "160%", opacity: 0.001 },
          visible: {
            y: "0%",
            opacity: 1,
            transition: {
              type: "spring",
              damping: 16,
              stiffness: 210,
            },
          },
        },
      };

    case "calmInUp":
    default:
      return {
        container: {
          hidden: { opacity: 0 },
          visible: {
            opacity: 1,
            transition: {
              delayChildren: delay,
              staggerChildren: 0.028 * staggerFactor,
            },
          },
        },
        child: {
          hidden: { y: "115%", opacity: 0 },
          visible: {
            y: "0%",
            opacity: 1,
            transition: {
              duration: durationOverride ?? 0.72,
              ease: [0.16, 1, 0.3, 1],
            },
          },
        },
      };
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
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 0.15 });
  const prefersReducedMotion = useReducedMotion();

  const isWordMode = useMemo(() => {
    if (splitBy === "word") return true;
    if (splitBy === "character") return false;
    // Automatically use word mode for Bangla / Indic scripts so ligatures & vowel marks stay intact,
    // and also for very long strings (> 45 chars) to keep DOM & mobile frame rate silky smooth.
    return BANGLA_OR_INDIC_REGEX.test(text) || text.length > 48;
  }, [splitBy, text]);

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean), [text]);
  const { container, child } = useMemo(
    () => getVariants(type, isWordMode, delay, duration),
    [type, isWordMode, delay, duration]
  );

  if (prefersReducedMotion) {
    const StaticTag = as;
    return <StaticTag className={className}>{text}</StaticTag>;
  }

  const isMasked = MASKED_TYPES.has(type);
  const shouldAnimate = immediate || isInView;
  const MotionTag = motion[as] as typeof motion.span;

  return (
    <MotionTag
      ref={ref}
      key={`${type}-${text}`}
      className={className}
      variants={container}
      initial="hidden"
      animate={shouldAnimate ? "visible" : "hidden"}
      aria-label={text}
      style={type === "rollIn" ? { perspective: "700px" } : undefined}
    >
      {words.map((word, wIdx) => (
        <React.Fragment key={`${word}-${wIdx}`}>
          {isWordMode ? (
            <span
              aria-hidden="true"
              className={
                isMasked
                  ? "inline-block overflow-hidden align-bottom py-[0.14em] -my-[0.14em] px-[0.03em] -mx-[0.03em]"
                  : "inline-block"
              }
            >
              <motion.span
                variants={child}
                className="inline-block will-change-transform"
              >
                {word}
              </motion.span>
            </span>
          ) : (
            <span
              aria-hidden="true"
              className={
                isMasked
                  ? "inline-block whitespace-nowrap overflow-hidden align-bottom py-[0.14em] -my-[0.14em] px-[0.03em] -mx-[0.03em]"
                  : "inline-block whitespace-nowrap"
              }
            >
              {Array.from(word).map((char, cIdx) => (
                <motion.span
                  key={`${wIdx}-${cIdx}`}
                  variants={child}
                  className="inline-block will-change-transform"
                >
                  {char}
                </motion.span>
              ))}
            </span>
          )}
          {wIdx < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </MotionTag>
  );
}
