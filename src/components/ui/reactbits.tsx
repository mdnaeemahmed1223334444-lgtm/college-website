"use client";

import React, { useEffect, useRef, useState } from "react";

/**
 * ReactBits-inspired SpotlightCard:
 * Renders a smooth cursor-following radial glow on pointer hover (desktop),
 * while remaining crisp & zero-overhead on touch devices.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(59, 130, 246, 0.14)",
  style,
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
  style?: React.CSSProperties;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={style}
      className={`relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300 hidden md:block"
        style={{
          opacity: hovered ? 1 : 0,
          background: `radial-gradient(360px circle at ${pos.x}px ${pos.y}px, ${spotlightColor}, transparent 68%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}

/**
 * ReactBits-inspired AuroraBackground:
 * Soft multi-layered GPU-drifting aurora mesh with distinct portal palettes.
 */
export function AuroraBackground({
  variant = "royal",
  className = "",
  children,
}: {
  variant?: "royal" | "obsidian" | "emerald" | "aurora";
  className?: string;
  children: React.ReactNode;
}) {
  const palettes = {
    royal: {
      base: "from-[#0d1930] via-[#172e5c] to-[#1e3a8a]",
      blob1: "bg-sky-400/25",
      blob2: "bg-[#c5a46d]/25",
      blob3: "bg-indigo-400/20",
    },
    aurora: {
      base: "from-[#0f172a] via-[#1e1b4b] to-[#0f3460]",
      blob1: "bg-cyan-400/25",
      blob2: "bg-fuchsia-400/20",
      blob3: "bg-amber-300/20",
    },
    obsidian: {
      base: "from-[#090d16] via-[#111c2e] to-[#1a2942]",
      blob1: "bg-[#c5a46d]/22",
      blob2: "bg-blue-500/18",
      blob3: "bg-emerald-400/12",
    },
    emerald: {
      base: "from-[#052e2b] via-[#064e3b] to-[#0f766e]",
      blob1: "bg-emerald-300/25",
      blob2: "bg-[#c5a46d]/25",
      blob3: "bg-cyan-300/20",
    },
  };

  const p = palettes[variant];

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${p.base} ${className}`}
    >
      <div
        aria-hidden="true"
        className={`rb-aurora-blob-1 pointer-events-none absolute -top-20 -right-14 h-64 w-64 rounded-full blur-3xl ${p.blob1}`}
      />
      <div
        aria-hidden="true"
        className={`rb-aurora-blob-2 pointer-events-none absolute -bottom-24 -left-14 h-64 w-64 rounded-full blur-3xl ${p.blob2}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-56 w-80 rounded-full blur-3xl ${p.blob3}`}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * ReactBits-inspired BlurText:
 * Staggered word-by-word blur-to-crisp entrance animation.
 */
export function BlurText({
  text,
  className = "",
  delayStepMs = 55,
  as: Tag = "h2",
}: {
  text: string;
  className?: string;
  delayStepMs?: number;
  as?: "h1" | "h2" | "h3" | "p" | "span";
}) {
  const words = text.split(" ");
  return (
    <Tag className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="rb-blur-word"
          style={{ animationDelay: `${idx * delayStepMs}ms` }}
        >
          {word}
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </Tag>
  );
}

/**
 * ReactBits-inspired ShinyText:
 * Metallic light sweep across text for premium badges & headings.
 */
export function ShinyText({
  text,
  className = "",
  tone = "gold",
}: {
  text: string;
  className?: string;
  tone?: "gold" | "silver" | "emerald";
}) {
  const gradients = {
    gold: "bg-gradient-to-r from-[#c5a46d] via-[#fff2cc] to-[#c5a46d]",
    silver: "bg-gradient-to-r from-slate-300 via-white to-slate-300",
    emerald: "bg-gradient-to-r from-emerald-300 via-white to-teal-300",
  };

  return <span className={`rb-shiny-text ${gradients[tone]} ${className}`}>{text}</span>;
}

/**
 * ReactBits-inspired StarBorder:
 * Animated orbiting luminous border ring for primary CTAs & hero highlights.
 */
export function StarBorder({
  children,
  className = "",
  innerClassName = "",
  glowColor = "#c5a46d",
  radiusClass = "rounded-xl",
}: {
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  glowColor?: string;
  radiusClass?: string;
}) {
  return (
    <div className={`relative inline-flex p-[1.5px] overflow-hidden ${radiusClass} ${className}`}>
      <span
        aria-hidden="true"
        className="rb-star-border-beam pointer-events-none absolute top-1/2 left-1/2 w-[260%] aspect-square"
        style={{
          background: `conic-gradient(from 0deg, transparent 0deg, transparent 260deg, ${glowColor} 320deg, #ffffff 345deg, transparent 360deg)`,
        }}
      />
      <div className={`relative z-10 w-full h-full ${radiusClass} ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

/**
 * ReactBits-inspired TiltedCard:
 * Smooth 3D perspective tilt + specular glare on desktop hover;
 * completely flat & zero-jank on touchscreens.
 */
export function TiltedCard({
  children,
  className = "",
  maxTilt = 7,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState("perspective(1000px) rotateX(0deg) rotateY(0deg)");
  const [glare, setGlare] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rotY = (px - 0.5) * (maxTilt * 2);
    const rotX = (0.5 - py) * (maxTilt * 2);
    setTransform(`perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale3d(1.012,1.012,1.012)`);
    setGlare({ x: px * 100, y: py * 100, opacity: 0.18 });
  };

  const handleLeave = () => {
    setTransform("perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)");
    setGlare((g) => ({ ...g, opacity: 0 }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform,
        transition: "transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)",
        transformStyle: "preserve-3d",
      }}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 hidden md:block"
        style={{
          opacity: glare.opacity,
          background: `radial-gradient(circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.6), transparent 60%)`,
        }}
      />
    </div>
  );
}

/**
 * ReactBits-inspired DecryptedText:
 * Smoothly decodes monospace ID codes (Student ID, EIIN, RFID) on mount.
 */
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

export function DecryptedText({
  text,
  className = "",
  speedMs = 28,
}: {
  text: string;
  className?: string;
  speedMs?: number;
}) {
  const [output, setOutput] = useState(text);

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      setOutput(text);
      return;
    }

    let step = 0;
    const total = text.length;
    const timer = setInterval(() => {
      step += 1;
      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === "-" || ch === ":" || ch === ",") return ch;
          if (idx < step) return ch;
          return SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        })
        .join("");
      setOutput(next);
      if (step >= total) {
        setOutput(text);
        clearInterval(timer);
      }
    }, speedMs);

    return () => clearInterval(timer);
  }, [text, speedMs]);

  return <span className={className}>{output}</span>;
}

/**
 * ReactBits-inspired Magnet:
 * Gentle magnetic pull toward cursor on desktop hover.
 */
export function Magnet({
  children,
  className = "",
  strength = 0.18,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== "undefined" && window.matchMedia("(hover: none)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    setOffset({ x: dx, y: dy });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        transform: `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition: "transform 0.25s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`inline-block ${className}`}
    >
      {children}
    </div>
  );
}
