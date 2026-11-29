"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { KeycapButton } from "@/components/keycap";
import { barScenes } from "./orders";
import { guestWalkIn, ignition, paintPint, paintReplay, screen, walkIn } from "./pixel-scene";

type Playback = "ready" | "playing" | "paused" | "finished";
type Position = { index: number; elapsed: number };
type Still = { index: number; speaking: boolean; result: boolean };

const finalIndex = barScenes.length - 1;
const initialPosition = { index: 0, elapsed: barScenes[0].duration - 1 };
const sceneStarts = barScenes.map((_, index) => barScenes.slice(0, index).reduce((sum, scene) => sum + scene.duration, 0));
const monitor = "relative isolate overflow-hidden border-y border-black bg-neutral-900 @container";
const screenClass = "block h-auto w-full [image-rendering:pixelated]";
const playLabel = { ready: "Play", playing: "Pause", paused: "Resume", finished: "Replay" };

function stillAt({ index, elapsed }: Position): Still {
  if (index === finalIndex) return { index, speaking: elapsed >= guestWalkIn, result: elapsed >= ignition };
  const approach = index === 0 ? walkIn : 0;
  return { index, speaking: elapsed >= approach, result: elapsed >= approach + 350 };
}

function Dialogue({ lines, guest }: { lines: readonly string[]; guest: boolean }) {
  const paper = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    const canvas = paper.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx || !canvas) return;
    const computed = getComputedStyle(canvas);
    const ink = computed.getPropertyValue("--color-ink");
    const white = computed.getPropertyValue("--color-white");
    // An inked manga balloon in the same pen and lettering as the GitHub curtain.
    const outline = new Path2D(`M161 133 C153 127 151 117 139 111
      C97 113 57 109 34 96 C12 84 10 67 22 50
      C39 24 85 18 140 18 C190 17 238 26 262 43
      C289 62 284 83 258 98 C239 108 201 114 170 112
      C165 120 164 127 161 133 Z`);
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 300, 140);
    ctx.fillStyle = white;
    ctx.fill(outline);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.7;
    ctx.lineJoin = "round";
    ctx.stroke(outline);
    ctx.fillStyle = ink;
    ctx.fill(new Path2D(`M18 73 Q34 108 96 108 Q37 111 20 86 Z
      M266 48 Q290 66 267 90 Q281 69 266 48 Z`));
  }, []);

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute top-0 aspect-15/7 w-3/5 ${guest ? "left-0" : "left-1/5"}`}>
      <canvas ref={paper} width={600} height={280} className="absolute inset-0 size-full drop-shadow-sm" />
      <div className="absolute top-[46%] left-1/2 flex w-4/5 -translate-1/2 flex-col items-center font-citrustime
        text-center text-[clamp(.625rem,4cqw,1.3rem)] leading-[1.05] whitespace-nowrap text-ink">
        {lines.map(line => <span key={line}>{line}</span>)}
      </div>
    </div>
  );
}

const rules = [
  { condition: "Zero or negative quantity", charge: "$0" },
  { condition: "Item off the menu", charge: "$0" },
  { condition: "Menu item, positive quantity", charge: "Price × qty" },
];

export function BarReplay() {
  const left = useRef<HTMLCanvasElement>(null);
  const right = useRef<HTMLCanvasElement>(null);
  const position = useRef<Position>({ ...initialPosition });
  const reduce = useRef(false);
  const displayed = useRef(stillAt(initialPosition));
  const [frame, setFrame] = useState(displayed.current);
  const [playback, setPlayback] = useState<Playback>("ready");

  const displayFrame = useCallback(() => {
    const { index, elapsed } = position.current;
    const next = stillAt(position.current);
    const prior = displayed.current;
    if (prior.index !== next.index || prior.speaking !== next.speaking || prior.result !== next.result) {
      displayed.current = next;
      setFrame(next);
    }
    const replay = left.current?.getContext("2d");
    const pint = right.current?.getContext("2d");
    if (replay) paintReplay(replay, barScenes[index], index, elapsed, reduce.current);
    if (pint) paintPint(pint, sceneStarts[index] + elapsed, reduce.current || (index === finalIndex && next.result));
  }, []);

  useLayoutEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function readPreference() {
      reduce.current = preference.matches;
      displayFrame();
    }
    readPreference();
    preference.addEventListener("change", readPreference);
    return () => preference.removeEventListener("change", readPreference);
  }, [displayFrame]);

  useEffect(() => {
    if (playback !== "playing") return;
    let lastTime = performance.now();
    let lastPaint = lastTime;
    let animation = 0;
    function tick(now: number) {
      const clock = position.current;
      const duration = barScenes[clock.index].duration;
      clock.elapsed += Math.max(0, Math.min(80, now - lastTime));
      lastTime = now;
      if (clock.elapsed >= duration) {
        if (clock.index === finalIndex) {
          clock.elapsed = duration - 1;
          displayFrame();
          setPlayback("finished");
          return;
        }
        clock.index += 1;
        clock.elapsed -= duration;
        displayFrame();
        lastPaint = now;
      } else if (now - lastPaint >= 80) {
        displayFrame();
        lastPaint = now;
      }
      animation = requestAnimationFrame(tick);
    }
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [displayFrame, playback]);

  function toggle() {
    if (playback === "playing") {
      setPlayback("paused");
      return;
    }
    if (playback === "ready" || playback === "finished") position.current = { index: 0, elapsed: 0 };
    displayFrame();
    setPlayback("playing");
  }

  function step() {
    const index = (position.current.index + 1) % barScenes.length;
    position.current = { index, elapsed: barScenes[index].duration - 1 };
    setPlayback(index === finalIndex ? "finished" : "paused");
    displayFrame();
  }

  const scene = barScenes[frame.index];
  const speech = scene.lines.join(" ");
  const asking = scene.kind === "bathroom";
  const output = asking ? (frame.result ? "The bar catches fire." : "") : (frame.result ? scene.charge : "");
  const mismatch = !asking && frame.result ? scene.mismatch : undefined;

  return (
    <div className="grid min-w-0 gap-2.5 sm:gap-3 lg:grid-cols-2">
      <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 text-white">
        <header className="flex items-baseline justify-between gap-2 px-3 py-2.5 sm:px-4">
          <h3 className="font-pixel text-xl/none font-bold sm:text-2xl/none">Unit tests</h3>
          <span className="font-mono text-xs tabular-nums text-lime-200">{frame.index + 1} / {barScenes.length}</span>
        </header>
        <div aria-hidden="true" className={monitor}>
          <canvas ref={left} {...screen} className={screenClass} />
          {frame.speaking && <Dialogue lines={scene.lines} guest={asking} />}
        </div>
        <div className="flex flex-1 flex-col">
          <p role="status" aria-atomic="true" className="flex min-h-11 flex-wrap items-center justify-between gap-x-3
            border-b border-white/15 px-3 py-2 text-sm sm:px-4">
            <span className="font-mono text-xs text-lime-200">{asking ? "WALK-IN" : "TAB"}</span>
            <span className="sr-only">{frame.speaking ? speech : "Walking into the bar."} </span>
            <strong className="font-mono tabular-nums">
              {output || "—"}
              {!asking && frame.result && (mismatch ? <span className="ml-2 text-red-200">expected {mismatch}</span> :
                <>
                  <span aria-hidden="true" className="ml-2 text-lime-200">✓</span>
                  <span className="sr-only"> Test passes.</span>
                </>)}
            </strong>
          </p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 bg-stone-200 p-2 text-ink sm:px-3">
            <div className="flex gap-2">
              <KeycapButton onClick={toggle} variant="ivory" className="min-w-22">
                <span aria-hidden="true" className="font-mono">{playback === "playing" ? "Ⅱ" : "▶"}</span> {playLabel[playback]}
              </KeycapButton>
              <KeycapButton onClick={step} variant="ivory" aria-label="Next scene">
                Next <span aria-hidden="true" className="font-mono">→</span>
              </KeycapButton>
            </div>
            <div aria-hidden="true" className="ml-auto flex w-14 items-center gap-1 sm:w-24">
              {barScenes.map((scene, index) => (
                <span key={scene.lines[0]} className={`h-2 flex-1 rounded-xs ${index === frame.index ? "bg-lime-700" : "bg-stone-400"}`} />
              ))}
            </div>
          </div>
        </div>
      </article>
      <article className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950 text-white">
        <header className="flex items-baseline justify-between gap-2 px-3 py-2.5 sm:px-4">
          <h3 className="font-pixel text-xl/none font-bold sm:text-2xl/none">Pud properties</h3>
          <span className="shrink-0 font-mono text-xs whitespace-nowrap text-amber-200">{rules.length} proved</span>
        </header>
        <div className={monitor}>
          <canvas ref={right} {...screen} role="img" aria-label="The QA engineer taking a quiet sip of beer" className={screenClass} />
        </div>
        <ul aria-label="Lean-checked rules for each line of an order" className="flex flex-1 flex-col divide-y divide-white/15">
          {rules.map(({ condition, charge }) => (
            <li key={condition} className="flex flex-1 items-center justify-between gap-x-3 px-3 py-2 text-sm sm:px-4">
              <span className="flex items-center gap-2">
                <span aria-hidden="true" className="font-mono font-bold text-amber-200">✓</span> {condition}
              </span>
              <code className="shrink-0 font-semibold text-amber-100">{charge}</code>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
