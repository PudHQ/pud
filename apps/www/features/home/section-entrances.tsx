"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { observeEntrances } from "./observe-entrances";
import { HomeWidth, useDesktopHome } from "./home-width";
import "./section-entrances.css";

export function SectionEntrances({ children }: { children: ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  const desktop = useDesktopHome();
  useEffect(() => {
    if (desktop && page.current) return observeEntrances(page.current);
  }, [desktop]);
  return <HomeWidth value={desktop}><div className="home-rails" ref={page}>{children}</div></HomeWidth>;
}
