import type { readout } from "./game";

export const testboyScreen = { width: 160, height: 144 };
export const testboyRoomHeight = 112;

export const dmg = { ink: "#233b38", depth: "#546e45", middle: "#8ca760", paper: "#bfce80" };

// Each row is drawn at one LCD dot per bit. The shortest glyphs use fewer columns.
const font: Readonly<Record<string, readonly number[]>> = {
  A: [6, 9, 9, 15, 9, 9, 9], B: [14, 9, 9, 14, 9, 9, 14],
  C: [7, 8, 8, 8, 8, 8, 7], D: [14, 9, 9, 9, 9, 9, 14],
  E: [15, 8, 8, 14, 8, 8, 15], F: [15, 8, 8, 14, 8, 8, 8],
  G: [7, 8, 8, 11, 9, 9, 7], H: [9, 9, 9, 15, 9, 9, 9],
  I: [7, 2, 2, 2, 2, 2, 7], J: [3, 1, 1, 1, 1, 9, 6],
  K: [9, 10, 12, 12, 10, 9, 9], L: [8, 8, 8, 8, 8, 8, 15],
  M: [17, 27, 21, 21, 17, 17, 17], N: [9, 13, 13, 11, 11, 9, 9],
  O: [6, 9, 9, 9, 9, 9, 6], P: [14, 9, 9, 14, 8, 8, 8],
  Q: [6, 9, 9, 9, 9, 10, 5], R: [14, 9, 9, 14, 10, 9, 9],
  S: [7, 8, 8, 6, 1, 1, 14], T: [7, 2, 2, 2, 2, 2, 2],
  U: [9, 9, 9, 9, 9, 9, 6], V: [17, 17, 17, 17, 10, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [9, 9, 6, 6, 6, 9, 9],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [15, 1, 2, 4, 8, 8, 15],
  0: [6, 9, 11, 13, 9, 9, 6], 1: [2, 6, 2, 2, 2, 2, 7],
  2: [6, 9, 1, 2, 4, 8, 15], 3: [14, 1, 1, 6, 1, 1, 14],
  4: [2, 6, 10, 10, 15, 2, 2], 5: [15, 8, 8, 14, 1, 1, 14],
  6: [7, 8, 8, 14, 9, 9, 6], 7: [15, 1, 2, 2, 4, 4, 4],
  8: [6, 9, 9, 6, 9, 9, 6], 9: [6, 9, 9, 7, 1, 1, 14],
  "$": [2, 7, 10, 6, 5, 14, 4], "’": [1, 1, 1, 0, 0, 0, 0],
  "?": [6, 9, 1, 2, 4, 0, 4], "!": [1, 1, 1, 1, 1, 0, 1],
  ".": [0, 0, 0, 0, 0, 0, 1], ",": [0, 0, 0, 0, 0, 1, 2],
  "-": [0, 0, 0, 7, 0, 0, 0], "·": [0, 0, 0, 1, 0, 0, 0],
  ":": [0, 1, 0, 0, 1, 0, 0], "/": [1, 1, 2, 2, 4, 4, 8],
  "≠": [0, 1, 15, 2, 15, 8, 0], "✓": [0, 0, 1, 1, 18, 20, 8],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

const glyphs = Object.fromEntries(Object.entries(font).map(([char, rows]) => {
  const width = char === " " ? 3 : 32 - Math.clz32(Math.max(...rows));
  return [char, { rows, width }];
}));

type Context = CanvasRenderingContext2D;

function box(ctx: Context, color: string, x: number, y: number, width: number, height: number) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function measure(text: string) {
  return [...text.toUpperCase()].reduce((width, char) => width + (glyphs[char] ?? glyphs["?"]).width + 1, -1);
}

function letters(ctx: Context, text: string, center: number, y: number, scale = 1, italic = false) {
  let x = Math.round(center - (measure(text) * scale + (italic ? 2 : 0)) / 2);
  ctx.fillStyle = dmg.ink;
  for (const char of text.toUpperCase()) {
    const { rows, width } = glyphs[char] ?? glyphs["?"];
    for (const [row, bits] of rows.entries()) {
      const slant = italic ? Math.floor((6 - row) / 3) : 0;
      for (let col = 0; col < width; col++) {
        if (bits & (1 << (width - 1 - col))) ctx.fillRect(x + col * scale + slant, y + row * scale, scale, scale);
      }
    }
    x += (width + 1) * scale;
  }
}

export function paintTestboyHud(ctx: Context, status: ReturnType<typeof readout>) {
  const label = status.title === "The bar catches fire." ? "Bar on fire!" :
    status.title === "A customer walks in." ? "Walk-in" : status.title;
  const title = label.startsWith("Tab ") && measure(label) > 71 ? label.slice(4) : label;
  const titleScale = measure(title) <= 71 ? 2 : 1;
  box(ctx, dmg.paper, 0, testboyRoomHeight, testboyScreen.width, testboyScreen.height - testboyRoomHeight);
  box(ctx, dmg.ink, 0, testboyRoomHeight, testboyScreen.width, 1);
  box(ctx, dmg.middle, 0, testboyRoomHeight + 1, testboyScreen.width, 1);
  letters(ctx, title, 80, 116 + (titleScale === 1 ? 4 : 0), titleScale);
  if (status.action) letters(ctx, status.action, 80, 134);
}

export function paintTestboyGuide(ctx: Context, checked: number, total: number, ending: boolean) {
  box(ctx, dmg.paper, 0, 0, testboyScreen.width, testboyScreen.height);
  box(ctx, dmg.depth, 4, 4, 152, 136);
  box(ctx, dmg.middle, 5, 5, 150, 134);
  box(ctx, dmg.paper, 6, 6, 148, 132);
  letters(ctx, ending ? "The till" : "Order checks", 80, 23, 2);
  letters(ctx, `${checked}/${total} orders checked`, 80, 48);
  for (let slot = 0; slot < total; slot++) {
    box(ctx, dmg.depth, 27 + slot * 18, 63, 16, 7);
    box(ctx, slot < checked ? dmg.ink : dmg.middle, 28 + slot * 18, 64, 14, 5);
  }
  letters(ctx, ending ? "All six receipts passed." : "Walk to the counter.", 80, 83);
  letters(ctx, ending ? "A till can price a mug." : "A · Check the next order", 80, 94);
  if (ending) letters(ctx, "It cannot find a bathroom.", 80, 105);
  letters(ctx, "B / SELECT · Back", 80, 122);
}

// Stepped manga contour and tail, kept on the same four-tone grid as the room.
export function paintTestboyBalloon(ctx: Context, lines: readonly string[], speakerX: number, speakerY: number) {
  const width = Math.max(55, ...lines.map(line => measure(line) + 23));
  const height = lines.length * 9 + 12;
  const x = Math.max(4, Math.min(testboyScreen.width - width - 4, Math.round(speakerX - width / 2)));
  const y = Math.max(8, speakerY - height - 15);
  const tailX = Math.max(x + 11, Math.min(x + width - 11, speakerX));

  for (let step = 0; step < 9; step++) {
    box(ctx, dmg.ink, tailX - 4 + Math.floor(step / 2), y + height - 1 + step, 9 - step, 1);
    if (step < 7) box(ctx, dmg.paper, tailX - 3 + Math.floor(step / 2), y + height - 1 + step, 7 - step, 1);
  }
  const edge = [8, 5, 3, 2, 1, 1];
  for (let row = 0; row < height; row++) {
    const distance = Math.min(row, height - 1 - row);
    const inset = edge[distance] ?? 0;
    box(ctx, dmg.ink, x + inset, y + row, width - 2 * inset, 1);
    if (distance > 0) {
      const inside = Math.max(inset + 1, edge[distance - 1] ?? 1);
      box(ctx, dmg.paper, x + inside, y + row, width - 2 * inside, 1);
    }
  }
  // Let the light fill run through the bottom stroke into the paper tail.
  box(ctx, dmg.paper, tailX - 3, y + height - 1, 7, 1);
  for (const [line, text] of lines.entries()) letters(ctx, text, x + Math.floor(width / 2), y + 7 + line * 9, 1, true);
}
