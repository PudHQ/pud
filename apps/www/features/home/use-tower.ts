"use client";

import { useEffect, type RefObject } from "react";
import type { createTowerRenderer, TowerComposition } from "./proof-tower/renderer";
import { openings, type Opening } from "./proof-tower/opening";

type Command = RefObject<((proof: boolean) => void) | undefined>;

/** Only a visible, moving object owns a frame callback. The full-size stills stay
 * available before hydration, under reduced motion and if the GPU disappears. */
export function useTower(
  canvas: RefObject<HTMLCanvasElement | null>,
  framing: RefObject<HTMLDivElement | null>,
  proofChoice: RefObject<HTMLInputElement | null>,
  select: Command,
  setLive: (live: boolean) => void,
  opening: Opening,
) {
  useEffect(() => {
    const el = canvas.current;
    const anchor = framing.current;
    if (!el || !anchor) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const first = openings[opening];
    let renderer: ReturnType<typeof createTowerRenderer> | undefined;
    let active = true, inView = false, loading = false, failed = false;
    // Native radios can already be used while the site hydrates. Start the
    // canvas in that choice, including when restoring the page from history.
    let goal = Number(proofChoice.current?.checked ?? false), phase = goal, from = goal;
    let elapsed = 1, time: number = first.time;
    let handle = 0, last = 0, yaw = 0, pitch = 0, aimX = 0, aimY = 0;
    let width = 0, height = 0, dirty = true, dpr = 1;
    let composition: TowerComposition | undefined;
    const canDraw = () => active && inView && !document.hidden && !media.matches && !failed;

    function stop() { cancelAnimationFrame(handle); handle = 0; last = 0; }
    function queue() { if (renderer && canDraw() && !handle) handle = requestAnimationFrame(render); }
    select.current = next => {
      if (Number(next) === goal) return;
      from = phase; elapsed = 0; goal = Number(next);
      if (media.matches) { phase = from = goal; elapsed = 1; }
      queue();
    };

    function render(now: number) {
      handle = 0;
      if (!renderer || !canDraw() || !width || !height) {
        if (media.matches) setLive(false);
        last = 0; return;
      }
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0;
      last = now;
      time += dt;
      elapsed = Math.min(1, elapsed + dt / .72);
      const t = elapsed * elapsed * (3 - 2 * elapsed);
      phase = elapsed === 1 ? goal : from + (goal - from) * t;
      const ease = 1 - Math.exp(-dt * 12);
      yaw += (aimX - yaw) * ease; pitch += (aimY - pitch) * ease;
      if (Math.abs(aimX - yaw) < .001) yaw = aimX;
      if (Math.abs(aimY - pitch) < .001) pitch = aimY;
      if (dirty) { renderer.resize(width, height, dpr, composition); dirty = false; }
      renderer.draw({ time, proof: phase, yaw, pitch });
      queue();
    }

    function measure() {
      const box = el!.getBoundingClientRect(), target = anchor!.getBoundingClientRect();
      width = Math.round(box.width); height = Math.round(box.height);
      if (!width || !height) return;
      composition = {
        x: (target.left - box.left + target.width / 2) / width,
        y: (target.top - box.top + target.height / 2) / height,
        width: target.width / width,
        height: target.height / height,
      };
      dpr = Math.min(window.devicePixelRatio || 1, 1.65, Math.sqrt(1400000 / (width * height)));
      dirty = true;
      queue();
    }
    async function wake() {
      if (!canDraw()) { stop(); return; }
      if (!renderer && !loading) {
        loading = true;
        try {
          const { createTowerRenderer } = await import("./proof-tower/renderer");
          if (!canDraw()) return;
          renderer = createTowerRenderer(el!, first.seed);
          if (import.meta.env.DEV) Object.defineProperty(el, "pudTowerStats", { configurable: true, get: () => renderer?.stats });
          measure();
          renderer.resize(width, height, dpr, composition);
          renderer.draw({ time, proof: phase, yaw, pitch });
          setLive(true);
        } catch (err) {
          failed = true;
          if (import.meta.env.DEV) console.warn("Using the proof tower stills.", err);
        } finally { loading = false; }
      }
      queue();
    }
    function preferences() {
      if (media.matches) { stop(); setLive(false); phase = from = goal; elapsed = 1; }
      else { setLive(Boolean(renderer) && !failed); void wake(); }
    }
    function lost(event: Event) { event.preventDefault(); stop(); failed = true; setLive(false); }
    function restored() { renderer?.dispose(); renderer = undefined; failed = false; void wake(); }
    function point(event: PointerEvent) {
      if (event.pointerType === "touch") return;
      const box = anchor!.getBoundingClientRect();
      aimX = Math.max(-1, Math.min(1, (event.clientX - box.left) / box.width * 2 - 1));
      aimY = Math.max(-1, Math.min(1, 1 - (event.clientY - box.top) / box.height * 2));
      queue();
    }
    function resetPoint() { aimX = aimY = 0; queue(); }
    const visible = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting; void wake(); });
    const size = new ResizeObserver(measure);
    visible.observe(el); size.observe(el); size.observe(anchor);
    el.addEventListener("pointermove", point); el.addEventListener("pointerleave", resetPoint);
    el.addEventListener("webglcontextlost", lost); el.addEventListener("webglcontextrestored", restored);
    document.addEventListener("visibilitychange", wake); media.addEventListener("change", preferences);
    return () => {
      active = false; stop(); visible.disconnect(); size.disconnect();
      el.removeEventListener("pointermove", point); el.removeEventListener("pointerleave", resetPoint);
      el.removeEventListener("webglcontextlost", lost); el.removeEventListener("webglcontextrestored", restored);
      media.removeEventListener("change", preferences); document.removeEventListener("visibilitychange", wake);
      select.current = undefined; renderer?.dispose();
    };
  }, [canvas, framing, proofChoice, select, setLive, opening]);
}
