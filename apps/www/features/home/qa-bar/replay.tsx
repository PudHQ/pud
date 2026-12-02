"use client";

import { display } from "@/app/fonts";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { dmg, testboyScreen } from "./dmg-display";
import { bar, isDirection, type Control, type Game, type Model, newGame, play, quoteRules, readout, stool } from "./game";
import { Handheld } from "./handheld";
import { barScenes } from "./orders";
import { displayReadout, ignition, paintGame, screen } from "./pixel-scene";
import styles from "./showdown.module.css";

type DebugWindow = Window & {
  render_game_to_text?: () => string;
  advanceTime?: (ms: number) => void | Promise<void>;
  __vt_pending?: Set<unknown>;
};

const stepTime = 75;

function useGame(model: Model) {
  const [game, setGame] = useState(() => newGame(model));
  const [pressed, setPressed] = useState<readonly Control[]>([]);
  const current = useRef(game);
  const inputs = useRef(new Map<string, Control>());
  const repeatTime = useRef(0);

  const act = useCallback((input: Control) => {
    const next = play(current.current, input);
    if (next === current.current) return;
    current.current = next;
    setGame(next);
  }, []);

  const advance = useCallback((ms: number) => {
    const direction = Array.from(inputs.current.values()).findLast(isDirection);
    if (!direction) return;
    repeatTime.current += ms;
    while (repeatTime.current >= stepTime) {
      repeatTime.current -= stepTime;
      act(direction);
    }
  }, [act]);

  function hold(control: Control, source: string) {
    if (inputs.current.has(source)) return;
    inputs.current.set(source, control);
    setPressed(Array.from(inputs.current.values()));
    if (isDirection(control)) repeatTime.current = -80;
    act(control);
  }

  function release(source: string) {
    if (!inputs.current.delete(source)) return;
    setPressed(Array.from(inputs.current.values()));
  }

  const clear = useCallback(() => {
    if (!inputs.current.size) return;
    inputs.current.clear();
    setPressed([]);
  }, []);

  useEffect(() => {
    function whenHidden() { if (document.hidden) clear(); }
    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", whenHidden);
    return () => {
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", whenHidden);
    };
  }, [clear]);

  const moving = pressed.some(isDirection);
  useEffect(() => {
    if (!moving || (import.meta.env.DEV && (window as DebugWindow).__vt_pending)) return;
    const id = window.setInterval(() => advance(stepTime), stepTime);
    return () => window.clearInterval(id);
  }, [advance, moving]);

  const snapshot = useCallback(() => {
    const state = current.current;
    const scene = state.dialogue === null ? undefined : barScenes[state.dialogue];
    return {
      mode: state.mode, panel: state.panel, progress: state.progress,
      player: { x: state.x, y: state.y }, goal: state.model === "pudboy-color" && state.progress ? stool : bar,
      dialogue: scene?.lines.join(" "), ...readout(state),
    };
  }, []);

  return { game, pressed, hold, release, clear, advance, snapshot };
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
    <div aria-hidden="true" className={`pointer-events-none absolute top-0 aspect-15/7 w-2/3 ${guest ? "left-0" : "left-1/5"}`}>
      <canvas ref={paper} width={600} height={280} className="absolute inset-0 size-full drop-shadow-sm" />
      <div className="absolute top-[46%] left-1/2 flex w-4/5 -translate-1/2 flex-col items-center font-citrustime
        text-center text-[clamp(.54rem,5.45cqw,.86rem)] leading-[1.02] whitespace-nowrap text-ink">
        {lines.map(line => <span key={line}>{line}</span>)}
      </div>
    </div>
  );
}

function Guide({ color, progress }: { color: boolean; progress: number }) {
  return (
    <section aria-label={color ? "Three Lean-checked quote rules" : "Order progress"}
      className={color ? "absolute inset-0 z-10 grid content-center gap-2 bg-amber-100 p-2 font-pixel leading-none text-stone-950" : "sr-only"}>
      <strong className="text-[max(.83rem,8.6cqw)] font-bold">{color ? "Quote rules" : "Order checks"}</strong>
      {color ? (
        <dl className="grid gap-1.5 text-[max(.59rem,6cqw)]">
          {quoteRules.map(({ condition, charge }) => (
            <div key={condition} className="flex items-baseline justify-between gap-x-1 border-b border-amber-950/20 pb-0.5">
              <dt>{condition}</dt><dd className="shrink-0 font-bold">{charge}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="max-w-36 text-[max(.66rem,6.9cqw)]">
          {Math.min(progress, 6)}/6 orders checked. At the bar, press A for the next order.
        </p>
      )}
      <p className="font-mono text-[max(.48rem,4.45cqw)] font-semibold">B / SELECT · Close</p>
    </section>
  );
}

function Screen({ game }: { game: Game }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shot = useRef({ mode: game.mode, elapsed: 0 });
  const [fireRevealed, setFireRevealed] = useState(false);
  const color = game.model === "pudboy-color";
  const scene = game.dialogue === null ? undefined : barScenes[game.dialogue];
  const result = displayReadout(game, fireRevealed);
  const speaking = scene && (scene.kind !== "bathroom" || fireRevealed);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx) return;
    const context = ctx;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const effect = game.mode === "fire" || game.mode === "cheers";
    if (shot.current.mode !== game.mode) shot.current = { mode: game.mode, elapsed: 0 };
    const position = shot.current;
    let frame = 0;
    function paint() {
      cancelAnimationFrame(frame);
      const reduced = preference.matches;
      const duration = game.mode === "fire" ? 2100 : 2350;
      const animated = effect && !reduced && position.elapsed < duration;
      const begin = performance.now() - position.elapsed;
      let lastPaint = position.elapsed - 84;
      setFireRevealed(game.mode === "fire" && (!animated || position.elapsed >= ignition));
      function tick(now: number) {
        const elapsed = now - begin;
        position.elapsed = elapsed;
        if (elapsed - lastPaint >= 83 || elapsed >= duration) {
          paintGame(context, game, elapsed, false);
          lastPaint = elapsed;
          if (game.mode === "fire" && elapsed >= ignition) setFireRevealed(true);
        }
        if (elapsed < duration) frame = requestAnimationFrame(tick);
      }
      if (animated) tick(performance.now());
      else {
        position.elapsed = effect ? duration : 0;
        paintGame(context, game, position.elapsed, reduced);
      }
    }
    paint();
    preference.addEventListener("change", paint);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener("change", paint);
    };
  }, [game]);

  const status = (
    <div role="status" aria-atomic="true" className={color ?
      "grid flex-1 content-center gap-y-1 border-t border-current/30 px-1.5 py-0.5 text-center" : "sr-only"}>
        {speaking && <span className="sr-only">{scene.lines.join(" ")} </span>}
        <strong className="font-pixel text-[max(.66rem,7.5cqw)] leading-none font-bold">{result.title}</strong>
        {!!result.action && <span className="font-mono text-[max(.51rem,5.13cqw)] leading-none font-semibold uppercase tracking-tight opacity-90">{result.action}</span>}
    </div>
  );
  const guide = game.panel === "guide" && <Guide color={color} progress={game.progress} />;
  if (!color) return (
    <div className="relative size-full">
      <div aria-hidden="true" className="size-full">
        <canvas data-game-screen ref={canvas} {...testboyScreen} className="block size-full pixelated" style={{ backgroundColor: dmg.paper }} />
      </div>
      {status}
      {guide}
    </div>
  );

  return (
    <div className="@container relative flex size-full flex-col bg-stone-950 text-amber-100">
      <div aria-hidden="true" className="relative">
        <canvas data-game-screen ref={canvas} {...screen} className="block h-auto w-full pixelated" />
        {speaking && <Dialogue lines={scene.lines} guest={scene.kind === "bathroom"} />}
      </div>
      {status}
      {guide}
    </div>
  );
}

function Cabinet({ controller }: { controller: ReturnType<typeof useGame> }) {
  const { game, pressed, hold, release, clear } = controller;
  const color = game.model === "pudboy-color";
  return (
    <figure data-way={color ? "pud" : "tests"} className={`${styles.contender} grid min-w-0 content-start justify-items-center gap-2.5 sm:gap-4`}>
      <figcaption className={`${styles.plate} flex flex-wrap items-baseline justify-center gap-x-2 px-3 py-1.5 text-center`}>
        <span className={`${display.className} text-xl/none tracking-tight`}>{color ? "New way" : "Old way"}</span>
        <span className="font-mono text-xs font-bold">{color ? "Pud + Lean" : "Unit tests"}</span>
      </figcaption>
      <Handheld model={game.model} active={game.mode !== "ready"} pressed={pressed}
        hold={hold} release={release} clear={clear}>
        <Screen game={game} />
      </Handheld>
    </figure>
  );
}

export function BarReplay() {
  const testboy = useGame("testboy");
  const pudboy = useGame("pudboy-color");
  const { advance: advanceTest, snapshot: testState } = testboy;
  const { advance: advancePud, snapshot: pudState } = pudboy;

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const browser = window as DebugWindow;
    const previousAdvance = browser.advanceTime;
    browser.render_game_to_text = () => JSON.stringify({
      coordinates: "Pixels from the upper left of each bar screen",
      testboy: testState(), pudboyColor: pudState(),
    });
    browser.advanceTime = async (ms: number) => {
      advanceTest(ms);
      advancePud(ms);
      await previousAdvance?.(ms);
    };
    return () => {
      delete browser.render_game_to_text;
      browser.advanceTime = previousAdvance;
    };
  }, [advancePud, advanceTest, pudState, testState]);

  return (
    <>
      <div className={`${styles.match} home-case relative isolate`}>
        <div aria-hidden="true" className={styles.field} />
        <div className={`${styles.contenders} home-inner relative grid items-start md:grid-cols-2`}>
          <Cabinet controller={testboy} />
          <span aria-hidden="true" className={`${display.className} ${styles.versus}`}>VS</span>
          <Cabinet controller={pudboy} />
        </div>
      </div>
      <p className="home-inner mx-auto mt-3 hidden w-fit pb-1 text-center font-mono text-xs text-stone-700 pointer-fine:block">
        <kbd>↑ ↓ ← →</kbd> Move · <kbd>X</kbd> A · <kbd>Z</kbd> B · <kbd>Enter</kbd> Start · <kbd>S</kbd> Select
      </p>
    </>
  );
}
