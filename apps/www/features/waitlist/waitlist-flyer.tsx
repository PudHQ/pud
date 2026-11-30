"use client";

import { type MouseEvent, type PointerEvent, useEffect, useRef } from "react";
import { flyPaper } from "./paper-flight";

const strips = Array.from({ length: 24 }, (_, index) => index);
const reduceMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

function stripAt(target: EventTarget) {
  return target instanceof Element ? target.closest<HTMLElement>("[data-strip]") : null;
}

type Pull = { strip: HTMLElement; pointer: number; x: number; y: number };
type Brush = { index: number; x: number; time: number };

// Each crossed strip carries its own impulse. Skipped strips start farther
// into their swing, so even a fast pointer leaves a continuous, decaying wake.
function brush(row: HTMLElement, from: Brush, to: Brush, y: number) {
  const dx = to.x - from.x;
  if (!dx || reduceMotion()) return;
  const bounds = row.getBoundingClientRect();
  const lever = Math.max(0, Math.min(1, (y - bounds.top) / bounds.height));
  const elapsed = Math.max(8, to.time - from.time);
  const speed = Math.min(1, Math.abs(dx) / elapsed / 1.7);
  const angle = -Math.sign(dx) * (2.5 + 8 * speed) * (0.24 + 0.76 * lever);
  const step = to.index > from.index ? 1 : -1;
  for (let i = from.index + step; i !== to.index + step; i += step) {
    const strip = row.children[i] as HTMLElement;
    const slip = strip.querySelector<HTMLElement>(".notice-slip");
    if (!slip || strip.hasAttribute("data-torn")) continue;
    const start = getComputedStyle(slip).transform;
    for (const a of slip.getAnimations()) a.cancel();
    const pose = (swing: number, bend: number) =>
      `perspective(260px) rotateX(${bend}deg) rotateZ(calc(var(--tab-swing, 0deg) + ${swing}deg))`;
    const swing = slip.animate([
      { transform: start, easing: "cubic-bezier(.18,.75,.35,1)" },
      { transform: pose(angle, 4 + 9 * speed), offset: 0.23, easing: "ease-in-out" },
      { transform: pose(-0.22 * angle, 2), offset: 0.62, easing: "ease-out" },
      { transform: pose(0, 0) },
    ], { duration: 510 });
    swing.currentTime = Math.min(180, elapsed) * Math.abs((to.index - i) / (to.index - from.index));
  }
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
    input.dataset.paper = "";
    // Visibility keeps the original geometry measurable for the flight.
    strip.dataset.torn = "";
    if (reduceMotion() || typeof slip.animate !== "function") return;
    input.dataset.flying = "";
    const stop = flyPaper(slip, input, () => {
      delete input.dataset.flying;
      flight.current = null;
    });
    if (input.hasAttribute("data-flying")) flight.current = stop;
  }

  function begin(event: PointerEvent<HTMLAnchorElement>) {
    const strip = stripAt(event.target);
    if (!event.isPrimary || event.button !== 0) return;
    skipClick.current = false;
    if (!strip || strip.hasAttribute("data-torn") || document.getElementById("alpha-entry")?.tagName !== "INPUT") return;
    previous.current = null;
    drag.current = { strip, pointer: event.pointerId, x: event.clientX, y: event.clientY };
    for (const animation of strip.querySelector(".notice-slip")?.getAnimations() ?? []) animation.cancel();
    strip.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent<HTMLAnchorElement>) {
    if (!event.isPrimary) return;
    const hold = drag.current;
    if (hold?.pointer === event.pointerId) {
      const distance = Math.max(0, event.clientY - hold.y);
      const bend = 1 - Math.exp(-distance / 25);
      const sideways = Math.max(-1, Math.min(1, (event.clientX - hold.x) / 30));
      hold.strip.style.setProperty("--tab-curl", `${24 * bend}deg`);
      hold.strip.style.setProperty("--tab-swing", `${4 * sideways}deg`);
      return;
    }
    if (event.pointerType === "touch" || event.buttons) return;
    const slot = (event.target as Element).closest<HTMLElement>(".notice-tab");
    if (!slot) return;
    const sample = { index: Number(slot.dataset.index), x: event.clientX, time: event.timeStamp };
    if (previous.current && previous.current.index !== sample.index) {
      brush(event.currentTarget, previous.current, sample, event.clientY);
    }
    previous.current = sample;
  }

  function release(event: PointerEvent<HTMLAnchorElement>) {
    const hold = drag.current;
    if (hold?.pointer !== event.pointerId) return;
    drag.current = null;
    const dy = event.clientY - hold.y;
    const distance = Math.hypot(event.clientX - hold.x, dy);
    skipClick.current = event.type !== "pointerup" || distance > 7;
    if (event.type === "pointerup" && dy >= 22) tear(hold.strip);
    hold.strip.style.removeProperty("--tab-curl");
    hold.strip.style.removeProperty("--tab-swing");
  }

  function activate(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    if (event.detail && skipClick.current) return;
    const row = event.currentTarget;
    const strip = event.detail ? stripAt(event.target) : Array.from(row.querySelectorAll<HTMLElement>("[data-strip]:not([data-torn])"))
      .find(slot => slot.offsetWidth > 0);
    if (strip || !event.detail) tear(strip ?? null);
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
            <span className="notice-slip"><span className="notice-contact">pud.dev</span></span>
            <span className="notice-grip" />
          </>}
        </span>
      ))}
    </a>
  );
}
