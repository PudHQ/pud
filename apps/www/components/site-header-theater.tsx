"use client";

import { useEffect } from "react";

export function SiteHeaderTheater() {
  useEffect(() => {
    const ignitionZone = document.querySelector("[data-puddex-ignition]");
    const header = document.querySelector(".site-header");
    if (!ignitionZone || !header || !window.IntersectionObserver) return;

    const root = document.documentElement;
    const cutoff = Number.parseFloat(getComputedStyle(ignitionZone).getPropertyValue("--puddex-ignition")) / 100;
    let observer: IntersectionObserver | undefined;

    const observe = () => {
      observer?.disconnect();
      const padding = getComputedStyle(root);
      const top = Number.parseFloat(padding.scrollPaddingTop) || 0;
      const bottom = Number.parseFloat(padding.scrollPaddingBottom) || 0;
      const inset = Math.round((root.clientHeight - top - bottom) * cutoff);
      // Inset the stage and scrollport by the same fraction of their heights.
      // Their centers overlap from 31% to 69% of the view timeline at any height.
      observer = new IntersectionObserver(([entry]) => {
        header.toggleAttribute("data-theater", entry.isIntersecting);
        header.toggleAttribute("data-theater-ready", true);
      }, { rootMargin: `${-top - inset}px 0px ${-bottom - inset}px` });
      observer.observe(ignitionZone);
    };

    observe();
    window.addEventListener("resize", observe);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", observe);
      header.removeAttribute("data-theater");
      header.removeAttribute("data-theater-ready");
    };
  }, []);

  return null;
}
