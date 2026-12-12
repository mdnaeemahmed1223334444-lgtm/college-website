"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function ScrollController() {
  const pathname = usePathname();
  const { locale } = useLanguage();

  useEffect(() => {
    // 1. Scroll Progress & Sticky Header
    const progressBar = document.getElementById("scrollProgress");
    const header = document.querySelector("header.site-header");
    const backTop = document.getElementById("backTop");

    let revealObserver: IntersectionObserver | null = null;
    const observedSet = new Set<Element>();
    const revealedSet = new WeakSet<Element>();
    let isMutating = false;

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
      revealElements.forEach((el) => {
        const rect = el.getBoundingClientRect();
        // Reveal immediately if previously revealed (e.g. after router.refresh() class reset)
        // OR if the element is already in or above the viewport.
        if (revealedSet.has(el) || rect.top <= window.innerHeight * 1.15) {
          revealEl(el);
        } else if (revealObserver && !observedSet.has(el)) {
          observedSet.add(el);
          revealObserver.observe(el);
        }
      });
    }

    function onScroll() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
      if (progressBar) {
        progressBar.style.width = progress + "%";
      }

      if (header) {
        if (window.scrollY > 60) {
          header.classList.add("scrolled");
        } else {
          header.classList.remove("scrolled");
        }
      }

      if (backTop) {
        if (window.scrollY > 400) {
          backTop.classList.add("visible");
        } else {
          backTop.classList.remove("visible");
        }
      }

      // Fallback check while scrolling so no refreshed element can ever stay stuck invisible
      scanRevealElements();
    }

    // 2. Scroll Reveal: Observe on route changes, language switches, AND async router.refresh() DOM updates
    revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealEl(entry.target);
          }
        });
      },
      { threshold: 0.05, rootMargin: "0px 0px -20px 0px" }
    );

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scanRevealElements, { passive: true });
    onScroll();

    const timers = [40, 250, 700, 1500].map((delay) =>
      setTimeout(scanRevealElements, delay)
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
      if (mutationDebounce) clearTimeout(mutationDebounce);
      mutationDebounce = setTimeout(scanRevealElements, 30);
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

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      timers.forEach((t) => clearTimeout(t));
      if (mutationDebounce) clearTimeout(mutationDebounce);
      mutationObserver.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scanRevealElements);
      observedSet.clear();
      if (revealObserver) {
        revealObserver.disconnect();
      }
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [pathname, locale]);

  return <div className="scroll-progress" id="scrollProgress" aria-hidden="true" />;
}
