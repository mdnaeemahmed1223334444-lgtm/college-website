"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDeviceAnimationTier } from "@/lib/perf/device-tier";
import "./ScrollExpand.css";

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
};

export interface ScrollExpandProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  mediaType?: "image" | "video";
  poster?: string;
  alt?: string;
  title?: string;
  scrollHint?: string;
  startWidth?: number;
  startHeight?: number;
  startRadius?: number;
  endRadius?: number;
  mediaZoom?: number;
  scrollDistance?: number;
  holdDistance?: number;
  smoothing?: number;
  overlayScrim?: number;
  useWindowScroll?: boolean;
  enabled?: boolean;
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const ScrollExpand: React.FC<ScrollExpandProps> = ({
  src = "",
  mediaType = "image",
  poster = "",
  alt = "",
  title = "",
  scrollHint = "",
  startWidth = 42,
  startHeight = 58,
  startRadius = 24,
  endRadius = 0,
  mediaZoom = 1.35,
  scrollDistance = 1.2,
  holdDistance = 0.35,
  smoothing = 0.1,
  overlayScrim = 0.45,
  useWindowScroll = false,
  enabled = true,
  children,
  className = "",
  style,
  ...rest
}) => {
  const { isLite, checked } = useDeviceAnimationTier();
  const [lagDetected, setLagDetected] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLImageElement | HTMLVideoElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);
  const isMobileRef = useRef(false);

  const useStaticHero = !enabled || (checked && isLite) || lagDetected;

  const lastStateRef = useRef({
    p: -1,
    titleOut: -1,
    hintGone: -1,
    overlayIn: -1,
    scrimOp: -1,
    fullyExpanded: false,
  });

  const propsRef = useRef({
    startWidth,
    startHeight,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    useWindowScroll,
    enabled,
  });

  propsRef.current = {
    startWidth,
    startHeight,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    useWindowScroll,
    enabled,
  };

  const applyProgress = useCallback((p: number, force = false) => {
    const frame = frameRef.current;
    const media = mediaRef.current;
    if (!frame || !media) return;
    const last = lastStateRef.current;
    if (!force && p === last.p) return;
    last.p = p;

    const c = propsRef.current;
    const e = smoothstep(0, 1, p);

    const isMobile = isMobileRef.current;
    const baseW = isMobile ? Math.max(c.startWidth, 84) : c.startWidth;
    const baseH = isMobile ? Math.max(c.startHeight, 52) : c.startHeight;

    const isExpanded = e >= 0.999 && c.endRadius === 0;
    if (isExpanded) {
      if (!last.fullyExpanded || force) {
        frame.style.clipPath = "none";
        frame.style.willChange = "auto";
        media.style.willChange = "auto";
        last.fullyExpanded = true;
      }
    } else {
      const w = baseW + (100 - baseW) * e;
      const h = baseH + (100 - baseH) * e;
      const ix = Math.max(0, (100 - w) / 2);
      const iy = Math.max(0, (100 - h) / 2);
      const r = c.startRadius + (c.endRadius - c.startRadius) * e;
      frame.style.willChange = "clip-path";
      media.style.willChange = "transform";
      frame.style.clipPath = `inset(${iy.toFixed(2)}% ${ix.toFixed(2)}% ${iy.toFixed(2)}% ${ix.toFixed(2)}% round ${r.toFixed(1)}px)`;
      last.fullyExpanded = false;
    }

    const scale = c.mediaZoom + (1 - c.mediaZoom) * e;
    media.style.transform = `scale3d(${scale.toFixed(4)}, ${scale.toFixed(4)}, 1)`;

    if (scrimRef.current) {
      const scrimOp = Number((c.overlayScrim * e).toFixed(3));
      if (force || scrimOp !== last.scrimOp) {
        scrimRef.current.style.opacity = `${scrimOp}`;
        last.scrimOp = scrimOp;
      }
    }

    if (titleRef.current) {
      const out = smoothstep(0.4, 0.88, p);
      if (force || out !== last.titleOut) {
        titleRef.current.style.opacity = `${(1 - out).toFixed(3)}`;
        titleRef.current.style.transform = `translate3d(0, ${(-24 * out).toFixed(1)}px, 0) scale(${(1 + 0.05 * out).toFixed(4)})`;
        last.titleOut = out;
      }
    }

    if (hintRef.current) {
      const gone = smoothstep(0, 0.12, p);
      if (force || gone !== last.hintGone) {
        hintRef.current.style.opacity = `${(1 - gone).toFixed(3)}`;
        hintRef.current.style.transform = `translate3d(0, ${(8 * gone).toFixed(1)}px, 0)`;
        last.hintGone = gone;
      }
    }

    if (overlayRef.current) {
      const inn = smoothstep(0.68, 1, p);
      if (force || inn !== last.overlayIn) {
        overlayRef.current.style.opacity = `${inn.toFixed(3)}`;
        overlayRef.current.style.transform = `translate3d(0, ${(16 * (1 - inn)).toFixed(1)}px, 0)`;
        last.overlayIn = inn;
      }
    }
  }, []);

  useEffect(() => {
    if (useStaticHero) return;

    const root = rootRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    if (!root || !track || !stage) return;

    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer =
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches;

    let raf = 0;
    let current = 0;
    let target = 0;
    let stageH = 0;
    let lastMeasuredW = 0;
    let trackDocTop = 0;
    let running = false;
    let lastTickTime = 0;
    let slowFrameStreak = 0;

    const measure = (forceHeight = false) => {
      const c = propsRef.current;
      const winW = window.innerWidth;
      const nextH = c.useWindowScroll ? window.innerHeight : root.clientHeight;
      if (nextH <= 0) return;

      isMobileRef.current = winW < 640;

      const widthChanged = winW !== lastMeasuredW;
      const majorHeightChange = stageH === 0 || Math.abs(nextH - stageH) >= 180;

      if (forceHeight || widthChanged || majorHeightChange || !c.useWindowScroll) {
        lastMeasuredW = winW;
        stageH = nextH;
        if (!c.useWindowScroll) {
          stage.style.height = `${stageH}px`;
        }
        track.style.height = `${Math.round(stageH * (1 + Math.max(0, c.scrollDistance) + Math.max(0, c.holdDistance)))}px`;

        const w = root.clientWidth || stageH;
        stage.style.setProperty("--se-title-size", `${clamp(w * 0.075, 20, 84)}px`);
      }

      if (c.useWindowScroll) {
        trackDocTop = track.getBoundingClientRect().top + window.scrollY;
      }
    };

    const readProgress = () => {
      const c = propsRef.current;
      if (!c.enabled) return 1;
      const span = stageH * Math.max(0.01, c.scrollDistance);
      if (span <= 0) return 0;
      if (c.useWindowScroll) {
        const top = trackDocTop - window.scrollY;
        return clamp(-top / span, 0, 1);
      }
      return clamp(root.scrollTop / span, 0, 1);
    };

    const tick = (now: number) => {
      const rawDeltaMs = lastTickTime > 0 ? now - lastTickTime : 16;
      lastTickTime = now;

      // Runtime lag detector: if 5 consecutive frames drop below ~20 FPS while animating,
      // automatically switch to static hero so slow devices never stutter on scroll.
      if (rawDeltaMs > 48) {
        slowFrameStreak++;
        if (slowFrameStreak >= 5) {
          running = false;
          raf = 0;
          setLagDetected(true);
          return;
        }
      } else {
        slowFrameStreak = 0;
      }

      const c = propsRef.current;
      const dt = clamp(rawDeltaMs / 1000, 0.001, 0.05);

      const effSmooth = isCoarsePointer ? Math.min(c.smoothing, 0.035) : c.smoothing;
      const k = effSmooth <= 0 ? 1 : 1 - Math.exp(-dt / effSmooth);
      current += (target - current) * k;

      if (Math.abs(target - current) < 0.0008) {
        current = target;
        running = false;
      }

      applyProgress(current);
      if (running) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
        lastTickTime = 0;
        slowFrameStreak = 0;
      }
    };

    const kick = () => {
      if (running) return;
      running = true;
      lastTickTime = performance.now();
      slowFrameStreak = 0;
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const nextTarget = readProgress();
      if (nextTarget === target && !running && nextTarget === current) {
        return;
      }
      target = nextTarget;
      if (propsRef.current.smoothing <= 0 || reduceMotion) {
        current = target;
        applyProgress(current);
        return;
      }
      kick();
    };

    const onResize = () => {
      measure(false);
      target = readProgress();
      current = target;
      applyProgress(current, true);
    };

    measure(true);
    target = readProgress();
    current = target;
    applyProgress(current, true);

    const scroller = useWindowScroll ? window : root;
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let prevObservedWidth = root.clientWidth;
    const ro = new ResizeObserver(() => {
      const nextWidth = root.clientWidth;
      if (nextWidth !== prevObservedWidth) {
        prevObservedWidth = nextWidth;
        onResize();
      }
    });
    ro.observe(root);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [applyProgress, useWindowScroll, useStaticHero]);

  const media =
    mediaType === "video" ? (
      <video
        ref={mediaRef as React.RefObject<HTMLVideoElement>}
        className="scroll-expand__media"
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        ref={mediaRef as React.RefObject<HTMLImageElement>}
        className="scroll-expand__media"
        src={src}
        alt={alt}
        draggable={false}
        decoding="async"
        fetchPriority="high"
      />
    );

  // Fast static hero mode for low-end/mobile/lagging devices or when ScrollExpand is disabled
  if (useStaticHero) {
    return (
      <div
        className={`scroll-expand-static ${className}`.trim()}
        style={style}
        {...rest}
      >
        {media}
        <div
          className="scroll-expand__scrim"
          style={{ opacity: Math.max(0.55, overlayScrim) }}
        />
        <div className="scroll-expand-static__overlay">
          <div className="w-full">
            {children || (
              <h1 className="font-serif text-3xl sm:text-5xl font-normal text-white drop-shadow-md">
                {title}
              </h1>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`scroll-expand ${useWindowScroll ? "scroll-expand--window" : "scroll-expand--scroller"} ${className}`.trim()}
      style={style}
      {...rest}
    >
      <div ref={trackRef} className="scroll-expand__track">
        <div ref={stageRef} className="scroll-expand__stage">
          <div ref={frameRef} className="scroll-expand__frame">
            {media}
            <div ref={scrimRef} className="scroll-expand__scrim" />
            {children ? (
              <div ref={overlayRef} className="scroll-expand__overlay">
                <div className="w-full">{children}</div>
              </div>
            ) : null}
          </div>
          {title ? (
            <div ref={titleRef} className="scroll-expand__title">
              <span className="scroll-expand__title-fade">{title}</span>
            </div>
          ) : null}
          {scrollHint ? (
            <div ref={hintRef} className="scroll-expand__hint">
              {scrollHint}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default ScrollExpand;
