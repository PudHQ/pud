import { quoteLine } from "../../../../../packages/pud/.examples/bar-tab.ts";

type Line = readonly [item: bigint, quantity: bigint];

const beer = 1n;
const rootBeer = 2n;
const lizard = 3n;

function formatCharge(cents: bigint) {
  const dollars = (cents / 100n).toLocaleString("en-US");
  const remainder = cents % 100n;
  return remainder === 0n ? `$${dollars}` : `$${dollars}.${remainder.toString().padStart(2, "0")}`;
}

function order(lines: readonly string[], duration: number, items: readonly Line[], expected: bigint) {
  const actual = items.reduce((tab, [item, quantity]) => tab + quoteLine(item, quantity), 0n);
  return {
    kind: "order" as const,
    lines,
    duration,
    charge: formatCharge(actual),
    mismatch: actual === expected ? undefined : formatCharge(expected),
    lizard: items.some(([item]) => item === lizard),
  };
}

export const barScenes = [
  order(["A beer, please."], 2700, [[beer, 1n]], 600n),
  order(["Zero beers."], 1500, [[beer, 0n]], 0n),
  order(["Minus two beers."], 1600, [[beer, -2n]], 0n),
  order(["A million beers."], 1750, [[beer, 1_000_000n]], 600_000_000n),
  order(["Two beers and", "a root beer."], 1800, [[beer, 2n], [rootBeer, 1n]], 1600n),
  order(["One lizard."], 1750, [[lizard, 1n]], 0n),
  { kind: "bathroom", lines: ["Where’s the", "bathroom?"], duration: 4000 },
] as const;

export type BarScene = (typeof barScenes)[number];
