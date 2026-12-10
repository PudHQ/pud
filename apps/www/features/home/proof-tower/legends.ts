import { labelStock, testLabels } from "./bank";

export const legendAtlas = {
  columns: 8, rows: 32, tileWidth: 256, tileHeight: 32,
  guard: 7, fontSize: 19, texelsPerUnit: 102, leftInset: .455, maxStickerTexels: 231,
} as const;

export function tileOrigin(id: number): [number, number] {
  const a = legendAtlas;
  return [(id % a.columns) * a.tileWidth, Math.floor(id / a.columns) * a.tileHeight];
}

/** Reference layout for the GLSL projection. The same physical length moves
 * through the same number of texels on either axis of the face. */
export function legendTexel(id: number, u: number, v: number, halfWidth: number, halfHeight: number) {
  const a = legendAtlas, [x, y] = tileOrigin(id);
  return [x + ((u + 1) * halfWidth - a.leftInset) * a.texelsPerUnit,
    y + a.tileHeight / 2 - v * halfHeight * a.texelsPerUnit];
}

export function fitLegendType(maxWidth: number, ascent: number, descent: number) {
  const a = legendAtlas;
  // Even the widest installed fallback has to leave some exposed molding at
  // the far end of the shortest cartridge. The atlas guard alone can't do this.
  const scale = Math.min(1, (a.maxStickerTexels - 2 * a.guard) / Math.max(1, maxWidth),
    (a.tileHeight - 2 * a.guard) / Math.max(1, ascent + descent));
  return { size: a.fontSize * scale, baseline: (a.tileHeight + (ascent - descent) * scale) / 2 };
}

export function makeLegends(atlas = document.createElement("canvas")) {
  const a = legendAtlas;
  atlas.width = a.columns * a.tileWidth;
  atlas.height = a.rows * a.tileHeight;
  const ctx = atlas.getContext("2d");
  if (!ctx) throw Error("Could not paint test legends");

  // Measure once in the native typeface. Long, fully spelled types can use
  // smaller type while a short function keeps the original cap height.
  const font = (px: number) => `600 ${px}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.font = font(a.fontSize);
  const glyphs = [...new Set(testLabels.join(""))].join("");
  const sample = ctx.measureText(glyphs);
  const widths = testLabels.map(label => ctx.measureText(label).width);
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, atlas.width, atlas.height);
  testLabels.forEach((label, i) => {
    const [x, y] = tileOrigin(i);
    const { size, baseline }=fitLegendType(widths[i],sample.actualBoundingBoxAscent,sample.actualBoundingBoxDescent);
    ctx.font=font(size);
    // One texel in the unused guard stores the die-to-trim width and stock
    // index. The red print channel stays black here, even after mip filtering.
    ctx.fillStyle = `rgb(0,${Math.ceil(widths[i]*size/a.fontSize-1e-8)},${labelStock[i]})`;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = "#fff";
    ctx.fillText(label, x + a.guard, y + baseline);
  });
  return atlas;
}
