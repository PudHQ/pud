"use client";

import { display, wordmark } from "@/app/fonts";
import { type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { EntranceInk, MaterialEdge } from "../entrance-mark";
import { dmg, testboyScreen } from "./dmg-display";
import { bar, canWalk, isDirection, type Control, type Game, type Model, gameScene, nearestStool, newGame, play, quoteRules, readout } from "./game";
import { Handheld } from "./handheld";
import { type Flavor, taps, testOrderCount } from "./orders";
import { displayReadout, ignition, paintGame, screen } from "./pixel-scene";
import styles from "./showdown.module.css";

type DebugWindow = Window & {
  render_game_to_text?: () => string;
  advanceTime?: (ms: number) => void | Promise<void>;
  __vt_pending?: Set<unknown>;
};

const stepTime = 75;

type VisibleReadout = ReturnType<typeof readout> & { dialogue?: string };
type Report = (game: Game, reading: VisibleReadout) => void;

function useGame(model: Model) {
  const [game, setGame] = useState(() => newGame(model));
  const [pressed, setPressed] = useState<readonly Control[]>([]);
  const current = useRef(game);
  const displayed = useRef<{ game: Game; reading: VisibleReadout } | null>(null);
  const report: Report = useCallback((game, reading) => { displayed.current = { game, reading }; }, []);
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
    if (!direction || !canWalk(current.current)) return;
    repeatTime.current += ms;
    while (repeatTime.current >= stepTime) {
      repeatTime.current -= stepTime;
      act(direction);
    }
  }, [act]);

  function hold(control: Control, source: string) {
    if (inputs.current.has(source)) return;
    // A held direction belongs to the previous screen. Choosing a tap or
    // opening the guide must never walk the player past the next prompt.
    if (!isDirection(control)) {
      for (const [key, held] of inputs.current) if (isDirection(held)) inputs.current.delete(key);
    }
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
    const scene = gameScene(state);
    const actual = displayed.current?.game === state ? displayed.current.reading : undefined;
    return {
      mode: state.mode, panel: state.panel, progress: state.progress,
      player: { x: state.x, y: state.y }, goal: state.drink !== null ? nearestStool(state) : bar,
      choice: state.choice === null ? null : taps[state.choice].name,
      drink: state.drink === null ? null : taps[state.drink].name,
      ...(actual ?? { ...readout(state), dialogue: state.panel === "play" ? scene?.lines.join(" ") : undefined }),
    };
  }, []);

  function pick(flavor: Flavor, pour: boolean) {
    if (current.current.panel !== "play" || current.current.choice === null) return;
    if (current.current.choice !== flavor) act("right");
    if (pour) act("a");
  }

  function enterCase() {
    const state = current.current;
    if (state.panel === "pause" || (state.mode === "ready" && state.panel === "play")) act("start");
  }

  return { game, pressed, hold, release, clear, advance, snapshot, pick, report, enterCase };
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

const guidePostscript = "The proof covers prices. For the bathroom, ask the bartender.";

function guideDetails(game: Game) {
  if (game.model === "pudboy-color") {
    const rules = quoteRules.map(rule => `${rule.condition}, ${rule.charge}.`).join(" ");
    return `For every integer item code and quantity. ${rules}${game.mode === "cheers" ? " " + guidePostscript : ""}`;
  }
  return game.mode === "fire"
    ? "All six receipts passed. Asking for the bathroom never calls the till."
    : `${Math.min(game.progress, testOrderCount)} of ${testOrderCount} orders checked. Walk to the counter and press A to check each order.`;
}

function Guide({ game }: { game: Game }) {
  const color = game.model === "pudboy-color";
  if (!color) return null;
  return (
    <section aria-label="Lean-checked pricing rules"
      className="absolute inset-0 z-10 grid content-center gap-[3cqw] bg-amber-100 px-[4cqw] font-pixel leading-none text-stone-950">
      <strong className="text-[max(.83rem,9cqw)] font-bold">Pricing rules</strong>
      <p className="font-mono text-[max(.5rem,4.7cqw)] font-semibold leading-tight">For any integer item code and quantity</p>
      <dl className="grid gap-[2.3cqw] text-[max(.62rem,6.35cqw)]">
        {quoteRules.map(({ condition, charge }) => (
          <div key={condition} className="flex items-baseline justify-between gap-x-1 border-b border-amber-950/25 pb-[1.5cqw]">
            <dt className="text-balance">{condition}</dt><dd className="shrink-0 font-bold">{charge}</dd>
          </div>
        ))}
      </dl>
      {game.mode === "cheers" && <p className="font-mono text-[max(.5rem,4.7cqw)] leading-tight">{guidePostscript}</p>}
      <p className="font-mono text-[max(.48rem,4.45cqw)] font-bold">B / SELECT · Back</p>
    </section>
  );
}

type Pick = (flavor: Flavor, pour: boolean) => void;

function TapList({ choice, pick }: { choice: Flavor; pick: Pick }) {
  const list = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = list.current;
    return () => {
      if (node?.contains(document.activeElement)) node.closest<HTMLElement>("[data-model]")?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <section ref={list} aria-label="Kombucha on tap" className="absolute inset-0 z-10 grid content-center gap-[2cqw] bg-stone-950 px-[5cqw] font-pixel text-amber-100">
      <strong className="text-[max(.8rem,8.7cqw)] leading-none">Kombucha on tap</strong>
      <div className="my-[1.4cqw] grid gap-[1cqw] border-y border-amber-200/35 py-[2cqw]">
        {taps.map((tap, index) => (
          <button type="button" key={tap.name} data-flavor={index} aria-label={`Pour ${tap.name.toLowerCase()} kombucha, ${tap.charge}`}
            onFocus={() => pick(index as Flavor, false)}
            onClick={event => {
              event.currentTarget.closest<HTMLElement>("[data-model]")?.focus({ preventScroll: true });
              pick(index as Flavor, true);
            }}
            onKeyDown={event => {
              if (!event.key.startsWith("Arrow")) return;
              event.preventDefault();
              event.stopPropagation();
              if (event.repeat) return;
              const next = index === 0 ? 1 : 0;
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-flavor="${next}"]`)?.focus({ preventScroll: true });
            }}
            className={`flex min-h-[14cqw] cursor-pointer items-center justify-between px-[2cqw] text-[max(.75rem,7.7cqw)] leading-none focus-visible:outline-2 focus-visible:outline-amber-100 ${choice === index ? "bg-amber-200 text-stone-950" : "text-amber-100"}`}>
            <span><span aria-hidden="true" className="me-[2cqw] inline-block w-[3cqw]">{choice === index ? "›" : ""}</span>{tap.name}</span>
            <strong>{tap.charge}</strong>
          </button>
        ))}
      </div>
      <p className="flex flex-wrap justify-between gap-x-[2cqw] font-mono text-[max(.5rem,4.6cqw)] leading-tight font-bold">
        <span className="whitespace-nowrap">↕ Pick</span><span className="whitespace-nowrap">A Pour</span><span className="whitespace-nowrap">B Back</span>
      </p>
    </section>
  );
}

function Screen({ game, pick, report }: { game: Game; pick: Pick; report: Report }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const shot = useRef({ mode: game.mode, elapsed: 0 });
  const [fireRevealed, setFireRevealed] = useState(false);
  const color = game.model === "pudboy-color";
  const scene = gameScene(game);
  const result = displayReadout(game, fireRevealed);
  const speaking = game.panel === "play" && scene && (scene.kind !== "bathroom" || fireRevealed);
  const dialogue = speaking ? scene.lines.join(" ") : undefined;
  useLayoutEffect(() => {
    report(game, { title: result.title, action: result.action, dialogue });
  }, [game, result.title, result.action, dialogue, report]);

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
      const animated = effect && game.panel === "play" && !reduced && position.elapsed < duration;
      const begin = performance.now() - position.elapsed;
      let lastPaint = position.elapsed - 84;
      setFireRevealed(game.mode === "fire" && (reduced || position.elapsed >= ignition));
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
        position.elapsed = effect ? (reduced ? duration : position.elapsed) : 0;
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
        {dialogue && <span className="sr-only">{dialogue} </span>}
        <strong className="font-pixel text-[max(.66rem,7.5cqw)] leading-none font-bold">{result.title}</strong>
        {game.panel === "guide" && <span className="sr-only">{guideDetails(game)} </span>}
        {!!result.action && <span className="font-mono text-[max(.51rem,5.13cqw)] leading-none font-semibold uppercase tracking-tight opacity-90">{result.action}</span>}
    </div>
  );
  const guide = game.panel === "guide" && <Guide game={game} />;
  if (!color) return (
    <div className="relative size-full">
      <div aria-hidden="true" className="size-full">
        <canvas data-game-screen ref={canvas} {...testboyScreen} className="block size-full pixelated" style={{ background: `url(/qa-bar/testboy-title.png) center / 100% 100% no-repeat ${dmg.paper}` }} />
      </div>
      {status}
      {guide}
    </div>
  );

  return (
    <div className="@container relative flex size-full flex-col bg-stone-950 text-amber-100">
      <div aria-hidden="true" className="relative">
        <canvas data-game-screen ref={canvas} {...screen} className="block h-auto w-full pixelated" style={{ background: "url(/qa-bar/pudboy-title.png) center / 100% 100% no-repeat" }} />
        {speaking && <Dialogue lines={scene.lines} guest={scene.kind === "bathroom"} />}
      </div>
      {status}
      {game.panel === "play" && game.choice !== null && <TapList choice={game.choice} pick={pick} />}
      {guide}
    </div>
  );
}

function Cabinet({ controller, active, engage }: {
  controller: ReturnType<typeof useGame>; active: Model | null; engage: (model: Model, focused: boolean) => void;
}) {
  const { game, pressed, hold, release, clear } = controller;
  const color = game.model === "pudboy-color";
  return (
    <figure data-home-entrance data-way={color ? "pud" : "tests"} className={`${styles.contender} grid min-w-0 items-start justify-items-center`}>
      <figcaption className={`${styles.caption} min-w-0 justify-self-stretch text-ink`}>
        <div className={`flex items-center ${styles.captionLine}`}>
          <h3 data-home-cue="imprint" className={`${display.className} ${styles.way} ${color ? styles.gold : styles.ink}`}>
            {color ? <span className={styles.foil}><EntranceInk>New way</EntranceInk></span> : <EntranceInk className={styles.stamp}>Old way</EntranceInk>}
          </h3>
          <span className={`${styles.plate} shrink-0 font-mono whitespace-nowrap`}>
            <MaterialEdge material={color ? "foil" : "metal"} />
            <span className={styles.prefix}>With</span>{" "}
            <strong className={styles.subject}>{color
              ? <><img src="/pud.svg" width="18" height="18" alt="" draggable={false} />
                <span className={`${wordmark.className} font-wordmark font-variation-wordmark`}>Pud</span></>
              : "Unit Tests"}</strong>
          </span>
        </div>
        <p className="mt-2 max-w-[34ch] text-sm leading-snug sm:text-base">
          {color ? "Ginger or hibiscus? Lean has checked the till’s three pricing rules. Order a mug and take a seat." : "The kombucha bar opens in a minute. Put six orders through the till before the first customer arrives."}
        </p>
      </figcaption>
      <Handheld model={game.model} active={active === game.model} pressed={pressed}
        awaitingPlay={game.panel === "pause" || (game.mode === "ready" && game.panel === "play")}
        menuOpen={game.panel === "guide" || game.choice !== null}
        engage={focused => engage(game.model, focused)} enterCase={controller.enterCase}
        hold={hold} release={release} clear={clear}>
        <Screen game={game} pick={controller.pick} report={controller.report} />
      </Handheld>
    </figure>
  );
}

export function BarReplay() {
  const testboy = useGame("testboy");
  const pudboy = useGame("pudboy-color");
  const [active, setActive] = useState<Model | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const { advance: advanceTest, snapshot: testState } = testboy;
  const { advance: advancePud, snapshot: pudState } = pudboy;

  function engage(model: Model, focused: boolean) {
    if (focused) {
      (model === "testboy" ? pudboy : testboy).clear();
      setActive(model);
    } else setActive(previous => previous === model ? null : previous);
  }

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

  function lightDivider(event: PointerEvent<HTMLDivElement>) {
    const surface = field.current;
    if (event.pointerType === "touch" || !surface) return;
    const { left, top } = surface.getBoundingClientRect();
    surface.style.setProperty("--seam-x", `${event.clientX - left}px`);
    surface.style.setProperty("--seam-y", `${event.clientY - top}px`);
    if (!surface.hasAttribute("data-lit")) surface.setAttribute("data-lit", "");
  }

  return (
    <>
      <div className={`${styles.match} home-case relative isolate`} onPointerMove={lightDivider}
        onPointerLeave={() => field.current?.removeAttribute("data-lit")}>
        <div className={`${styles.contenders} home-inner relative grid`}>
          <div ref={field} aria-hidden="true" className={styles.field}>
            <span className={styles.metal} />
            <span className={styles.resin} />
          </div>
          <Cabinet controller={testboy} active={active} engage={engage} />
          <Cabinet controller={pudboy} active={active} engage={engage} />
        </div>
      </div>
      <p className="home-inner mx-auto mt-3 hidden w-fit pb-1 text-center font-mono text-xs text-stone-700 pointer-fine:block">
        <kbd>↑ ↓ ← →</kbd> Move or choose · <kbd>X</kbd> Act · <kbd>Z</kbd> Back · <kbd>Enter</kbd> Start / pause · <kbd>S</kbd> Guide
      </p>
    </>
  );
}
