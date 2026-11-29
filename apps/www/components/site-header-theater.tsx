"use client";

import { useEffect } from "react";

export function SiteHeaderTheaterFallback() {
  useEffect(() => {
    if (window.CSS?.supports("timeline-scope", "--puddex-entry") && CSS.supports("animation-timeline", "view()")) return;
    const stage = document.getElementById("puddex");
    const header = document.querySelector(".site-header");
    if (!stage || !header || !window.IntersectionObserver) return;

    const threshold = 0.46;
    const observer = new IntersectionObserver(([entry]) => {
      header.toggleAttribute("data-theater", entry.intersectionRatio >= threshold);
    }, { threshold });
    observer.observe(stage);
    return () => {
      observer.disconnect();
      header.removeAttribute("data-theater");
    };
  }, []);

  return null;
}
