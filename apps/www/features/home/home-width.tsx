"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

// The stylesheet makes the same choice before hydration, including without JS.
export const desktopQuery = "(min-width: 48rem)";
const desktop = createContext(true);
const getWidth = () => window.matchMedia(desktopQuery).matches;
const serverWidth = () => true;
function watchWidth(notify: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
export const useDesktopHome = () => useSyncExternalStore(watchWidth, getWidth, serverWidth);
export const HomeWidth = desktop.Provider;

/** Unmount desktop instruments on phones, including when the viewport shrinks. */
export function DesktopOnly({ children }: { children: ReactNode }) {
  return useContext(desktop) ? <div className="hidden md:contents">{children}</div> : null;
}
