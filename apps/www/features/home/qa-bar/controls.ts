import type { Control } from "./game";

const keys: Readonly<Partial<Record<string, Control>>> = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  KeyX: "a", KeyA: "a", Space: "a", KeyZ: "b", KeyB: "b", Escape: "b",
  Enter: "start", KeyS: "select", ShiftRight: "select",
};

export function controlForKey(code: string, focusedButton?: Control): Control | undefined {
  if (focusedButton && (code === "Enter" || code === "Space")) return focusedButton;
  return keys[code];
}
