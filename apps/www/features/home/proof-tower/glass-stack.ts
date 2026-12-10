import { glassStock } from "./glass-stock";

/** Suspended optical blanks, one per property. The pitch includes a real air gap. */
export const glassSide = 3.02;
export const glassGap = .072;
export const glassSpeed = .50;
export const engravingCount = 16;
const stride = 12;
export const glassFront = (p: number) => -5.5 + (p * p * (3 - 2 * p)) * 17;

// An eight-course repeat lets time advance indefinitely without respawning a
// block on screen. Stock and engraving belong to the course, not its height.
export const glassCourses = [
  [1.52, 1], [3.34, 2], [2.12, 0], [3.82, 3],
  [1.74, 2], [2.82, 0], [2.06, 3], [3.14, 1],
] as const;
export const glassPeriod = glassCourses.reduce((n, [height]) => n + height + glassGap, 0);

export function appendGlass(data: Float32Array, offset: number, time: number, proof: number, seed: number) {
  if (proof <= .0001) return offset;
  const half = glassSide / 2, n = glassCourses.length;
  const travel = Math.max(0, time) * glassSpeed + glassSide * .38;
  const whole = Math.floor(travel / glassPeriod), phase = travel - whole * glassPeriod;
  const front = glassFront(proof), salt = ((seed ^ (seed >>> 13)) | 0) & 15;
  for (let batch = Math.floor((-5.5 - phase) / glassPeriod); batch * glassPeriod + phase < front; batch++) {
    let bottom = batch * glassPeriod + phase;
    for (let i = 0; i < n && bottom < front; i++) {
      const [height, stock] = glassCourses[(i + salt) % n];
      const top = Math.min(bottom + height, front);
      if (top > -5.5 && top - bottom >= .002) {
        const h = (top - bottom) / 2;
        const id = (((batch - whole) * n + i) * 7 + salt) & (engravingCount - 1);
        data[offset] = 0; data[offset+1] = bottom+h; data[offset+2] = 0;
        data[offset+3] = half; data[offset+4] = h; data[offset+5] = half;
        data[offset+6] = 0; data[offset+7] = 0; data[offset+8] = 0;
        data[offset+9] = id; data[offset+10] = 3; data[offset+11] = stock/(glassStock.length-1);
        offset += stride;
      }
      bottom += height + glassGap;
    }
  }
  return offset;
}
