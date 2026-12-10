// The binder punches are baked offline to keep their fibres registered at every width.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const publicDir = new URL("../../../apps/www/public/rory-letter/", import.meta.url);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function smooth(lo: number, hi: number, x: number) {
  const t = clamp((x - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}
function grain(x: number, y: number, seed: number) {
  let h = Math.imul(0x5f356495, x) ^ Math.imul(0x1f123bb5, y) ^ Math.imul(0x6c8e9cf5, seed);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return ((h ^ (h >>> 12)) >>> 0) / 0x100000000;
}
function noise(x: number, y: number, seed: number) {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(grain(i, j, seed), grain(i+1, j, seed), u), mix(grain(i, j+1, seed), grain(i+1, j+1, seed), u), v);
}
function plate(name: string, width: number, height: number, rgba: Uint8Array) {
  const p = Bun.spawnSync(["magick", "-size", `${width}x${height}`, "-depth", "8", "rgba:-",
    "-strip", "-define", "webp:lossless=true", "-define", "webp:method=6", "webp:-"], { stdin: rgba });
  if (!p.success) throw new Error(String(p.stderr));
  writeFileSync(fileURLToPath(new URL(name, publicDir)), p.stdout);
}

function punches() {
  const n = 64, r = 19, rims = new Uint8Array(3*n*n*4);
  for (let k = 0; k < 3; k++) {
    const mask = new Uint8Array(n*n*4), phase = (k + 1) * 1.86;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + .5 - n/2) / r, v = (y + .5 - n/2) / r, a = Math.atan2(v, u);
      const knot = (angle: number, halfWidth: number) => {
        const d = Math.atan2(Math.sin(a-angle), Math.cos(a-angle)) / halfWidth;
        return Math.exp(-d*d);
      };
      // A mostly round steel punch leaves a short crushed flat and one or two
      // small tufts of uncut paper. The same signed distance registers both plates.
      const contour = 1 + .023*Math.sin(2*a + phase) + .012*Math.cos(3*a - phase)
        - .091*knot(phase - 1.35, .28) - .057*knot(phase + .23, .083)
        + .034*knot(phase + 1.06, .21) + .018*(noise(3*u, 7*v, 40+k) - .5);
      const d = r * (Math.hypot(u, v) - contour);
      const p = 4*(n*y+x);
      const alpha = 1 - smooth(-.55, .55, d);
      mask[p] = mask[p+1] = mask[p+2] = 255;
      mask[p+3] = Math.round(255*alpha);
      if (d < -4.5 || d > 5.5) continue;
      const incidence = -.62*Math.cos(a) - .78*Math.sin(a);
      const tooth = noise((x+.23*y)*.37, y*1.14, 71+k);
      const crush = .48 + .4*knot(phase-1.35,.59) + .17*tooth;
      const shade = Math.max(0, incidence+.12) * (.39*Math.exp(-(((d+.64)/1.68)**2))
        + .10*crush*Math.exp(-(((d-.9)/2.2)**2)));
      const glint = Math.max(0, -incidence+.21) * (.45+.34*tooth)
        * Math.exp(-(((d-.88)/(1.62*crush+.34))**2));
      const neutral = .13*crush*Math.exp(-(((d-.10)/.62)**2));
      const dark = shade + neutral, opacity = Math.max(glint, dark);
      if (opacity < .008) continue;
      const q = 4*(y*3*n+k*n+x);
      const color = glint > dark ? [255, 254, 245] : [65, 50, 34];
      rims.set([...color, Math.round(255*opacity)], q);
    }
    plate(`punch-${k+1}.webp`, n, n, mask);
  }
  plate("punch-lips.webp", n*3, n, rims);
}

punches();
