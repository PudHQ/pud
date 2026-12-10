// Rebuild the stationary cellulose and four feathered edges of the letter stock.
// The ink, ruling, punch holes and all text remain separate from these assets.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const assets = fileURLToPath(new URL("../../../apps/www/public/rory-letter/", import.meta.url));
let seed = 0xac911ace;
function random() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 0x100000000;
}

const size = 192;
const density = new Float32Array(size * size);
function ink(x: number, y: number, value: number) {
  // Wrapping every fibre at both edges makes the tile seamless.
  const i = ((y + size) % size) * size + (x + size) % size;
  density[i] += value;
}
for (let i = 0; i < 2500; i++) {
  const x = random() * size, y = random() * size;
  const direction = (random() - .5) * Math.PI * (random() < .7 ? .42 : 2);
  const length = 1 + random() ** 2 * 13, width = .21 + random() * .36;
  const bend = (random() - .5) * .9, tone = (random() - .30) * .075;
  const dx = Math.cos(direction), dy = Math.sin(direction);
  for (let k = 0; k < Math.ceil(length * 2); k++) {
    const t = k / (length * 2), arch = 4 * t * (1 - t);
    const px = x + dx * t * length - dy * arch * bend, py = y + dy * t * length + dx * arch * bend;
    for (let iy = Math.floor(py - 1); iy <= Math.ceil(py + 1); iy++) {
      for (let ix = Math.floor(px - 1); ix <= Math.ceil(px + 1); ix++) {
        const d = ((px - ix) ** 2 + (py - iy) ** 2) / (2 * width ** 2);
        ink(ix, iy, Math.exp(-d) * tone * arch * .6);
      }
    }
  }
}
const pixels = new Uint8Array(size * size * 4);
for (let i = 0; i < density.length; i++) {
  const shade = density[i] + (random() - .48) * .072;
  const base = shade >= 0 ? [102, 87, 59] : [255, 255, 255];
  pixels.set([...base, Math.round(255 * Math.min(.18, Math.abs(shade)))], 4 * i);
}
const encoded = Bun.spawnSync(["magick", "-size", `${size}x${size}`, "-depth", "8", "rgba:-", "-strip", "-define", "webp:lossless=true", "webp:-"], { stdin: pixels });
if (!encoded.success) throw new Error(encoded.stderr.toString());
writeFileSync(`${assets}paper-fibres.webp`, encoded.stdout);

function deckle(id: string, vertical: boolean) {
  const low = Array.from({ length: 12 }, () => random() * .5);
  const coordinates: string[] = [];
  for (let v = 0; v <= size; v++) {
    const p = v / 16, mix = p % 1;
    const ridge = low[Math.floor(p) % 12] * (1 - mix) + low[(Math.floor(p) + 1) % 12] * mix;
    const cut = (.19 + ridge + random() ** 2 * .55).toFixed(2);
    coordinates.push(vertical ? `${cut} ${v}` : `${v} ${cut}`);
  }
  return `<pattern id="${id}" width="${vertical ? 2 : size}" height="${vertical ? size : 2}" patternUnits="userSpaceOnUse"><path d="M0 0 L${coordinates.join(" ")} L${vertical ? `0 ${size}` : `${size} 0`} Z"/></pattern>`;
}
// A four-sided alpha plate follows the proportions of the sheet and stays
// subpixel at phone sizes. Only the edge artwork stretches. The holes stay round.
const contour = `<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" width="1080" height="768" viewBox="0 0 1080 768" preserveAspectRatio="none">
<defs>${deckle("h", false)}${deckle("v", true)}
<mask id="edge" maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
<rect width="100%" height="100%" fill="white"/>
<rect width="100%" height="2" fill="url(#h)"/><rect width="2" height="100%" fill="url(#v)"/>
<svg aria-hidden="true" y="100%" width="100%" height="2" overflow="visible"><rect width="100%" height="2" transform="scale(1 -1)" fill="url(#h)"/></svg>
<svg aria-hidden="true" x="100%" width="2" height="100%" overflow="visible"><rect width="2" height="100%" transform="scale(-1 1)" fill="url(#v)"/></svg>
</mask></defs><rect width="100%" height="100%" fill="white" mask="url(#edge)"/></svg>`;
writeFileSync(`${assets}paper-edge.svg`, contour);
