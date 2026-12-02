import { crc32, deflateSync } from "node:zlib";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Vector = [number, number, number];

const publicDirectory = new URL("../../apps/www/public/", import.meta.url);
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const add = (a: Vector, b: Vector, scale = 1): Vector =>
  [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
const unit = (vector: Vector): Vector => {
  const length = Math.hypot(...vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
};
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const light = unit([-0.51, -0.56, 0.9]);

function chunk(type: string, payload: Buffer) {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(payload.length);
  const body = Buffer.concat([Buffer.from(type), payload]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([size, body, checksum]);
}

function png(width: number, height: number, pixels: Uint8Array, rgba = false) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = rgba ? 6 : 2;
  const stride = width * (rgba ? 4 : 3);
  const rows = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) rows.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

function corkTile() {
  const size = 480;
  const grid = 72;
  const pitch = size / grid;
  const wrap = (value: number, period: number) => (value % period + period) % period;
  const hash = (x: number, y: number, salt: number) => {
    let value = Math.imul(x + salt * 13, 374761393) + Math.imul(y + salt * 17, 668265263);
    value = Math.imul(value ^ (value >>> 13), 1274126177);
    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
  };
  const samples = Array.from({ length: grid * grid }, (_, index) => {
    const x = index % grid;
    const y = Math.floor(index / grid);
    return [0.08 + hash(x, y, 1) * 0.84, 0.08 + hash(x, y, 2) * 0.84, hash(x, y, 3), hash(x, y, 4)] as const;
  });
  const heights = new Float32Array(size * size);
  const colors = new Float32Array(size * size);
  const pores = new Float32Array(size * size);
  const pixels = new Uint8Array(size * size * 3);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / pitch + 0.22 * Math.sin((x * 4 + y * 9) / size * Math.PI * 2);
      const v = y / pitch + 0.19 * Math.sin((x * 11 - y * 7) / size * Math.PI * 2);
      let best = Infinity;
      let second = Infinity;
      let grain = samples[0]!;
      for (let row = Math.floor(v) - 1; row <= Math.floor(v) + 1; row++) {
        for (let col = Math.floor(u) - 1; col <= Math.floor(u) + 1; col++) {
          const sample = samples[wrap(row, grid) * grid + wrap(col, grid)]!;
          const distance = (u - col - sample[0]) ** 2 + (v - row - sample[1]) ** 2;
          if (distance >= best) {
            second = Math.min(second, distance);
          } else {
            second = best;
            best = distance;
            grain = sample;
          }
        }
      }
      const index = y * size + x;
      const seam = 1 - clamp((Math.sqrt(second) - Math.sqrt(best)) * 5.7);
      const fleck = hash(x, y, 6) - 0.5;
      heights[index] = (1 - seam * seam) * (0.2 + 0.59 * grain[3]) + fleck * 0.29;
      colors[index] = (grain[2] - 0.5) * 30 + fleck * 16 - seam * 10;
      pores[index] = grain[2] < 0.045 ? 14 * Math.max(0, 1 - best * 9) : 0;
    }
  }
  const heightAt = (x: number, y: number) => heights[wrap(y, size) * size + wrap(x, size)] ?? 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const index = y * size + x;
      const normal = unit([heightAt(x - 1, y) - heightAt(x + 1, y), heightAt(x, y - 1) - heightAt(x, y + 1), 2.3]);
      const relief = (dot(normal, light) - light[2]) * 42;
      const variation = colors[index]! + relief - pores[index]!;
      const ground = 4.5 * Math.sin((x * 3 + y * 2) / size * Math.PI * 2);
      pixels[index * 3] = clamp(198 + variation + ground, 0, 255);
      pixels[index * 3 + 1] = clamp(148 + variation * 1.08 + ground, 0, 255);
      pixels[index * 3 + 2] = clamp(93 + variation * 1.11 + ground, 0, 255);
    }
  }
  return png(size, size, pixels);
}

const axis = unit([-0.305, -0.633, 0.712]);
const view: Vector = [0, 0, 1];
const pinProfile: readonly [height: number, radius: number][] = [
  [0.008, 0], [0.045, 0.065], [0.108, 0.068], [0.124, 0.185], [0.156, 0.225],
  [0.203, 0.226], [0.245, 0.200], [0.286, 0.158], [0.390, 0.130], [0.506, 0.141], [0.596, 0.203],
  [0.666, 0.283], [0.700, 0.365], [0.730, 0.419], [0.768, 0.438], [0.816, 0.438],
  [0.848, 0.421], [0.874, 0.387], [0.890, 0.315], [0.901, 0.221], [0.906, 0.120], [0.908, 0],
];
const flanks = pinProfile.slice(1).map(([top, radius], index) => {
  const [base, lowerRadius] = pinProfile[index]!;
  return { base, top, lowerRadius, slope: (radius - lowerRadius) / (top - base) };
});
const rimLight = unit([0.7, 0.4, 0.58]);
const panel = [
  [-0.65, -0.63], [-0.51, -0.63], [-0.37, -0.63], [-0.65, -0.43], [-0.51, -0.43], [-0.37, -0.43],
].map(([x, y]) => {
  const direction = unit([x!, y!, 0.9]);
  return { direction, half: unit(add(direction, view)) };
});

function cast(origin: Vector, ray: Vector) {
  const startHeight = dot(origin, axis);
  const heightSpeed = dot(ray, axis);
  const startRadial = add(origin, axis, -startHeight);
  const radialSpeed = add(ray, axis, -heightSpeed);
  const radialDistance = dot(startRadial, startRadial);
  const radialDot = dot(startRadial, radialSpeed);
  const radialVelocity = dot(radialSpeed, radialSpeed);
  let time = Infinity;
  let flank: (typeof flanks)[number] | undefined;
  for (const face of flanks) {
    const radius = face.lowerRadius + face.slope * (startHeight - face.base);
    const radiusSpeed = face.slope * heightSpeed;
    const a = radialVelocity - radiusSpeed * radiusSpeed;
    const b = 2 * (radialDot - radius * radiusSpeed);
    const c = radialDistance - radius * radius;
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0 || Math.abs(a) < 0.00000001) continue;
    const root = Math.sqrt(discriminant);
    for (const intersection of [(-b + root) / (2 * a), (-b - root) / (2 * a)]) {
      const height = startHeight + intersection * heightSpeed;
      if (intersection > 0.0001 && intersection < time && height >= face.base && height <= face.top) {
        time = intersection;
        flank = face;
      }
    }
  }
  if (!flank) return undefined;
  const point = add(origin, ray, time);
  const height = dot(point, axis);
  const normal = unit(add(unit(add(point, axis, -height)), axis, -flank.slope));
  return { point, height, normal };
}

function pinAtlas() {
  const scale = 3;
  const width = 38 * scale;
  const height = 36 * scale;
  const finishes: Vector[] = [[232, 63, 43], [19, 155, 189], [236, 159, 28], [158, 44, 73]];
  const pixels = new Uint8Array(width * height * finishes.length * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // The paper and the CSS transform origin both meet the pin at 21,25 CSS px.
      const surface: Vector = [((x + 0.5) / scale - 21) / 20, ((y + 0.5) / scale - 25) / 20, 0];
      const hit = cast(add(surface, view, 2), [0, 0, -1]);
      const origin = hit ? add(hit.point, hit.normal, 0.0002) : surface;
      let illuminated = 0;
      let diffuse = 0;
      let highlight = 0;
      for (const sample of panel) {
        if (cast(origin, sample.direction)) continue;
        illuminated++;
        if (hit) {
          diffuse += Math.max(0, dot(hit.normal, sample.direction));
          highlight += Math.max(0, dot(hit.normal, sample.half)) ** 58;
        }
      }
      const visibility = illuminated / panel.length;
      for (const [index, color] of finishes.entries()) {
        const offset = (y * width * finishes.length + index * width + x) * 4;
        if (!hit) {
          const contact = 0.31 * Math.exp(-dot(surface, surface) * 105);
          pixels.set([43, 24, 16, Math.round(255 * (0.41 * (1 - visibility) + contact))], offset);
          continue;
        }
        const material = hit.height < 0.12 ? [143, 142, 135] : color;
        const rim = Math.max(0, dot(hit.normal, rimLight)) * 0.16;
        const fill = 0.19 + 0.87 * diffuse / panel.length + rim;
        const reflection = 0.82 * highlight / panel.length
          + (1 - Math.max(0, dot(hit.normal, view))) ** 4 * (0.014 + rim * 0.17);
        const rgb = material.map(channel => Math.round(255 * clamp(((channel / 255) ** 2.2 * fill + reflection) ** (1 / 2.2))));
        pixels.set([...rgb, 255], offset);
      }
    }
  }
  return png(width * finishes.length, height, pixels, true);
}

const scratch = await mkdtemp(join(tmpdir(), "pud-cork-"));
try {
  const source = join(scratch, "cork.png");
  await Bun.write(source, corkTile());
  const corkResult = Bun.spawnSync(["cwebp", "-quiet", "-q", "88", source, "-o", fileURLToPath(new URL("supporter-cork.webp", publicDirectory))],
    { stderr: "inherit" });
  if (corkResult.exitCode !== 0) throw new Error("Could not encode the cork tile.");
} finally {
  await rm(scratch, { recursive: true });
}
await Bun.write(new URL("supporter-pins.png", publicDirectory), pinAtlas());
