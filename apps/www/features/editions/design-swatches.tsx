"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { linearSearch } from "./remix/machines/fixtures";

const inputs = [3n, 2n, 7n, -3n, 4n, 7n, 0n, 6n, 5n, 0n, 1n, 2n] as const;
const samples = inputs.map((value, index) => ({
  index,
  value,
  label: String(value).replace("-", "−"),
  bits: Number(BigInt.asUintN(4, value)),
}));
const targets = [7n, 0n, 8n] as const;
const studies = ["Observation", "Signal", "Projection"] as const;
const channels = [8, 4, 2, 1] as const;
const choice = "grid min-h-11 min-w-11 place-items-center whitespace-nowrap border border-black px-2.5 text-xs font-bold hover:bg-zinc-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-checked:bg-black peer-checked:text-white peer-checked:hover:bg-zinc-900 sm:px-3";

type Target = (typeof targets)[number];
type Study = (typeof studies)[number];
type SearchFrame = { target: Target; cursor: number; first: number; running: boolean };

function completedSearch(target: Target): SearchFrame {
  const first = Number(linearSearch(inputs, target));
  return { target, first, cursor: first === -1 ? samples.length - 1 : first, running: false };
}

function readout(frame: SearchFrame) {
  return {
    label: frame.running ? "Scanning index" : frame.first === -1 ? "Target absent" : "First match",
    value: frame.running || frame.first >= 0 ? String(frame.cursor).padStart(2, "0") : "−1",
  };
}

function Playhead({ frame, className }: { frame: SearchFrame; className: string }) {
  return (
    <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 motion-safe:transition-transform motion-safe:duration-100 ${className}`}
      style={{ width: `${100 / samples.length}%`, transform: `translateX(${frame.cursor * 100}%)` }} />
  );
}

function SampleRail({ frame, className, activeCell }: { frame: SearchFrame; className: string; activeCell: string }) {
  return (
    <ol aria-label="Search inputs in index order" className={`grid grid-cols-12 ${className}`}>
      {samples.map(({ index, label }) => (
        <li key={index} aria-label={`Index ${index}, ${label}`}
          data-cursor={index === frame.cursor || undefined}
          className={`grid min-w-0 gap-1 border-s border-current/15 py-2 text-center tabular-nums first:border-s-0 ${activeCell}`}>
          <span className="text-xs opacity-65">{String(index).padStart(2, "0")}</span>
          <span className="text-sm leading-none font-bold">{label}</span>
        </li>
      ))}
    </ol>
  );
}

function Signal({ frame }: { frame: SearchFrame }) {
  const { label, value } = readout(frame);

  return (
    <section aria-label="Signal" className="border border-black bg-white">
      <div className="flex min-h-33 items-end justify-between gap-2 px-4 py-5 sm:min-h-44 sm:px-8 sm:py-7 lg:px-10">
        <div className="min-w-0">
          <p className="mb-2 text-xs">linearSearch</p>
          <h2 className="text-4xl leading-none font-bold tracking-tighter sm:text-6xl lg:text-7xl">{label}</h2>
        </div>
        <p className="font-sans text-6xl leading-12 font-black tracking-tighter tabular-nums sm:text-8xl sm:leading-19 lg:text-9xl lg:leading-25">{value}</p>
      </div>
      <figure className="bg-black px-4 pt-4 pb-3 text-white sm:px-8 sm:pt-5 lg:px-10">
        <figcaption className="mb-3 text-xs sm:mb-4">Input signal · 4-bit signed</figcaption>
        <div aria-hidden="true" className="swatch-signal relative grid border-y border-white/30">
          {channels.map(bit => (
            <div key={bit} className="grid grid-cols-12 border-b border-white/20 last:border-b-0">
              {samples.map(({ bits, index }) => {
                const high = Boolean(bits & bit);
                const edge = index > 0 && Boolean(samples[index - 1].bits & bit) !== high;
                return (
                  <span key={index} className="relative h-9 sm:h-13 lg:h-15">
                    <span className={`absolute inset-x-0 h-2.5 bg-white sm:h-4 ${high ? "top-2" : "bottom-2"}`} />
                    {edge && <span className="absolute inset-y-2 left-0 w-2 bg-white sm:w-3" />}
                  </span>
                );
              })}
            </div>
          ))}
          <Playhead frame={frame} className="bg-vermilion/20 after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:bg-vermilion" />
        </div>
        <SampleRail frame={frame} className="text-white" activeCell="data-cursor:bg-vermilion data-cursor:text-black" />
      </figure>
    </section>
  );
}

function Observation({ frame }: { frame: SearchFrame }) {
  const { label, value } = readout(frame);

  return (
    <section aria-label="Observation" className="metal-tray p-3.5 sm:p-5">
      <div className="overflow-hidden rounded-sm border border-black bg-teal-950 text-teal-50 shadow-sm shadow-black/55">
        <div className="swatch-chamber relative isolate grid min-h-67 place-items-center overflow-hidden sm:min-h-94 lg:min-h-106">
          <div aria-hidden="true" className="swatch-chamber-back absolute" />
          <div aria-hidden="true" className="swatch-glass-reflection absolute inset-x-0 top-4/5 bottom-0 overflow-hidden text-center">
            <span className="swatch-glass-digits block font-bold tracking-tighter tabular-nums">{value}</span>
          </div>
          <Playhead frame={frame} className="swatch-glass-beam" />
          <div className="relative flex flex-col items-center gap-1 py-10 sm:gap-2">
            <p className="swatch-glass-digits font-bold tracking-tighter tabular-nums">{value}</p>
            <h2 className="relative px-2 py-1 text-xs text-teal-50">{label}</h2>
          </div>
        </div>
        <SampleRail frame={frame} className="border-t border-teal-200/50 bg-teal-950" activeCell="data-cursor:bg-teal-100 data-cursor:text-teal-950" />
      </div>
    </section>
  );
}

function Projection({ frame }: { frame: SearchFrame }) {
  const { label, value } = readout(frame);
  const angle = 360 / samples.length;

  return (
    <section aria-label="Projection" className="swatch-projection grid items-center gap-1 border border-stone-800 px-5 pt-5 pb-3 text-orange-50 sm:grid-cols-2 sm:gap-5 sm:px-8 sm:py-7 lg:px-14">
      <div className="flex items-end justify-between gap-3 sm:block">
        <div>
          <h2 className="text-sm text-amber-200 sm:text-base">{label}</h2>
          <p className="hidden text-xs text-orange-200/70 sm:mt-3 sm:block">Input magnitude by index</p>
        </div>
        <p className="swatch-projection-digits font-bold tracking-tighter tabular-nums sm:mt-6">{value}</p>
      </div>
      <div className="swatch-projection-dial relative mx-auto aspect-square w-full max-w-116 overflow-hidden">
        <div aria-hidden="true" className="swatch-dial-sweep absolute inset-0"
          style={{ "--swatch-sweep": `${angle * (frame.cursor + 1)}deg` } as CSSProperties} />
        <ol aria-label="Input magnitude by index" className="absolute inset-0">
          {samples.map(({ index, value, label }) => (
            <li key={index} aria-label={`Index ${index}, ${label}`}
              data-current={index === frame.cursor || undefined}
              data-negative={value < 0n || undefined}
              className="swatch-dial-sample text-amber-200/80 data-current:text-amber-50"
              style={{ "--swatch-angle": `${index * angle}deg`, "--swatch-length": `${Math.abs(Number(value)) * 1.85}%` } as CSSProperties}>
              <span aria-hidden="true" className="swatch-dial-bar" />
              <span className="swatch-dial-label text-xs leading-none font-bold">{label}</span>
            </li>
          ))}
        </ol>
        <span aria-hidden="true" className="swatch-dial-needle absolute inset-0 motion-safe:transition-transform motion-safe:duration-100"
          style={{ transform: `rotate(${frame.cursor * angle}deg)` }} />
      </div>
    </section>
  );
}

export function DesignSwatches() {
  const [study, setStudy] = useState<Study>(studies[0]);
  const [frame, setFrame] = useState(() => completedSearch(targets[0]));

  useEffect(() => {
    if (!frame.running) return;
    const end = frame.first === -1 ? samples.length - 1 : frame.first;
    const timer = window.setTimeout(() => {
      setFrame(current => current === frame
        ? { ...frame, cursor: Math.min(frame.cursor + 1, end), running: frame.cursor < end }
        : current);
    }, 115);
    return () => window.clearTimeout(timer);
  }, [frame]);

  function play(target: Target) {
    const latest = completedSearch(target);
    setFrame(window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? latest
      : { ...latest, cursor: 0, running: true });
  }

  return (
    <div className="font-mono">
      <div className="my-3 flex flex-wrap items-center justify-between gap-2 sm:mt-4 sm:mb-3">
        <fieldset className="flex min-w-0 flex-wrap gap-1.5">
          <legend className="sr-only">Study</legend>
          {studies.map(name => (
            <label key={name} className="relative cursor-pointer">
              <input type="radio" name="swatch-study" className="peer sr-only" checked={study === name} onChange={() => setStudy(name)} />
              <span className={choice}>{name}</span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-wrap items-center gap-2">
          <fieldset className="flex min-w-0 items-center gap-1.5">
            <legend className="sr-only">Search target</legend>
            <span aria-hidden="true" className="mr-1 text-xs">Target</span>
            {targets.map(target => (
              <label key={String(target)} className="relative cursor-pointer">
                <input type="radio" name="swatch-target" className="peer sr-only" checked={frame.target === target} onChange={() => play(target)} />
                <span className={choice}>{String(target)}n</span>
              </label>
            ))}
          </fieldset>
          <button type="button" className="min-h-11 px-2 text-xs font-bold underline decoration-zinc-400 underline-offset-4 hover:decoration-black focus-visible:outline-2"
            onClick={() => play(frame.target)}>Replay <span aria-hidden="true">↻</span></button>
        </div>
      </div>
      <p role="status" className="sr-only">
        {frame.running ? "" : frame.first === -1 ? "Target absent. Result is minus one." : `First matching index ${frame.first}.`}
      </p>
      {study === "Signal" && <Signal frame={frame} />}
      {study === "Observation" && <Observation frame={frame} />}
      {study === "Projection" && <Projection frame={frame} />}
    </div>
  );
}
