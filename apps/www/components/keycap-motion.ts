import type { FocusEvent, KeyboardEvent, PointerEvent, SyntheticEvent } from "react";

type Key = HTMLAnchorElement | HTMLButtonElement | HTMLLabelElement;
type Reflection = {
  x: number;
  y: number;
  time: number;
  angle: number;
  settle?: number;
};

const reflections = new WeakMap<Key, Reflection>();
const unit = (value: number) => Math.max(0, Math.min(1, value));

function roundReflection(key: Key) {
  const previous = reflections.get(key);
  if (previous?.settle !== undefined) window.clearTimeout(previous.settle);
  reflections.delete(key);
  key.style.removeProperty("--keycap-glint-scale");
  key.style.removeProperty("--keycap-glint-angle");
}

function moveReflection(key: Key, x: number, y: number, time: number) {
  const previous = reflections.get(key);
  if (!previous) {
    reflections.set(key, { x, y, time, angle: 0 });
    return;
  }

  const dx = x - previous.x;
  const dy = y - previous.y;
  const elapsed = Math.max(12, time - previous.time);
  const speed = Math.hypot(dx, dy) / elapsed;
  previous.x = x;
  previous.y = y;
  previous.time = time;
  if (speed < 0.025) return;

  const direction = Math.atan2(dy, dx);
  // The long axis is identical in both directions. Keep the rotation continuous.
  const angle = direction + Math.round((previous.angle - direction) / Math.PI) * Math.PI;
  const stretch = 1 + Math.min(0.38, speed * 0.22);
  key.style.setProperty("--keycap-glint-angle", `${angle.toFixed(4)}rad`);
  key.style.setProperty("--keycap-glint-scale", stretch.toFixed(3));

  window.clearTimeout(previous.settle);
  previous.angle = angle;
  previous.settle = window.setTimeout(() => key.style.removeProperty("--keycap-glint-scale"), 82);
}

function aimLight(event: PointerEvent<Key>) {
  if (event.type === "pointermove" && event.pointerType === "touch") return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const key = event.currentTarget;
  const { left, top, width, height } = key.getBoundingClientRect();
  const x = unit((event.clientX - left) / width);
  const y = unit((event.clientY - top) / height);
  // Fixed travel at the edge of either a short key or an elongated one.
  const roll = Math.atan2((x - 0.5) * 3.6, width);
  key.style.setProperty("--keycap-x", x.toFixed(3));
  key.style.setProperty("--keycap-y", y.toFixed(3));
  key.style.setProperty("--keycap-roll", `${roll.toFixed(5)}rad`);

  if (event.pointerType !== "touch") {
    moveReflection(key, event.clientX, event.clientY, event.timeStamp);
  }
}

function centerLight(event: FocusEvent<Key>) {
  const key = event.currentTarget;
  if (!event.target.matches(":focus-visible")) return;
  key.style.removeProperty("--keycap-x");
  key.style.removeProperty("--keycap-y");
  key.style.removeProperty("--keycap-roll");
  roundReflection(key);
}

function depressWithPointer(event: PointerEvent<Key>) {
  aimLight(event);
  if (event.pointerType === "touch" && event.isPrimary) {
    event.currentTarget.dataset.touchHeld = String(event.pointerId);
  }
}

function releaseTouch(event: PointerEvent<Key>) {
  const key = event.currentTarget;
  if (key.dataset.touchHeld === String(event.pointerId)) {
    delete key.dataset.touchHeld;
  }
}

function depressWithKeyboard(event: KeyboardEvent<Key>) {
  const key = event.currentTarget;
  const isRadio = key instanceof HTMLLabelElement && key.control instanceof HTMLInputElement && key.control.type === "radio";
  if ((!isRadio && event.key === "Enter") || (event.key === " " && (isRadio || key instanceof HTMLButtonElement))) {
    key.dataset.keyHeld = "";
  }
}

function releaseKeyboard(event: SyntheticEvent<Key>) {
  delete event.currentTarget.dataset.keyHeld;
}

export const keycapMotion = {
  onPointerDown: depressWithPointer,
  onPointerEnter: aimLight,
  onPointerMove: aimLight,
  onPointerLeave: (event: PointerEvent<Key>) => roundReflection(event.currentTarget),
  onPointerUp: releaseTouch,
  onPointerCancel: releaseTouch,
  onLostPointerCapture: releaseTouch,
  onFocus: centerLight,
  onKeyDown: depressWithKeyboard,
  onKeyUp: releaseKeyboard,
  onBlur: releaseKeyboard,
};
