"use client";

import { type MouseEvent, type PointerEvent, useEffect, useRef } from "react";
import { flyPaper } from "./paper-flight";
import { pickupEvent, dockEvent } from "./pencil-motion";
import "./paper-bend.css";

const strips = Array.from({ length: 24 }, (_, index) => index);
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function stripAt(target: EventTarget) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-strip]") : null;
}

type Pull = {
  strip: HTMLElement; pointer: number; x: number; y: number;
  direction: "brush" | "pull" | null;
};
type Brush = { index: number; x: number; time: number };

const bend = (sway: number, lift: number) => ({
  "--notice-sway": `${sway}px`, "--notice-lift": `${lift}px`,
});

function swing(slip: HTMLElement, sway: number, lift: number, age: number) {
  const surface = getComputedStyle(slip);
  const start = {
    "--notice-sway": surface.getPropertyValue("--notice-sway"),
    "--notice-lift": surface.getPropertyValue("--notice-lift"),
  };
  for (const motion of slip.getAnimations()) motion.cancel();
  slip.animate([
    { ...start, easing: "cubic-bezier(.16,.72,.3,1)" },
    { ...bend(sway, lift), offset: .22, easing: "ease-in-out" },
    { ...bend(-sway * .16, lift * .13), offset: .65, easing: "ease-out" },
    bend(0, 0),
  ], { duration: 470 }).currentTime = age;
}

export function TearOffTabs() {
  const drag = useRef<Pull | null>(null);
  const previous = useRef<Brush | null>(null);
  const flight = useRef<(() => void) | null>(null);
  const skipClick = useRef(false);

  useEffect(() => () => flight.current?.(), []);

  function tear(strip: HTMLElement | null) {
    const input = document.getElementById("alpha-entry");
    if (!(input instanceof HTMLInputElement)) {
      input?.focus();
      return;
    }
    flight.current?.();
    input.focus({ preventScroll: true });
    const field = input.getBoundingClientRect();
    if (field.top < 60 || field.bottom > window.innerHeight) input.scrollIntoView({ block: "center", behavior: "instant" });
    const slip = strip?.querySelector<HTMLElement>(".notice-slip");
    if (!strip || !slip || strip.hasAttribute("data-torn")) return;
    // Visibility keeps the original geometry measurable for the flight.
    strip.dataset.torn = "";
    if (reduceMotion() || typeof slip.animate !== "function") return;
    input.dataset.flying = "";
    input.dispatchEvent(new Event(pickupEvent));
    const stop = flyPaper(slip, input, () => {
      delete input.dataset.flying;
      flight.current = null;
      input.dispatchEvent(new Event(dockEvent));
    });
    if (input.hasAttribute("data-flying")) flight.current = stop;
  }

  function begin(event: PointerEvent<HTMLAnchorElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    skipClick.current = false;
    const strip = stripAt(event.target);
    if (!strip || strip.hasAttribute("data-torn") || document.getElementById("alpha-entry")?.tagName !== "INPUT") return;
    previous.current = { index: Number(strip.dataset.index), x: event.clientX, time: event.timeStamp };
    drag.current = { strip, pointer: event.pointerId, x: event.clientX, y: event.clientY, direction: null };
    strip.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLAnchorElement>) {
    if (!event.isPrimary) return;
    const hold = drag.current;
    if (hold?.pointer === event.pointerId) {
      const dx = event.clientX - hold.x;
      const dy = event.clientY - hold.y;
      if (!hold.direction && Math.hypot(dx, dy) > 7) {
        hold.direction = Math.abs(dx) > Math.abs(dy) ? "brush" : "pull";
        if (hold.direction === "pull") document.getElementById("alpha-entry")?.dispatchEvent(new Event(pickupEvent));
      }
      if (hold.direction !== "brush") {
        const slip = hold.strip.querySelector<HTMLElement>(".notice-slip");
        if (slip && hold.direction === "pull" && !reduceMotion()) {
          for (const motion of slip.getAnimations()) motion.cancel();
          slip.style.setProperty("--notice-sway", `${Math.max(-4, Math.min(4, dx * .15))}px`);
          slip.style.setProperty("--notice-lift", `${8 * (1 - Math.exp(-Math.max(0, dy) / 20))}px`);
        }
        return;
      }
    } else if (event.pointerType === "touch" || event.buttons) return;

    // Captured touches keep reporting their first target even several tabs away.
    const hit = hold ? document.elementFromPoint(event.clientX, event.clientY) : event.target as Element;
    const slot = hit?.closest<HTMLElement>(".notice-tab");
    const row = event.currentTarget;
    if (!slot || slot.parentElement !== row || reduceMotion()) {
      previous.current = null;
      return;
    }
    const sample = { index: Number(slot.dataset.index), x: event.clientX, time: event.timeStamp };
    const from = previous.current;
    if (from?.index === sample.index && Math.abs(sample.x - from.x) < 12) return;
    previous.current = sample;
    if (!from || sample.x === from.x) return;

    const box = slot.getBoundingClientRect();
    const lever = Math.max(.18, Math.min(1, (event.clientY - box.top) / box.height));
    const elapsed = Math.max(8, sample.time - from.time);
    const speed = Math.min(1, Math.abs(sample.x - from.x) / elapsed / 1.5);
    const sway = Math.sign(sample.x - from.x) * Math.min(box.width * .16, 3 + speed * 5.5) * lever;
    const lift = (1.3 + speed * 3.5) * lever;
    const crossed = Math.abs(sample.index - from.index);
    const step = Math.sign(sample.index - from.index);
    // Start earlier tabs partway through the same impulse when one fast event
    // spans several slits. This keeps the wake continuous on sparse touch input.
    for (let n = 0; n <= crossed; n++) {
      const strip = row.children[from.index + step * n] as HTMLElement;
      const slip = strip.querySelector<HTMLElement>(".notice-slip");
      if (typeof slip?.animate !== "function" || strip.hasAttribute("data-torn")) continue;
      swing(slip, sway, lift, crossed ? Math.min(130, elapsed) * (1 - n / crossed) : 0);
    }
  }

  function release(event: PointerEvent<HTMLAnchorElement>) {
    const hold = drag.current;
    if (hold?.pointer !== event.pointerId) return;
    drag.current = null;
    const dy = event.clientY - hold.y;
    const distance = Math.hypot(event.clientX - hold.x, dy);
    skipClick.current = event.type !== "pointerup" || hold.direction !== null || distance > 7;
    const slip = hold.strip.querySelector<HTMLElement>(".notice-slip");
    if (event.type === "pointerup" && hold.direction !== "brush" && dy >= 22 &&
        dy >= Math.abs(event.clientX - hold.x)) tear(hold.strip);
    else if (hold.direction === "pull") {
      const field = document.getElementById("alpha-entry");
      if (!field?.hasAttribute("data-flying")) field?.dispatchEvent(new Event(dockEvent));
      if (typeof slip?.animate === "function" && !reduceMotion()) swing(slip, 0, 0, 0);
    }
    slip?.style.removeProperty("--notice-sway");
    slip?.style.removeProperty("--notice-lift");
  }

  function activate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (event.detail && skipClick.current) return;
    const row = event.currentTarget;
    const strip = event.detail ? stripAt(event.target) : Array.from(row.querySelectorAll<HTMLElement>("[data-strip]:not([data-torn])"))
      .find(slot => slot.offsetWidth > 0);
    if (!strip?.hasAttribute("data-torn") && (strip || !event.detail)) tear(strip ?? null);
  }

  return (
    // biome-ignore lint/a11y/useValidAnchor: The same-page link reaches the real email field with or without hydration.
    <a href="#alpha-entry" draggable={false} aria-label="Tear off a tab to enter your email"
      className="notice-tabs relative grid grid-flow-col auto-cols-fr text-wordmark-ink focus-visible:outline-2 focus-visible:outline-offset-2"
      onClick={activate} onPointerDown={begin} onPointerMove={move} onPointerLeave={() => { previous.current = null; }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
      {strips.map(i => (
        <span key={i} className="notice-tab" aria-hidden="true" data-index={i} data-strip={i === 4 ? undefined : i}>
          {i !== 4 && <>
            <span className="notice-slip">
              <span className="notice-stock"><span className="notice-contact">
                <strong>SIGN ME UP</strong>
                <span className="tabular-nums">#{String(i + 1).padStart(2, "0")}</span>
              </span></span>
            </span>
            <span className="notice-grip" />
          </>}
        </span>
      ))}
    </a>
  );
}
