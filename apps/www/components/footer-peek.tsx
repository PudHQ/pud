"use client";

import { useEffect, useRef, type ReactNode } from "react";
import styles from "./site-footer.module.css";

export function FooterPeek({ children }: { children: ReactNode }) {
  const figure = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const pose = figure.current, trip = marker.current;
    if (!pose || !trip || !window.IntersectionObserver) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const inSight = () => {
      const box = pose.getBoundingClientRect();
      return box.top < document.documentElement.clientHeight && box.bottom > 0;
    };
    // A restored page can already be displaying the server-rendered final pose.
    if (inSight()) return;

    let arrived = false;
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      arrived = true;
      observer.disconnect();
      if (!motion.matches) pose.dataset.peek = "arrived";
    });
    const readPreference = () => {
      if (!arrived && !motion.matches && inSight()) {
        arrived = true;
        observer.disconnect();
      }
      if (arrived || motion.matches) delete pose.dataset.peek;
      else pose.dataset.peek = "waiting";
    };
    if (!motion.matches) pose.dataset.peek = "waiting";
    observer.observe(trip);
    motion.addEventListener("change", readPreference);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", readPreference);
      delete pose.dataset.peek;
    };
  }, []);

  return (
    <figure ref={figure} className="relative grid w-full max-w-5xl grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-end gap-1 sm:gap-3">
      <span ref={marker} aria-hidden="true" className={styles.arrival} />
      {children}
    </figure>
  );
}
