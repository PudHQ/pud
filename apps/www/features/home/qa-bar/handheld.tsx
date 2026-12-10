"use client";

import { type KeyboardEvent, type PointerEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import { controlForKey } from "./controls";
import { DirectionalRocker } from "./directional-rocker";
import { type Control, type Direction, isDirection, type Model } from "./game";
import styles from "./handheld.module.css";

const directionLabels: Record<Direction, string> = { up: "Up", down: "Down", left: "Left", right: "Right" };
const directions = ["up", "left", "right", "down"] as const;

// Use the same CSS precision in JSC server renders and browser engines.
const percent = (value: number) => `${Number(value.toFixed(3))}%`;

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
  awaitingPlay: boolean;
  menuOpen: boolean;
  engage: (focused: boolean) => void;
  enterCase: () => void;
  pressed: readonly Control[];
  hold: (control: Control, source: string) => void;
  release: (source: string) => void;
  clear: () => void;
  children: ReactNode;
};

const keyClass = "cursor-pointer touch-manipulation focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current";

function keyboardControl(event: KeyboardEvent<HTMLDivElement>) {
  const target = event.target;
  return controlForKey(event.code, target instanceof HTMLButtonElement ? target.dataset.control as Control : undefined);
}

export function Handheld({ model, active, awaitingPlay, menuOpen, engage, enterCase, pressed, hold, release, clear, children }: HandheldProps) {
  const color = model === "pudboy-color";
  const label = color ? "Pudboy Color" : "Testboy";
  const instructions = useId();
  const [clicked, setClicked] = useState<Control>();
  const clickTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(clickTimer.current), []);

  function keydown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if ((event.code === "Space" || event.code === "Enter") && event.target instanceof HTMLButtonElement
      && !event.target.dataset.control) return;
    if (event.code === "KeyF") {
      if (event.repeat) return;
      const node = event.currentTarget;
      if (document.fullscreenElement === node) void document.exitFullscreen?.().catch(() => undefined);
      else void node.requestFullscreen?.().catch(() => undefined);
      return;
    }
    const control = keyboardControl(event);
    if (!control) return;
    if (event.code === "Escape" && document.fullscreenElement) return;
    event.preventDefault();
    if (!event.repeat) hold(control, `key:${event.code}`);
  }

  function keyup(event: KeyboardEvent<HTMLDivElement>) {
    if (event.code === "Space" && event.target instanceof HTMLButtonElement && event.target.dataset.control) {
      event.preventDefault();
    }
    release(`key:${event.code}`);
  }

  function button(control: Control) {
    const end = (event: PointerEvent<HTMLButtonElement>) => release(`pointer:${event.pointerId}`);
    return {
      type: "button" as const,
      "data-control": control,
      "data-pressed": pressed.includes(control) || clicked === control || undefined,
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
        // Assistive activation can arrive as a click without a key or pointer hold.
        window.clearTimeout(clickTimer.current);
        setClicked(control);
        clickTimer.current = window.setTimeout(() => setClicked(undefined), 110);
      },
    };
  }

  const direction = pressed.findLast(isDirection) ?? (clicked && isDirection(clicked) ? clicked : undefined);

  return (
    // biome-ignore lint/a11y/noNoninteractiveTabindex: Each keyboard-driven game has its own focus entry point.
    <div role="application" tabIndex={0} aria-label={label} aria-describedby={instructions}
      data-model={model} data-active={active} data-playable={!active || awaitingPlay || undefined}
      onKeyDown={keydown} onKeyUp={keyup} onFocus={() => engage(true)}
      onPointerDownCapture={event => {
        if (event.button !== 0 || !(event.target instanceof Element)) return;
        const key = event.target.closest("button");
        // Safari does not always focus a mouse-pressed button. Keep subsequent
        // keyboard input on the same cabinet, without claiming a shell swipe.
        if (key && key !== document.activeElement) key.focus({ preventScroll: true });
      }}
      onClick={event => {
        if (event.button !== 0 || event.defaultPrevented || !(event.target instanceof Element)) return;
        if (event.target.closest("button, a, input, select, textarea, [data-handheld-menu]")) return;
        if (document.fullscreenElement === event.currentTarget && event.target === event.currentTarget) return;
        event.currentTarget.focus({ preventScroll: true });
        enterCase();
      }}
      onBlur={event => {
        if (event.currentTarget.contains(event.relatedTarget)) return;
        engage(false);
        clear();
        window.clearTimeout(clickTimer.current);
        setClicked(undefined);
      }}
      className={`${styles.device} relative isolate select-none`}>
      <p id={instructions} className="sr-only">
        Click the case to play or resume. Arrow keys move or pick a flavor. X acts, Z goes back, Enter starts or pauses, and S opens the guide. F toggles full screen.
      </p>
      <div className={`${styles.body} ${color ? styles.color : styles.dmg} relative isolate`}>
        <span aria-hidden="true" className={styles.shellEdge} />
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
          <div data-handheld-menu={menuOpen || undefined} className={`${styles.lcd} absolute`}>{children}</div>
          {color && <span aria-hidden="true" className={`${styles.model} absolute flex items-baseline justify-center leading-none font-black italic`}>
            PUDBOY <span className={`${styles.modelColor} inline-flex`}>{Array.from("COLOR", (letter, index) => <span key={index}>{letter}</span>)}</span>
          </span>}
        </div>
        {!color && <span aria-hidden="true" className={`${styles.stamp} absolute leading-none font-bold`}>TESTBOY</span>}
        <fieldset aria-label="Directional pad" className={`${styles.dpad} absolute`}>
          <span aria-hidden="true" className={`${styles.dpadWell} absolute`} />
          <span aria-hidden="true" className={`${styles.dpadShadow} absolute`} />
          <div aria-hidden="true" data-rocking={direction} className={`${styles.rocker} pointer-events-none absolute`}>
            <DirectionalRocker color={color} />
          </div>
          {directions.map(direction => (
            <button key={direction} {...button(direction)} aria-label={directionLabels[direction]} data-direction={direction}
              className={`${keyClass} ${styles.dpadKey} absolute text-ink`} />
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
