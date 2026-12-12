"use client";

import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatLocaleNumber } from "@/lib/i18n/translations";

interface StatItem {
  target: number;
  suffix: string;
  label: string;
  labelBn: string;
  delayClass: string;
}

const STATS: StatItem[] = [
  { target: 28, suffix: "+", label: "Years of Excellence", labelBn: "বছরের গৌরবময় ঐতিহ্য", delayClass: "" },
  { target: 3000, suffix: "+", label: "Enrolled Students", labelBn: "অধ্যয়নরত শিক্ষার্থী", delayClass: "reveal-delay-1" },
  { target: 120, suffix: "+", label: "Faculty Members", labelBn: "অভিজ্ঞ শিক্ষকমণ্ডলী", delayClass: "reveal-delay-2" },
  { target: 98, suffix: "%", label: "Board Success Rate", labelBn: "বোর্ড পরীক্ষায় পাসের হার", delayClass: "reveal-delay-3" },
];

export default function StatsCounter() {
  const { locale, isBn } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);
  const [counts, setCounts] = useState<number[]>(() => STATS.map(() => 0));

  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasAnimatedRef.current) return;

    let rafId = 0;

    function runCountUp() {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const duration = 1400;
      const startTime = performance.now();

      function tick(currentTime: number) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);

        setCounts(
          STATS.map((stat) =>
            progress >= 1 ? stat.target : Math.floor(stat.target * eased)
          )
        );

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.1) {
      runCountUp();
      return () => {
        if (rafId) cancelAnimationFrame(rafId);
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          runCountUp();
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section className="stats" ref={containerRef}>
      <div className="max-w-7xl mx-auto px-4 stats-grid">
        {STATS.map((stat, idx) => (
          <div key={stat.label} className={`stat reveal ${stat.delayClass}`}>
            <strong
              style={
                isBn
                  ? { fontFamily: "'Hind Siliguri', 'DM Sans', sans-serif" }
                  : undefined
              }
            >
              {formatLocaleNumber(locale, counts[idx])}
              {stat.suffix}
            </strong>
            <span
              style={
                isBn
                  ? { letterSpacing: 0, textTransform: "none", fontSize: "13px" }
                  : undefined
              }
            >
              {isBn ? stat.labelBn : stat.label}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
