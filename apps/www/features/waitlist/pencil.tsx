"use client";

import { useEffect, useId, useRef, type RefObject } from "react";
import {
  dockEvent, pencilEyes, pencilMark, pencilTip, penTiming, pickupDuration, pickupEvent, pickUpPen, pupilOffset,
  raisedPen, redrawDuration, redrawPen, restingPen, wristTransform, type PencilPose,
} from "./pencil-motion";

// These masks follow the original drawing. Both the nib and the little finger
// belong to the moving hand. The face, glasses, bow and resting arm stay still.
const trim = "M0 0H410V189H338Q338 198 330 205Q317 218 305 207L289 227Q284 231 283 225L281 209Q269 210 260 211Q247 223 230 231L227 239L220 248L209 260H0Z";
const grip = "M260 158.4C249.9 164 240.7 177.1 241.2 189.6C241.7 200.8 249.7 208.1 258.1 209.4L276 211.1L278 239H410V62H300L292 148Q274 144 260 158.4Z";
const behindHand = "M251 143C239 153 235 177 236.6 196C237.6 208 240.8 213.8 244.7 218.8L251.5 223L272 246H410V60H298L291 141Z";

type Phase = "rest" | "pickup" | "hover" | "redraw";

export function WaitlistPencil({ field }: { field: RefObject<HTMLInputElement | null> }) {
  const id = useId();
  const root = useRef<SVGSVGElement>(null);
  const hand = useRef<SVGGElement>(null);
  const line = useRef<SVGPathElement>(null);
  const pupils = useRef<(SVGGElement | null)[]>([]);

  useEffect(() => {
    const art = root.current, brush = hand.current, ink = line.current, input = field.current;
    if (!art || !brush || !ink || !input) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let phase: Phase = "rest", pose: PencilPose = restingPen, start = pose, began = 0;
    let held = false, visible = false, introduced = false, frame = 0, timeout = 0;

    function paint(next: PencilPose, stage: string) {
      pose = next;
      art!.dataset.pencilPhase = stage;
      brush!.setAttribute("transform", wristTransform(next));
      const tip = pencilTip(next);
      for (const [i, eye] of pencilEyes.entries()) {
        const { x, y } = pupilOffset(eye, tip);
        pupils.current[i]?.setAttribute("transform", `translate(${x} ${y})`);
      }
      ink!.setAttribute("stroke-dashoffset", String(1 - next.ink));
      ink!.setAttribute("opacity", next.ink === 0 ? "0" : "1");
    }
    const available = () => visible && !document.hidden && !reduced.matches;
    const request = () => { if (!frame) frame = requestAnimationFrame(tick); };
    function redraw(time: number) { began = time; phase = "redraw"; request(); }
    function tick(time: number) {
      frame = 0;
      const ms = time - began;
      if (phase === "pickup") {
        paint(pickUpPen(start, ms), ms < penTiming.lift ? "lift" : "return");
        if (ms < pickupDuration) request();
        else {
          phase = "hover";
          paint(raisedPen, "hover");
          if (!held) redraw(time);
        }
      } else if (phase === "redraw") {
        if (ms >= redrawDuration) { phase = "rest"; paint(restingPen, "rest"); return; }
        paint(redrawPen(ms), ms < penTiming.land ? "land" : ms < penTiming.land + penTiming.contact ? "contact" : "draw");
        request();
      }
    }
    function pickup() {
      window.clearTimeout(timeout);
      if (!available()) return;
      held = true;
      if (phase === "pickup" || phase === "hover") return;
      start = pose;
      phase = "pickup";
      began = performance.now();
      request();
    }
    function dock() {
      held = false;
      if (phase === "hover") redraw(performance.now());
    }
    function rest() {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
      frame = 0; held = false; phase = "rest";
      paint(restingPen, "rest");
    }
    function visibility() {
      if (!available()) { rest(); return; }
      if (input!.hasAttribute("data-flying")) { pickup(); return; }
      if (!introduced && document.activeElement !== input) {
        window.clearTimeout(timeout);
        timeout = window.setTimeout(() => {
          if (document.activeElement === input) return;
          introduced = true;
          pickup();
          timeout = window.setTimeout(dock, pickupDuration + 125);
        }, 550);
      }
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      visibility();
    });
    io.observe(art);
    const events = new AbortController();
    const options = { signal: events.signal };
    input.addEventListener(pickupEvent, pickup, options);
    input.addEventListener(dockEvent, dock, options);
    input.addEventListener("input", rest, options);
    document.addEventListener("visibilitychange", visibility, options);
    reduced.addEventListener("change", visibility, options);
    return () => { events.abort(); io.disconnect(); window.clearTimeout(timeout); cancelAnimationFrame(frame); };
  }, [field]);

  return (
    <svg ref={root} data-pencil-phase="rest" aria-hidden="true" focusable="false" viewBox="0 0 410 288" width="410" height="288"
      className="notice-illustration pointer-events-none absolute z-1 h-auto max-w-none select-none mix-blend-multiply">
      <defs>
        <clipPath id={id + "-trim"}><path d={trim} /></clipPath>
        <clipPath id={id + "-hand"}><path d={grip} /></clipPath>
        <clipPath id={id + "-cheek"}><path d={behindHand} /></clipPath>
        <clipPath id={id + "-body"}><path d={"M0 0H410V288H0Z" + behindHand} clipRule="evenodd" /></clipPath>
        <image id={id + "-art"} href="/editions/round-four/paper/pud-pencil.webp" width="410" height="288" clipPath={`url(#${id}-trim)`} />
        {pencilEyes.map((eye, i) => (
          <clipPath key={eye.x} id={id + "-pupil-" + i}>
            <ellipse cx={eye.printedX} cy={eye.printedY} rx={eye.rx} ry={eye.ry}
              transform={`rotate(48 ${eye.printedX} ${eye.printedY})`} />
          </clipPath>
        ))}
      </defs>
      <path ref={line} d={pencilMark} fill="none" stroke="var(--color-wordmark-ink)" strokeWidth=".9"
        strokeLinecap="round" vectorEffect="non-scaling-stroke" pathLength="1" strokeDasharray="1 1" />
      <use className="pencil-still" href={"#" + id + "-art"} />
      <g className="pencil-articulated">
        {/* Small, normally occluded edge of the cheek behind the gripping hand.
            Fills are sampled from the raster so the wrist can lift cleanly. */}
        <g clipPath={`url(#${id}-cheek)`}>
          <path d="M221 126H246.7L254.1 145.2C266.3 176.2 271.4 194.2 255.2 209.8Q246.2 219.8 231 229.1L220 232Z"
            fill="#fbe4bf" stroke="#500800" strokeWidth="5.6" strokeLinejoin="round" />
        </g>
        <use href={"#" + id + "-art"} clipPath={`url(#${id}-body)`} />
        <g ref={hand}><use href={"#" + id + "-art"} clipPath={`url(#${id}-hand)`} /></g>
      </g>
      {/* Both wrist treatments share this face, including the still/reduced
          motion pose. The rims and catchlights keep the original printed ink. */}
      {pencilEyes.map((eye, i) => {
        const clip = `url(#${id}-pupil-${i})`;
        const { x, y } = pupilOffset(eye, pencilTip(restingPen));
        return (
          <g key={eye.x}>
            <g clipPath={clip}>
              <use href={"#" + id + "-art"} transform={`translate(${eye.repairX} ${eye.repairY})`} />
            </g>
            <g ref={node => { pupils.current[i] = node; }} transform={`translate(${x} ${y})`}>
              <use href={"#" + id + "-art"} clipPath={clip} />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
