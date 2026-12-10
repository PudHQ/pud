import { describe, expect, test } from "bun:test";
import { quoteLine } from "../../../packages/pud/.examples/bar-tab";
import {
  atBar, atStool, canWalk, gameScene, newGame, play, quoteRules, readout, stools,
  type Control, type Direction, type Game, type Model,
} from "../features/home/qa-bar/game";
import { barScenes, taps } from "../features/home/qa-bar/orders";
import { controlForKey } from "../features/home/qa-bar/controls";
import { displayReadout } from "../features/home/qa-bar/pixel-scene";

const models = ["testboy", "pudboy-color"] as const;
const directions = ["left", "right", "up", "down"] as const;

function press(game: Game, ...controls: Control[]) {
  return controls.reduce(play, game);
}

function keys(game: Game, ...codes: string[]) {
  return press(game, ...codes.map(code => {
    const control = controlForKey(code);
    if (!control) throw new Error(`No handheld control for ${code}`);
    return control;
  }));
}

function repeat(game: Game, input: Control, count: number) {
  for (let i = 0; i < count; i++) game = play(game, input);
  return game;
}

// Search the walkable tiles through the game's public D-pad, without setting coordinates.
function walkTo(game: Game, goal: (game: Game) => boolean) {
  const queue = [game];
  const seen = new Set([`${game.x},${game.y}`]);
  for (let i = 0; i < queue.length; i++) {
    const position = queue[i];
    if (goal(position)) return position;
    for (const direction of directions) {
      const next = play(position, direction);
      const tile = `${next.x},${next.y}`;
      if (seen.has(tile)) continue;
      seen.add(tile);
      queue.push(next);
    }
  }
  throw new Error(`No walking route from (${game.x}, ${game.y}) on ${game.model}`);
}

function start(model: Model) {
  return play(newGame(model), "start");
}

function roomAtBar(model: Model) {
  return walkTo(start(model), atBar);
}

function charge(...lines: [bigint, bigint][]) {
  const cents = lines.reduce((sum, [item, qty]) => sum + quoteLine(item, qty), 0n);
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD", minimumFractionDigits: cents % 100n ? 2 : 0,
  }).format(Number(cents) / 100);
}

function guideRoundTrip(before: Game) {
  const guide = play(before, "select");
  expect(guide.panel).toBe("guide");
  expect(canWalk(guide)).toBe(false);
  expect(readout(guide)).not.toEqual(readout(before));
  for (const ignored of [...directions, "a"] as const) expect(play(guide, ignored)).toEqual(guide);
  for (const close of ["b", "start", "select"] as const) expect(play(guide, close)).toEqual(before);
}

for (const model of models) {
  describe(model, () => {
    test("the guide remembers the title, room and pause that opened it", () => {
      const ready = newGame(model);
      expect(canWalk(ready)).toBe(false);
      expect(readout(ready).action).toMatch(/start/i);
      guideRoundTrip(ready);
      expect(play(ready, "a").mode).toBe("room");
      const room = roomAtBar(model);
      expect(canWalk(room)).toBe(true);
      guideRoundTrip(room);
      const pause = play(room, "start");
      expect(pause.panel).toBe("pause");
      expect(canWalk(pause)).toBe(false);
      expect(readout(pause).title).toMatch(/pause/i);
      for (const ignored of [...directions, "a"] as const) expect(play(pause, ignored)).toEqual(pause);
      guideRoundTrip(pause);
      expect(play(pause, "start")).toEqual(room);
      expect(play(pause, "b")).toEqual(room);
    });

    test("the title and local prompts lead the player to an order without a map", () => {
      const game = keys(newGame(model), "Enter");
      expect(game.mode).toBe("room");
      expect(atBar(game)).toBe(false);
      expect(readout(game).action).toMatch(/\bA\b/i);
      const approach = keys(game, "KeyX");
      expect(approach.progress).toBe(0);
      expect(atBar(approach)).toBe(true);
      expect(readout(approach).action).toMatch(/\bA\b/i);
      const atCounter = walkTo(start(model), atBar);
      expect(atBar(atCounter)).toBe(true);
      expect(atCounter.progress).toBe(0);
    });

    test("facing the walls, the doorway and the counter lip never walks through them", () => {
      let game = repeat(start(model), "left", 50);
      const boundary = (direction: Direction) => {
        const blocked = play(game, direction);
        expect([blocked.x, blocked.y, blocked.stride]).toEqual([game.x, game.y, game.stride]);
      };
      expect(game.x).toBe(10);
      boundary("left");
      game = repeat(game, "up", 50);
      expect(game.y).toBe(65);
      boundary("up");
      game = repeat(game, "right", 50);
      expect(game.x).toBeLessThan(54);
      boundary("right");
      game = repeat(game, "down", 50);
      expect(game.y).toBe(119);
      boundary("down");
      game = repeat(game, "right", 50);
      expect(game.x).toBe(183);
      boundary("right");
      game = repeat(game, "up", 50);
      expect(game.y).toBe(83);
      boundary("up");
      expect(game.progress).toBe(0);
    });
  });
}

test("Testboy prices all six orders and reaches the bathroom question exactly once", () => {
  let game = roomAtBar("testboy");
  const quotes = [
    charge([1n, 1n]), charge([1n, 0n]), charge([1n, -2n]), charge([1n, 1_000_000n]),
    charge([1n, 2n], [2n, 1n]), charge([3n, 1n]),
  ];
  for (const [i, expected] of quotes.entries()) {
    game = play(game, "a");
    expect(game.mode).toBe("room");
    expect(game.progress).toBe(i + 1);
    expect(game.dialogue).toBe(i);
    const scene = barScenes[game.dialogue!];
    expect(scene.kind).toBe("order");
    if (scene.kind !== "order") throw new Error("Expected a priced order");
    expect(scene.charge).toBe(expected);
    expect(scene.mismatch).toBeUndefined();
    expect(readout(game).title).toContain(expected);
    expect(readout(game).action).toMatch(i === quotes.length - 1 ? /guest/i : /order/i);
  }
  game = keys(game, "KeyX");
  expect(game.mode).toBe("fire");
  expect(barScenes[game.dialogue!]?.kind).toBe("bathroom");
  expect(displayReadout(game, false).title).not.toMatch(/fire/i);
  expect(displayReadout(game, true).title).toMatch(/fire/i);
  const afterword = play(game, "a");
  expect(displayReadout(afterword, false)).toEqual(readout(afterword));
  expect(canWalk(game)).toBe(false);
  for (const direction of directions) expect(play(game, direction)).toEqual(game);
  guideRoundTrip(game);
  expect(play(game, "a").panel).toBe("guide");
  expect(play(game, "start")).toEqual(start("testboy"));
});

test("Pudboy can inspect both menu choices, cancel, then re-open without a purchase", () => {
  const bar = roomAtBar("pudboy-color");
  const menu = play(bar, "a");
  expect(menu).toMatchObject({ choice: 0, drink: null, progress: 0 });
  expect(canWalk(menu)).toBe(false);
  expect(readout(menu).title).toContain(taps[0].name);
  expect(readout(menu).action).toMatch(/\bA\b/i);
  for (const next of ["down", "right"] as const) {
    const second = play(menu, next);
    expect(second.choice).toBe(1);
    expect(second.drink).toBe(null);
    expect(readout(second).title).toContain(taps[1].name);
    expect(readout(second).title).toContain(charge([2n, 1n]));
    for (const previous of ["up", "left"] as const) expect(play(second, previous).choice).toBe(0);
    guideRoundTrip(second);
    const paused = play(second, "start");
    guideRoundTrip(paused);
    expect(play(paused, "start")).toEqual(second);
    const canceled = keys(second, "KeyZ");
    expect(canceled).toMatchObject({ choice: null, drink: null, progress: 0, mode: "room" });
    expect(play(canceled, "a").choice).toBe(0);
  }
});

for (const drink of [0, 1] as const) {
  test(`Pudboy drink ${drink + 1} uses the proved price and either stool can end the run`, () => {
    let menu = play(roomAtBar("pudboy-color"), "a");
    if (drink === 1) menu = keys(menu, "ArrowRight");
    const ordered = keys(menu, "KeyX");
    expect(ordered).toMatchObject({ mode: "room", drink, choice: null, progress: 1 });
    expect(canWalk(ordered)).toBe(true);
    expect(gameScene(ordered)).toEqual(taps[drink]);
    expect(readout(ordered).title).toContain(charge([BigInt(drink + 1), 1n]));
    guideRoundTrip(ordered);
    const dismissed = keys(ordered, "Escape");
    expect(dismissed).toMatchObject({ dialogue: null, drink, choice: null, progress: 1 });
    expect(gameScene(dismissed)).toBeUndefined();
    expect(stools.length).toBe(2);
    for (const seat of stools) {
      const arrived = walkTo(ordered, p => atStool(p) && Math.abs(p.x - seat.x) <= 5 && Math.abs(p.y - seat.y) <= 5);
      expect(arrived).toMatchObject({ progress: 1, drink });
      expect(readout(arrived).action).toMatch(/\bA\b.*(seat|sit)/i);
      const cheers = keys(arrived, "KeyX");
      expect(cheers).toMatchObject({ mode: "cheers", progress: 2, drink, ...seat });
      expect(readout(cheers).title).toContain(charge([BigInt(drink + 1), 1n]));
      expect(canWalk(cheers)).toBe(false);
      for (const direction of directions) expect(play(cheers, direction)).toEqual(cheers);
      guideRoundTrip(cheers);
      expect(play(cheers, "a").panel).toBe("guide");
      expect(keys(cheers, "Enter")).toEqual(start("pudboy-color"));
    }
    const assist = play(ordered, "a");
    expect(assist).toMatchObject({ drink, progress: 1 });
    expect(atStool(assist)).toBe(true);
    expect(play(assist, "a").mode).toBe("cheers");
  });
}

test("the three in-game rules state when the function may charge for a positive quantity", () => {
  expect(quoteRules).toHaveLength(3);
  const free = quoteRules.filter(rule => rule.charge === "$0").map(rule => rule.condition);
  expect(free).toHaveLength(2);
  expect(free.some(text => /zero|negative|≤/i.test(text))).toBe(true);
  expect(free.some(text => /off[- ](?:the[- ])?menu|unknown/i.test(text))).toBe(true);
  const paid = quoteRules.find(rule => rule.charge !== "$0")!;
  expect(paid.condition).toMatch(/menu|listed|tap/i);
  expect(paid.condition).toMatch(/positive|>\s*0/i);
  expect(paid.charge).toMatch(/price.*[×*]/i);
  expect(quoteLine(3n, 4n)).toBe(0n);
  expect(quoteLine(2n, 0n)).toBe(0n);
  expect(quoteLine(1n, -4n)).toBe(0n);
  expect(quoteLine(2n, 4n)).toBe(1600n);
});
