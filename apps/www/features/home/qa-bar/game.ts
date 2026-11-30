import { barScenes } from "./orders";

export type Model = "testboy" | "pudboy-color";
export type Direction = "up" | "down" | "left" | "right";
export type Control = Direction | "a" | "b" | "start" | "select";
type Mode = "ready" | "room" | "fire" | "cheers";
type Panel = "play" | "pause" | "guide";

export type Game = {
  model: Model;
  mode: Mode;
  panel: Panel;
  x: number;
  y: number;
  facing: "left" | "right";
  stride: number;
  progress: number;
  dialogue: number | null;
};

export const bar = { x: 99, y: 83 };
export const stool = { x: 155, y: 100 };

export const quoteRules = [
  { condition: "Zero or negative qty", charge: "$0" },
  { condition: "Off-menu item", charge: "$0" },
  { condition: "Menu item, qty > 0", charge: "Price × qty" },
] as const;

const movement: Record<Direction, readonly [number, number]> = {
  up: [0, -6], down: [0, 6], left: [-6, 0], right: [6, 0],
};

export function isDirection(input: Control): input is Direction {
  return Object.hasOwn(movement, input);
}

export function newGame(model: Model): Game {
  return { model, mode: "ready", panel: "play", x: 21, y: 94, facing: "right", stride: 0, progress: 0, dialogue: null };
}

function near(game: Game, point: { x: number; y: number }, radius: number) {
  return Math.abs(game.x - point.x) <= radius && Math.abs(game.y - point.y) <= 13;
}

export function atBar(game: Game) { return near(game, bar, 20); }
export function atStool(game: Game) { return near(game, stool, 14); }

function move(game: Game, input: Direction): Game {
  const [dx, dy] = movement[input];
  const nextX = Math.max(10, Math.min(183, game.x + dx));
  const x = game.y < 83 && nextX >= 54 ? game.x : nextX;
  // The counter occupies the upper part of the floor to the right of the entrance.
  const y = Math.max(x < 54 ? 65 : 83, Math.min(119, game.y + dy));
  const facing = input === "right" || input === "left" ? input : game.facing;
  const stride = x === game.x && y === game.y ? game.stride : game.stride + 1;
  return { ...game, x, y, facing, stride, dialogue: null };
}

function interact(game: Game): Game {
  if (game.model === "testboy" && atBar(game)) {
    const dialogue = game.progress;
    const mode = barScenes[dialogue].kind === "bathroom" ? "fire" : "room";
    return { ...game, mode, progress: dialogue + 1, dialogue };
  }
  if (game.model === "pudboy-color") {
    if (!game.progress && atBar(game)) return { ...game, progress: 1, dialogue: 0 };
    if (game.progress === 1 && atStool(game)) return { ...game, mode: "cheers", progress: 2, dialogue: null };
  }
  return game;
}

export function play(game: Game, input: Control): Game {
  if (input === "select") return { ...game, panel: game.panel === "guide" ? "play" : "guide" };
  if (input === "start") {
    if (game.panel !== "play") return { ...game, panel: "play" };
    if (game.mode === "room") return { ...game, panel: "pause" };
    return { ...newGame(game.model), mode: "room" };
  }
  if (input === "b") return { ...game, panel: "play", dialogue: null };
  if (game.panel !== "play") return game;
  if (game.mode === "ready") {
    const started = { ...game, mode: "room" as const };
    return isDirection(input) ? move(started, input) : started;
  }
  if (game.mode !== "room") return game;
  return isDirection(input) ? move(game, input) : interact(game);
}

export function readout(game: Game) {
  const scene = game.dialogue === null ? undefined : barScenes[game.dialogue];
  const replay = game.model === "testboy";
  if (game.panel === "pause") return { title: "Paused", action: "START · Resume" };
  if (game.mode === "ready") return {
    title: replay ? "Run the orders" : "Order a beer",
    action: replay ? "START · Play" : "START · Play / SELECT · Rules",
  };
  if (game.mode === "fire") return { title: "The bar catches fire.", action: "START · Replay" };
  if (game.mode === "cheers") return { title: "Cheers.", action: "START · Replay" };
  if (scene?.kind === "order") {
    const title = scene.mismatch ? `Tab ${scene.charge} ≠ ${scene.mismatch}` : `Tab ${scene.charge}${replay ? " ✓" : ""}`;
    return { title, action: replay ? "A · Next order" : "Find a stool" };
  }
  if (!replay && game.progress) return atStool(game)
    ? { title: "Pint in hand", action: "A · Take a seat" }
    : { title: "Find a stool", action: "D-PAD · Move" };
  return atBar(game)
    ? { title: "At the bar", action: replay && game.progress ? "A · Next order" : "A · Order" }
    : { title: "Walk to the bar", action: "D-PAD · Move" };
}
