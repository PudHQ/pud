"use client";

import { type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, useId } from "react";
import type { Control, Direction, Model } from "./game";
import styles from "./handheld.module.css";

const directionLabels: Record<Direction, string> = { up: "Up", down: "Down", left: "Left", right: "Right" };
const directions = ["up", "left", "right", "down"] as const;

const controlForKey: Readonly<Record<string, Control>> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyX: "a", KeyA: "a", Space: "a", KeyZ: "b", KeyB: "b", Escape: "b",
  Enter: "start", KeyS: "select", ShiftRight: "select",
};

// Cloudboy Color's molded rocker outline. See handheld.module.css for attribution.
const rockerCorner = [
  [63.6, 0], [66, 0.7], [67.7, 2.35], [68.4, 4.85], [68.4, 30.4],
  [69.6, 31.6], [95.15, 31.6], [97.65, 32.3], [99.3, 34], [100, 36.4],
] as const;

const rockerOutline = [
  ...rockerCorner,
  ...rockerCorner.map(([x, y]) => [100 - y, x]),
  ...rockerCorner.map(([x, y]) => [100 - x, 100 - y]),
  ...rockerCorner.map(([x, y]) => [y, 100 - x]),
];

const cross = `polygon(${rockerOutline.map(([x, y]) => `${x}% ${y}%`).join(", ")})`;
// The original has narrower, almost square-ended arms and a cross-shaped opening.
const originalCross = "polygon(35% 0,65% 0,67% 2%,67% 32%,68% 33%,98% 33%,100% 35%,100% 65%,98% 67%,68% 67%,67% 68%,67% 98%,65% 100%,35% 100%,33% 98%,33% 68%,32% 67%,2% 67%,0 65%,0 35%,2% 33%,32% 33%,33% 32%,33% 2%)";
// Use the same CSS precision in JSC server renders and browser engines.
const percent = (value: number) => `${Number(value.toFixed(3))}%`;
const walls = rockerOutline.map(([x, y], index) => {
  const [nextX, nextY] = rockerOutline[(index + 1) % rockerOutline.length];
  const dx = nextX - x;
  const dy = nextY - y;
  const length = Math.hypot(dx, dy);
  const light = (0.83 * dx - 0.55 * dy) / length;
  return { key: `${x}-${y}`, style: {
    left: percent(x), top: percent(y), width: percent(length),
    "--edge-angle": `${Math.atan2(dy, dx).toFixed(5)}rad`, "--edge-shade": `hsl(42 9% ${percent(27 + light * 8)})`,
  } as CSSProperties };
});

const speakerHoles = [
  { radius: 17, count: 7, offset: 0.3 },
  { radius: 28, count: 12, offset: 0.08 },
  { radius: 38, count: 16, offset: 0.18 },
].flatMap(({ radius, count, offset }) => Array.from({ length: count }, (_, index) => {
  const angle = (index / count) * Math.PI * 2 + offset;
  return { key: `${radius}-${index}`, left: percent(50 + Math.cos(angle) * radius), top: percent(50 + Math.sin(angle) * radius) };
}));

function ColorComponents() {
  return (
    <>
      <div aria-hidden="true" className={`${styles.interior} pointer-events-none absolute overflow-hidden`}>
        <img src="/qa-bar/cloudboy-mainboard.svg" loading="lazy" alt="" className={`${styles.mainboard} absolute inset-0 size-full object-fill`} />
        <img src="/qa-bar/cloudboy-regulator.svg" loading="lazy" alt="" className={`${styles.regulator} absolute`} />
        <span className={`${styles.rail} absolute left-0.5`} />
        <span className={`${styles.rail} absolute right-0.5 rotate-180`} />
        <span className={`${styles.screw} absolute top-[57%] left-[4%]`} />
        <span className={`${styles.screw} absolute top-[54%] right-[13%]`} />
        <span className={`${styles.screw} absolute top-[77%] left-[6%]`} />
        <span className={`${styles.screw} absolute top-[69%] left-2/5`} />
        <span className={`${styles.screw} absolute top-[74%] right-[6%]`} />
      </div>
      <div aria-hidden="true" className={`${styles.colorSpeaker} pointer-events-none absolute`}>
        {speakerHoles.map(({ key, left, top }) =>
          <span key={key} className={`${styles.speakerHole} absolute`} style={{ left, top }} />)}
      </div>
      <span aria-hidden="true" className={`${styles.bottomPort} pointer-events-none absolute`} />
    </>
  );
}

type HandheldProps = {
  model: Model;
  active: boolean;
  pressed: ReadonlySet<Control>;
  hold: (control: Control, source: string) => void;
  release: (source: string) => void;
  clear: () => void;
  children: ReactNode;
};

const keyClass = "cursor-pointer touch-none focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

export function Handheld({ model, active, pressed, hold, release, clear, children }: HandheldProps) {
  const color = model === "pudboy-color";
  const label = color ? "Pudboy Color" : "Testboy";
  const instructions = useId();

  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
    if (event.code === "KeyF") {
      const node = event.currentTarget;
      if (document.fullscreenElement === node) void document.exitFullscreen?.().catch(() => undefined);
      else void node.requestFullscreen?.().catch(() => undefined);
      return;
    }
    const control = controlForKey[event.code];
    if (!control) return;
    if (event.target instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter")) return;
    if (event.code === "Escape" && document.fullscreenElement) return;
    event.preventDefault();
    hold(control, `key:${event.code}`);
  }

  function button(control: Control) {
    const end = (event: PointerEvent<HTMLButtonElement>) => release(`pointer:${event.pointerId}`);
    return {
      type: "button" as const,
      "data-pressed": pressed.has(control) || undefined,
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        hold(control, `pointer:${event.pointerId}`);
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
      onClick(event: React.MouseEvent<HTMLButtonElement>) {
        if (event.detail !== 0) return;
        hold(control, "activate");
        release("activate");
      },
    };
  }

  const pitch = pressed.has("up") ? -5 : pressed.has("down") ? 5 : 0;
  const roll = pressed.has("left") ? 5 : pressed.has("right") ? -5 : 0;

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: Each keyboard-driven game has its own focus entry point.
    <div role="application" tabIndex={0} aria-label={label} aria-describedby={instructions}
      data-model={model} data-active={active} onKeyDown={keydown} onKeyUp={event => release(`key:${event.code}`)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) clear(); }}
      className={`${styles.device} relative isolate select-none focus-visible:outline-2 focus-visible:outline-ink`}>
      <p id={instructions} className="sr-only">
        Use arrow keys to move, X to act, Z to go back, Enter to start, and S for the guide.
      </p>
      <div className={`${styles.body} ${color ? styles.color : styles.dmg} relative isolate`}>
        {color ? <ColorComponents /> : <>
          <div aria-hidden="true" className={styles.topBand}><span>◂ OFF · ON ▸</span></div>
          <span aria-hidden="true" className={styles.phones}>PHONES</span>
          <div aria-hidden="true" className={`${styles.vents} pointer-events-none absolute flex`}>
            {Array.from({ length: 6 }, (_, index) => <span key={index} className={styles.vent} />)}
          </div>
        </>}
        <div className={`${styles.lens} absolute z-10`}>
          {!color && <span aria-hidden="true" className={styles.lensLegend}>DOT MATRIX WITH STEREO SOUND</span>}
          <span aria-hidden="true" className={`${styles.power} pointer-events-none absolute`} />
          <div className={`${styles.lcd} absolute`}>{children}</div>
          {color && <span aria-hidden="true" className={`${styles.model} absolute flex items-baseline justify-center leading-none font-black italic`}>
            PUDBOY <span className={`${styles.modelColor} inline-flex`}>{Array.from("COLOR", (letter, index) => <span key={index}>{letter}</span>)}</span>
          </span>}
        </div>
        {!color && <span aria-hidden="true" className={`${styles.stamp} absolute leading-none`}><b>Pud</b> <i>TEST BOY</i><sup>™</sup></span>}
        <fieldset aria-label="Directional pad" className={`${styles.dpad} absolute`} style={{ "--cross": color ? cross : originalCross } as CSSProperties}>
          <span aria-hidden="true" className={`${styles.dpadWell} absolute`} />
          <div aria-hidden="true" className={`${styles.rocker} pointer-events-none absolute`} style={{ "--pitch": `${color ? pitch : -pitch}deg`, "--roll": `${color ? roll : -roll}deg` } as CSSProperties}>
            <span className={`${styles.rockerSeat} absolute`} />
            {color && walls.map(({ key, style }) => <span key={key} style={style} className={`${styles.wall} absolute`} />)}
            <span className={`${styles.rockerFace} absolute`}>
              {!color && directions.map(direction => <span key={direction} data-arm={direction} className={styles.thumbRibs} />)}
            </span>
          </div>
          {directions.map(direction => (
            <button key={direction} {...button(direction)} aria-label={directionLabels[direction]} data-direction={direction}
              className={`${keyClass} ${styles.dpadKey} absolute grid place-items-center text-ink`}>
              {color && <span aria-hidden="true" className={styles.dpadMark} />}
            </button>
          ))}
        </fieldset>
        <div className={`${styles.actionTray} absolute flex items-center`}>
          {(["b", "a"] as const).map(control => (
            <button key={control} {...button(control)} className={`${keyClass} ${styles.actionKey} relative grid place-items-center font-bold`}>
              <span className={color ? "rotate-[21deg]" : styles.actionLegend}>{control.toUpperCase()}</span>
            </button>
          ))}
        </div>
        <div className={`${styles.systemTray} absolute flex`}>
          {(["select", "start"] as const).map(control => (
            <button key={control} {...button(control)} className={`${keyClass} ${styles.systemKey} flex flex-col items-center justify-center font-extrabold tracking-wide uppercase`}>
              <span aria-hidden="true" className={styles.systemPill} />{control}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
