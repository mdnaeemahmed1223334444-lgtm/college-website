"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function ScrollController() {
  const pathname = usePathname();
  const { locale } = useLanguage();

  useEffect(() => {
    // 1. Scroll Progress & Back-to-Top (Sticky/Liquid Glass Header is managed by PublicHeader)
    const progressBar = document.getElementById("scrollProgress");
    const backTop = document.getElementById("backTop");

    let revealObserver: IntersectionObserver | null = null;
    const observedSet = new Set<Element>();
    const revealedSet = new WeakSet<Element>();
    let isMutating = false;
    let hasPendingReveals = true;
    let scrollableHeight = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight
    );
    let backTopVisible: boolean | null = null;
    let scrollRaf = 0;
    let lastFallbackScanTime = 0;

    function updateScrollableHeight() {
      scrollableHeight = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );
    }

    function revealEl(el: Element) {
      isMutating = true;
      el.classList.add("show");
      isMutating = false;
      revealedSet.add(el);
      if (observedSet.has(el)) {
        observedSet.delete(el);
        revealObserver?.unobserve(el);
      }
    }

    function scanRevealElements() {
      const revealElements = document.querySelectorAll(
        ".reveal:not(.show), .reveal-left:not(.show), .reveal-right:not(.show)"
      );
      if (revealElements.length === 0) {
        hasPendingReveals = false;
        return;
      }

      hasPendingReveals = true;
      const thresholdY = window.innerHeight * 1.15;

      // Batch all DOM reads BEFORE any DOM writes to avoid read/write layout thrashing
      const toReveal: Element[] = [];
      const toObserve: Element[] = [];

      revealElements.forEach((el) => {
        if (revealedSet.has(el)) {
          toReveal.push(el);
          return;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top <= thresholdY) {
          toReveal.push(el);
        } else if (revealObserver && !observedSet.has(el)) {
          toObserve.push(el);
        }
      });

      if (toReveal.length > 0) {
        isMutating = true;
        for (const el of toReveal) {
          el.classList.add("show");
          revealedSet.add(el);
          if (observedSet.has(el)) {
            observedSet.delete(el);
            revealObserver?.unobserve(el);
          }
        }
        isMutating = false;
      }

      if (toObserve.length > 0 && revealObserver) {
        for (const el of toObserve) {
          observedSet.add(el);
          revealObserver.observe(el);
        }
      }

      if (toReveal.length === revealElements.length) {
        hasPendingReveals = false;
      }
    }

    function applyScrollFrame() {
      scrollRaf = 0;
      const scrollY = window.scrollY;
      const ratio =
        scrollableHeight > 0
          ? Math.min(1, Math.max(0, scrollY / scrollableHeight))
          : 0;

      if (progressBar) {
        progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }

      if (backTop) {
        const shouldBeVisible = scrollY > 400;
        if (shouldBeVisible !== backTopVisible) {
          backTopVisible = shouldBeVisible;
          backTop.classList.toggle("visible", shouldBeVisible);
        }
      }

      // Throttled fallback check while scrolling so no refreshed element can ever stay stuck invisible
      if (hasPendingReveals) {
        const now = performance.now();
        if (now - lastFallbackScanTime >= 220) {
          lastFallbackScanTime = now;
          scanRevealElements();
        }
      }
    }

    function onScroll() {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(applyScrollFrame);
    }

    function onResize() {
      updateScrollableHeight();
      if (hasPendingReveals) {
        scanRevealElements();
      }
      onScroll();
    }

    // 2. Scroll Reveal: Observe on route changes, language switches, AND async router.refresh() DOM updates
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            revealEl(entry.target);
          }
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );

    let docResizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      docResizeObserver = new ResizeObserver(updateScrollableHeight);
      docResizeObserver.observe(document.documentElement);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    scanRevealElements();
    applyScrollFrame();

    const timers = [60, 300, 800, 1600].map((delay) =>
      setTimeout(() => {
        updateScrollableHeight();
        scanRevealElements();
      }, delay)
    );

    // Watch for newly inserted/replaced DOM nodes AND class attribute resets during router.refresh()
    let mutationDebounce: ReturnType<typeof setTimeout> | null = null;
    const mutationObserver = new MutationObserver((mutations) => {
      if (isMutating) return;
      let needsScan = false;
      for (const m of mutations) {
        if (m.type === "childList" && m.addedNodes.length > 0) {
          needsScan = true;
          break;
        }
        if (m.type === "attributes" && m.target instanceof Element) {
          const cl = m.target.classList;
          if (
            (cl.contains("reveal") || cl.contains("reveal-left") || cl.contains("reveal-right")) &&
            !cl.contains("show")
          ) {
            needsScan = true;
            break;
          }
        }
      }
      if (!needsScan) return;
      hasPendingReveals = true;
      if (mutationDebounce) clearTimeout(mutationDebounce);
      mutationDebounce = setTimeout(() => {
        updateScrollableHeight();
        scanRevealElements();
      }, 40);
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class"],
    });

    // 3. Touch Ripple for Buttons
    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = (event.target as HTMLElement)?.closest(".btn, .nav-apply") as HTMLElement | null;
      if (!target) return;

      const rect = target.getBoundingClientRect();
      const clientX = "touches" in event ? event.touches[0].clientX : event.clientX;
      const clientY = "touches" in event ? event.touches[0].clientY : event.clientY;

      const ripple = document.createElement("span");
      ripple.className = "touch-ripple";
      ripple.style.left = clientX - rect.left + "px";
      ripple.style.top = clientY - rect.top + "px";

      target.appendChild(ripple);
      setTimeout(() => {
        ripple.remove();
      }, 650);
    }

    document.addEventListener("pointerdown", handlePointerDown, { passive: true });

    return () => {
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      timers.forEach((t) => clearTimeout(t));
      if (mutationDebounce) clearTimeout(mutationDebounce);
      mutationObserver.disconnect();
      docResizeObserver?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      observedSet.clear();
      if (revealObserver) {
        revealObserver.disconnect();
      }
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [pathname, locale]);

  return <div className="scroll-progress" id="scrollProgress" aria-hidden="true" />;
}
