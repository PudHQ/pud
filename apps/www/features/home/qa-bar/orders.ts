import { quoteLine } from "../../../../../packages/pud/.examples/bar-tab.ts";

type Line = readonly [item: bigint, quantity: bigint];
export type Flavor = 0 | 1;

const ginger = 1n;
const hibiscus = 2n;
const lizard = 3n;

function formatCharge(cents: bigint) {
  const dollars = (cents / 100n).toLocaleString("en-US");
  const remainder = cents % 100n;
  return remainder === 0n ? `$${dollars}` : `$${dollars}.${remainder.toString().padStart(2, "0")}`;
}

function order(lines: readonly string[], items: readonly Line[], expected: bigint) {
  const actual = items.reduce((tab, [item, quantity]) => tab + quoteLine(item, quantity), 0n);
  return {
    kind: "order" as const,
    lines,
    charge: formatCharge(actual),
    mismatch: actual === expected ? undefined : formatCharge(expected),
    lizard: items.some(([item]) => item === lizard),
  };
}

export const taps = [
  { name: "Ginger", ...order(["One ginger", "kombucha, please."], [[ginger, 1n]], 600n) },
  { name: "Hibiscus", ...order(["One hibiscus", "kombucha, please."], [[hibiscus, 1n]], 400n) },
] as const;

export const barScenes = [
  taps[0],
  order(["Now zero mugs."], [[ginger, 0n]], 0n),
  order(["Make that", "minus two."], [[ginger, -2n]], 0n),
  order(["A million mugs."], [[ginger, 1_000_000n]], 600_000_000n),
  order(["Two ginger.", "One hibiscus."], [[ginger, 2n], [hibiscus, 1n]], 1600n),
  order(["One lizard.", "To go."], [[lizard, 1n]], 0n),
  { kind: "bathroom", lines: ["Where’s the", "bathroom?"] },
] as const;

export const testOrderCount = barScenes.length - 1;
