/** Signatures of checked examples in packages/pud/.examples, consistently
 * typeset as the function name and its ordered input types → result type. */
export const engravings = [
  ["toCents", "(number) → number", "cents"],
  ["isEven", "(bigint) → boolean", "iff"],
  ["sameParity", "(bigint, bigint) → boolean", "iff"],
  ["quoteLine", "(bigint, bigint) → bigint", "bar-tab"],
  ["countdownSum", "(bigint) → bigint", "termination"],
  ["recursiveSum", "(bigint) → bigint", "termination"],
  ["encode", "(bigint) → bigint", "zigzag"],
  ["decode", "(bigint) → bigint", "zigzag"],
  ["debit", "(bigint, bigint) → bigint", "debit"],
  ["clamp", "(bigint, bigint, bigint) → bigint", "clamp"],
  ["admit", "(bigint, bigint) → boolean", "admit"],
  ["divideOrZero", "(bigint, bigint) → bigint", "safe-quotient"],
  ["isSorted", "(readonly bigint[]) → boolean", "is-sorted"],
  ["arraySum", "(readonly bigint[]) → bigint", "array-sum"],
  ["countOdds", "(readonly bigint[]) → bigint", "for-continue"],
  ["maxElement", "(readonly bigint[]) → bigint", "max-element"],
] as const;

/** Each side inscription describes the same function as the front engraving.
 * Restrictions in the examples (notably the signed remainder) stay explicit. */
export const specifications = [
  ["Scale by 100.", "Round to the nearest cent.", "Half cents round toward +∞."],
  ["True when the value", "is divisible by two."],
  ["For nonnegative inputs,", "true if both are odd", "or both are even."],
  ["Item 1 costs 600 each.", "Item 2 costs 400 each.", "Other IDs or qty ≤ 0: zero."],
  ["Sum the integers 1 to n.", "Return zero for n ≤ 0."],
  ["Sum n and its predecessors", "down to one.", "Return zero for n ≤ 0."],
  ["If n ≥ 0, return 2n.", "Otherwise return −2n − 1."],
  ["For a nonnegative code n,", "even → n / 2", "odd → −(n + 1) / 2"],
  ["Subtract only a positive", "amount within the balance.", "Otherwise keep the balance."],
  ["For ordered bounds,", "keep a value in range.", "Clamp either end."],
  ["Accept when used ≥ 0,", "batch > 0 and", "used + batch ≤ 16."],
  ["Divide integers toward 0.", "A zero divisor returns 0."],
  ["True when no element", "is smaller than the last."],
  ["Add every element.", "The empty sum is zero."],
  ["Count the elements", "not divisible by two."],
  ["Return the largest value.", "An empty array yields zero."],
] as const;

export function makeEngravings() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Could not engrave the proof signatures");
  ctx.fillStyle = "black"; ctx.fillRect(0, 0, 1024, 1024);
  ctx.textBaseline = "alphabetic"; ctx.globalCompositeOperation = "lighter";
  const family = 'ui-monospace, Menlo, Consolas, monospace';
  ctx.font = `600 27px ${family}`;
  const length = Math.max(...engravings.map(([, types]) => ctx.measureText(types).width));
  const typesize = Math.min(27, 27 * 478 / length);
  ctx.font = `600 32px ${family}`;
  const specSize = Math.min(32, 32 * 478 / Math.max(...specifications.flat().map(line => ctx.measureText(line).width)));
  for (const [id, [name, types]] of engravings.entries()) {
    const x = (id % 2) * 512 + 16, y = Math.floor(id / 2) * 128;
    ctx.fillStyle = "red";
    ctx.font = `650 50px ${family}`; ctx.fillText(name, x, y + 52);
    ctx.font = `600 ${typesize}px ${family}`; ctx.fillText(types, x, y + 101);
    ctx.fillStyle = "#00ff00";
    ctx.font = `600 ${specSize}px ${family}`;
    const lines = specifications[id];
    const first = y + 72 - (lines.length - 1) * 17;
    lines.forEach((line, i) => { ctx.fillText(line, x, first + i * 34); });
  }
  return canvas;
}
