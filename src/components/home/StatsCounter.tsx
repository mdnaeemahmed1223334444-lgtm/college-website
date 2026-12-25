"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatLocaleNumber } from "@/lib/i18n/translations";
import type { HomepageStatItem } from "@/features/website/types";

interface StatItem {
  target: number;
  suffix: string;
  label: string;
  labelBn: string;
  delayClass: string;
}

const DEFAULT_STATS: StatItem[] = [
  { target: 28, suffix: "+", label: "Years of Excellence", labelBn: "বছরের গৌরবময় ঐতিহ্য", delayClass: "" },
  { target: 3000, suffix: "+", label: "Enrolled Students", labelBn: "অধ্যয়নরত শিক্ষার্থী", delayClass: "reveal-delay-1" },
  { target: 120, suffix: "+", label: "Faculty Members", labelBn: "অভিজ্ঞ শিক্ষকমণ্ডলী", delayClass: "reveal-delay-2" },
  { target: 98, suffix: "%", label: "Board Success Rate", labelBn: "বোর্ড পরীক্ষায় পাসের হার", delayClass: "reveal-delay-3" },
];

export default function StatsCounter({ items }: { items?: HomepageStatItem[] }) {
  const { locale, isBn } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const hasAnimatedRef = useRef(false);

  const itemsKey = items ? JSON.stringify(items) : "default";

  const statsList: StatItem[] = useMemo(() => {
    if (items && items.length > 0) {
      return items.map((it, idx) => ({
        target: Number(it.target) || 0,
        suffix: it.suffix || "",
        label: it.labelEn,
        labelBn: it.labelBn || it.labelEn,
        delayClass: idx === 0 ? "" : `reveal-delay-${Math.min(idx, 3)}`,
      }));
    }
    return DEFAULT_STATS;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  const statsRef = useRef<StatItem[]>(statsList);
  statsRef.current = statsList;

  const [counts, setCounts] = useState<number[]>(() => statsList.map(() => 0));

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    hasAnimatedRef.current = false;
    setCounts(statsRef.current.map(() => 0));

    let rafId = 0;
    let observer: IntersectionObserver | null = null;

    function runCountUp() {
      if (hasAnimatedRef.current) return;
      hasAnimatedRef.current = true;
      const duration = 1400;
      const startTime = performance.now();

      function tick(currentTime: number) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 4);

        const list = statsRef.current;
        setCounts(
          list.map((stat) =>
            progress >= 1 ? stat.target : Math.floor(stat.target * eased)
          )
        );

        if (progress < 1) {
          rafId = requestAnimationFrame(tick);
        } else {
          rafId = 0;
        }
      }

      rafId = requestAnimationFrame(tick);
    }

    const rect = el.getBoundingClientRect();
    if (rect.top <= window.innerHeight * 1.1) {
      runCountUp();
    } else {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            runCountUp();
            observer?.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      observer.observe(el);
    }

    return () => {
      observer?.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [itemsKey]);

  return (
    <section className="stats" ref={containerRef}>
      <div className="max-w-7xl mx-auto px-4 stats-grid">
        {statsList.map((stat, idx) => (
          <div key={`${stat.label}-${idx}`} className={`stat reveal ${stat.delayClass}`}>
            <strong
              style={
                isBn
                  ? { fontFamily: "'Hind Siliguri', 'DM Sans', sans-serif" }
                  : undefined
              }
            >
              {formatLocaleNumber(locale, counts[idx] ?? stat.target)}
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
