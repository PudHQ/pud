// A translucent kozo tape strip with thumb pressure, ragged ends and ink on its fibres.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const w = 624, h = 102, field = new Float32Array(w * h);
// A 46px, 700-weight Courier Prime impression, set from the same licensed face
// as the letter. Keep the alpha plate so printing never depends on system fonts.
const plate = fileURLToPath(new URL("./washi-legend.png", import.meta.url));
const glyphs = Bun.spawnSync(["magick", plate, "-depth", "8", "gray:-"]);
if (!glyphs.success || glyphs.stdout.length !== w * h) throw Error("Invalid washi ink plate");
let seed = 0x7a5c17;
function rnd() { seed = (Math.imul(1664525, seed) + 1013904223) >>> 0; return seed / 4294967296; }
const bound = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
for (let f = 0; f < 10900; f++) {
  const x = rnd() * w, y = rnd() * h, theta = (rnd() - .5) * (rnd() < .7 ? 1.05 : 4.9);
  const n = 2 + Math.floor(rnd() ** 2 * 49), a = (rnd() - .41) * 29, curve = (rnd() - .5) * 5;
  for (let j = 0; j < n; j++) {
    const k = j / n, dx = x + j * Math.cos(theta), dy = y + j * Math.sin(theta) + Math.sin(k * Math.PI) * curve;
    const px = Math.floor(dx), py = Math.floor(dy), fade = Math.sin(k * Math.PI) * a;
    if (px < 0 || px + 1 >= w || py < 0 || py + 1 >= h) continue;
    const t = dx - px, u = dy - py, i = py * w + px;
    field[i] += (1 - t) * (1 - u) * fade; field[i + 1] += t * (1 - u) * fade;
    field[i + w] += (1 - t) * u * fade; field[i + w + 1] += t * u * fade;
  }
}
const tooth = Array.from({length:h}, (_, y) => Math.cos(y * 1.48) * 1.5 + Math.sin(y * .46) * 2.4 + (rnd() - .45) * 3.5);
const rgba = new Uint8Array(w * h * 4);
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const fine = field[y * w + x], grain = (rnd() - .52) * 12;
  const left = 13 + tooth[y] + .057 * y + 2 * Math.sin(y / 11);
  const right = w - 11 + tooth[h - y - 1] - .078 * y + 2 * Math.sin(y / 6);
  const lip = Math.min(y - 6 - .8 * Math.sin(x * .064) - .45 * Math.sin(x * .51), h - 7 - y + .8 * Math.sin(x * .037));
  const edge = Math.min(x - left, right - x, lip) + fine * .08;
  const wave = Math.sin((x - y * .57 + 7 * Math.sin(x * .008)) * .21);
  const ribs = bound((wave - .1 + fine * .026) * 2.8) * bound(Math.max(83 - x, x - (w - 81)) / 12);
  const print = Math.max(ribs, glyphs.stdout[y * w + x] / 255 * bound(1 + fine * .006 + grain * .006, .76, 1));
  const crease = Math.exp(-Math.abs(x - (122 + y * .57)) / 2.5) - .50 * Math.exp(-Math.abs(x - (125 + y * .57)) / 1.5);
  const glazed = 3 * Math.sin(x * .025 + y * .05) + grain + fine * .49 - 18 * crease;
  const col = [225 + glazed, 185 + glazed * .81, 81 + glazed * .65];
  const black = [.19, .185, .15];
  for (let c = 0; c < 3; c++) rgba[4 * (y * w + x) + c] = bound(col[c] * (1 - .97 * print) + (255 * black[c] + grain + fine * .61) * .97 * print, 0, 255);
  const aa = bound(edge * .96 + .45), alpha = bound(.61 + .35 * print + .035 * Math.cos((x+y) / 35) + fine * .003 + grain * .003 + .13 * Math.exp(-Math.abs(edge) / 1.8));
  rgba[4 * (y * w + x) + 3] = Math.round(aa * alpha * 255);
}
const encoded = Bun.spawnSync(["magick", "-size", w+"x"+h, "-depth", "8", "rgba:-", "-strip", "-quality", "92", "-define", "webp:alpha-quality=100", "webp:-"], {stdin:rgba});
if (!encoded.success) throw Error(encoded.stderr.toString());
writeFileSync(fileURLToPath(new URL("./printed-washi.webp", import.meta.url)), encoded.stdout);
