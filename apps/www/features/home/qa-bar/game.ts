import { barScenes, type Flavor, taps, testOrderCount } from "./orders";

export type Model = "testboy" | "pudboy-color";
export type Direction = "up" | "down" | "left" | "right";
export type Control = Direction | "a" | "b" | "start" | "select";
type Mode = "ready" | "room" | "fire" | "cheers";
type Panel = "play" | "pause" | "guide";
type Point = { x: number; y: number };

export type Game = {
  model: Model;
  mode: Mode;
  panel: Panel;
  guideFrom: "play" | "pause";
  x: number;
  y: number;
  facing: "left" | "right";
  stride: number;
  progress: number;
  dialogue: number | null;
  choice: Flavor | null;
  drink: Flavor | null;
};

export const bar = { x: 99, y: 83 };
export const stools = [{ x: 128, y: 100 }, { x: 161, y: 100 }] as const;
export const stool = stools[1];

export const quoteRules = [
  { condition: "Zero or fewer mugs", charge: "$0" },
  { condition: "Off the menu", charge: "$0" },
  { condition: "On tap, mugs\u00a0>\u00a00", charge: "Price × mugs" },
] as const;

const movement: Record<Direction, readonly [number, number]> = {
  up: [0, -6], down: [0, 6], left: [-6, 0], right: [6, 0],
};

export function isDirection(input: Control): input is Direction {
  return Object.hasOwn(movement, input);
}

export function newGame(model: Model): Game {
  return { model, mode: "ready", panel: "play", guideFrom: "play", x: 21, y: 94, facing: "right",
    stride: 0, progress: 0, dialogue: null, choice: null, drink: null };
}

function near(game: Game, point: Point, radius: number) {
  return Math.abs(game.x - point.x) <= radius && Math.abs(game.y - point.y) <= 13;
}

export function atBar(game: Game) { return near(game, bar, 20); }
export function nearestStool(game: Game) {
  return Math.abs(game.x - stools[0].x) <= Math.abs(game.x - stools[1].x) ? stools[0] : stools[1];
}
export function atStool(game: Game) { return near(game, nearestStool(game), 14); }
export function gameScene(game: Game) {
  if (game.dialogue === null) return undefined;
  return game.model === "pudboy-color" && game.drink !== null ? taps[game.drink] : barScenes[game.dialogue];
}
export function canWalk(game: Game) {
  return game.panel === "play" && game.mode === "room" && game.choice === null;
}

function move(game: Game, input: Direction): Game {
  const [dx, dy] = movement[input];
  const nextX = Math.max(10, Math.min(183, game.x + dx));
  const x = game.y < 83 && nextX >= 54 ? game.x : nextX;
  const y = Math.max(x < 54 ? 65 : 83, Math.min(119, game.y + dy));
  const facing = input === "right" || input === "left" ? input : game.facing;
  const stride = x === game.x && y === game.y ? game.stride : game.stride + 1;
  if (x === game.x && y === game.y && facing === game.facing && game.dialogue === null) return game;
  return { ...game, x, y, facing, stride, dialogue: null };
}

function approach(game: Game, point: Point): Game {
  return { ...game, x: point.x, y: point.y, facing: point.x < game.x ? "left" : "right", stride: 0, dialogue: null };
}

function interact(game: Game): Game {
  if (game.model === "pudboy-color" && game.drink !== null) {
    return atStool(game)
      ? { ...approach(game, nearestStool(game)), mode: "cheers", progress: 2 }
      : approach(game, nearestStool(game));
  }
  if (!atBar(game)) return approach(game, bar);
  if (game.model === "pudboy-color") return { ...game, choice: 0 };
  const dialogue = game.progress;
  const mode = barScenes[dialogue].kind === "bathroom" ? "fire" : "room";
  return { ...game, mode, progress: dialogue + 1, dialogue };
}

function openGuide(game: Game): Game {
  return { ...game, guideFrom: game.panel === "pause" ? "pause" : "play", panel: "guide" };
}

export function play(game: Game, input: Control): Game {
  if (game.panel === "guide") {
    return input === "b" || input === "select" || input === "start"
      ? { ...game, panel: game.guideFrom, guideFrom: "play" } : game;
  }
  if (input === "select") return openGuide(game);
  if (game.panel === "pause") {
    return input === "start" || input === "b" ? { ...game, panel: "play" } : game;
  }
  if (input === "start") {
    return game.mode === "room" ? { ...game, panel: "pause" } : { ...newGame(game.model), mode: "room" };
  }
  if (game.mode === "fire" || game.mode === "cheers") return input === "a" ? openGuide(game) : game;
  if (input === "b") {
    if (game.choice !== null) return { ...game, choice: null };
    return game.dialogue === null ? game : { ...game, dialogue: null };
  }
  if (game.mode === "ready") {
    const started = { ...game, mode: "room" as const };
    return isDirection(input) ? move(started, input) : started;
  }
  if (game.choice !== null) {
    if (isDirection(input)) return { ...game, choice: game.choice === 0 ? 1 : 0 };
    return { ...game, drink: game.choice, choice: null, progress: 1, dialogue: 0 };
  }
  return isDirection(input) ? move(game, input) : interact(game);
}

export function readout(game: Game) {
  const tests = game.model === "testboy";
  if (game.panel === "guide") return {
    title: tests ? (game.mode === "fire" ? "Outside the till" : "Order checks") : "Pricing rules",
    action: "B / SELECT · Back",
  };
  if (game.panel === "pause") return { title: "Paused", action: "START · Resume" };
  if (game.mode === "ready") return {
    title: tests ? "Six test orders" : "Order a kombucha",
    action: tests ? "START · Play / SELECT · Checks" : "START · Play / SELECT · Rules",
  };
  if (game.mode === "fire") return { title: "The bar catches fire.", action: "A · Why? / START · Replay" };
  if (game.mode === "cheers") return { title: `Cheers, ${taps[game.drink ?? 0].charge} well spent.`, action: "A · Rules / START · Replay" };
  if (game.choice !== null) return { title: `${taps[game.choice].name} · ${taps[game.choice].charge}`, action: "D-pad · Pick / A · Pour" };
  const scene = gameScene(game);
  if (scene?.kind === "order" && tests) {
    const title = scene.mismatch ? `Tab ${scene.charge} ≠ ${scene.mismatch}` : `${game.progress}/${testOrderCount} · ${scene.charge} ✓`;
    return { title, action: game.progress === testOrderCount ? "A · Next guest" : "A · Next order" };
  }
  if (game.drink !== null) {
    const tap = taps[game.drink];
    if (atStool(game)) return { title: "Mug in hand", action: "A · Take a seat" };
    return { title: scene ? `${tap.name} · ${tap.charge}` : "Find a stool", action: "A · Go to stool" };
  }
  if (!atBar(game)) return { title: "Walk to the counter", action: "D-pad · Walk / A · Go there" };
  return {
    title: tests && game.progress === testOrderCount ? "Six receipts checked" : "At the counter",
    action: tests && game.progress ? (game.progress === testOrderCount ? "A · Next guest" : "A · Next order") : "A · Order",
  };
}
