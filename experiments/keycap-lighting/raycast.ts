import { crc32, deflateSync } from "node:zlib";

type Point = [number, number, number];
type Plane = { normal: Point; limit: number };
type Profile = { name: string; width: number; height: number; shoulder: number; front: number; top: number };
type Pose = { name: string; travel: number; roll: number; pointerX: number };

const pitch = Math.PI / 7.5;
const sin = Math.sin(pitch);
const cos = Math.cos(pitch);
const cameraRay: Point = [0, -sin, -cos];
const deck = 1.4;
const lift = 5.5;
const epsilon = 0.0001;
const profiles: Profile[] = [
  { name: "standard", width: 128, height: 41, shoulder: 6, front: 8, top: 2 },
  { name: "large", width: 318, height: 75, shoulder: 10, front: 14, top: 3 },
];
const poses: Pose[] = [
  { name: "rest", travel: 0, roll: 0, pointerX: 0.5 },
  { name: "hover right", travel: 0.35, roll: 0.2725, pointerX: 0.86 },
  { name: "press right", travel: 1.38, roll: 0.32, pointerX: 0.86 },
  { name: "press left", travel: 1.38, roll: 0.32, pointerX: 0.14 },
];
const lights: Point[] = [];
for (let row = 0; row < 7; row++) {
  for (let column = 0; column < 7; column++) {
    lights.push([-88 + (column - 3) * 32, -66 + (row - 3) * 29, 230]);
  }
}

const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const at = (o: Point, d: Point, t: number): Point => [o[0] + t * d[0], o[1] + t * d[1], o[2] + t * d[2]];
const cross = (a: Point, b: Point): Point =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: Point): Point => {
  const length = Math.hypot(...a);
  return [a[0] / length, a[1] / length, a[2] / length];
};

function rounded(width: number, back: number, front: number, radius: number, z: number) {
  const points: Point[] = [];
  const centers: [number, number][] = [[width / 2 - radius, front - radius], [radius - width / 2, front - radius],
    [radius - width / 2, back + radius], [width / 2 - radius, back + radius]];
  for (const [corner, [x, y]] of centers.entries()) {
    for (let step = 0; step <= 4; step++) {
      const angle = (corner + step / 4) * Math.PI / 2;
      points.push([x + radius * Math.cos(angle), y + radius * Math.sin(angle), z]);
    }
  }
  return points;
}

function plane(normal: Point, point: Point): Plane {
  return { normal, limit: dot(normal, point) };
}

function walls(bottom: Point[], top: Point[]): Plane[] {
  // These rings are generated with matching vertices in the same winding order.
  return bottom.map((point, index) => {
    const edge = sub(bottom[(index + 1) % bottom.length]!, point);
    return plane(unit(cross(edge, sub(top[index]!, point))), point);
  });
}

function intersect(origin: Point, direction: Point, planes: Plane[]) {
  let enter = 0;
  let exit = Infinity;
  let first: Plane | undefined;
  let last: Plane | undefined;
  for (const boundary of planes) {
    const remaining = boundary.limit - dot(boundary.normal, origin);
    const speed = dot(boundary.normal, direction);
    if (Math.abs(speed) < epsilon) {
      if (remaining < 0) return;
      continue;
    }
    const t = remaining / speed;
    if (speed < 0 && t > enter) {
      enter = t;
      first = boundary;
    } else if (speed > 0 && t < exit) {
      exit = t;
      last = boundary;
    }
    if (enter > exit) return;
  }
  return { enter, exit, first, last };
}

function model(profile: Profile, pose: Pose) {
  const halfDepth = profile.height / (2 * cos);
  const radius = profile.name === "large" ? 7 : 5;
  const rise = profile.front * 1.5;
  const rotation = Math.atan2((pose.pointerX - 0.5) * 3.6 * pose.roll, profile.width * sin);
  const turn = ([x, y, z]: Point): Point => [
    x * Math.cos(rotation) + (z - lift) * Math.sin(rotation),
    y,
    lift - pose.travel / sin - x * Math.sin(rotation) + (z - lift) * Math.cos(rotation),
  ];
  const lower = rounded(profile.width, -halfDepth, halfDepth, radius, lift);
  const upper = rounded(profile.width - 2 * profile.shoulder,
    -halfDepth + (profile.top + rise * sin) / cos,
    halfDepth - (profile.front - rise * sin) / cos, radius - 0.5, lift + rise);
  const mold = walls(lower.map(turn), upper.map(turn));
  const axis = unit(sub(turn([0, 0, 1]), turn([0, 0, 0])));
  const crown = plane(axis, turn(upper[0]!));
  mold.push(crown, plane(sub([0, 0, 0], axis), turn(lower[0]!)));
  const frontY = halfDepth * cos - lift * sin;
  const opening = rounded(profile.width + 2, -halfDepth + ((deck - lift) * sin - 1) / cos,
    (frontY + 4 + deck * sin) / cos, radius + 1, 0);
  const recess = walls(opening, opening.map(([x, y]) => [x, y, deck]));
  return { mold, crown, recess, frontY };
}

type Model = ReturnType<typeof model>;

function lightAt(scene: Model, point: Point, normal: Point, includeRim: boolean) {
  const origin = at(point, normal, epsilon * 4);
  let value = 0;
  let visible = 0;
  for (const light of lights) {
    const direction = sub(light, origin);
    const hit = intersect(origin, direction, scene.mold);
    if (hit && hit.enter < 1) continue;
    if (includeRim && point[2] < deck - epsilon) {
      const atDeck = at(origin, direction, (deck - origin[2]) / direction[2]);
      if (scene.recess.some(wall => dot(wall.normal, atDeck) > wall.limit)) continue;
    }
    visible++;
    value += Math.max(0, dot(normal, unit(direction)));
  }
  return { value: value / lights.length, fraction: visible / lights.length };
}

const up: Point = [0, 0, 1];

function imageRay(scene: Model, x: number, y: number) {
  const origin: Point = [x, y * cos + 120 * sin, -y * sin + 120 * cos];
  const lipTime = (deck - origin[2]) / cameraRay[2];
  const key = intersect(origin, cameraRay, scene.mold);
  if (key?.first && key.enter < lipTime) {
    return { point: at(origin, cameraRay, key.enter), normal: key.first.normal,
      material: [222, 211, 186], isCrown: key.first === scene.crown };
  }
  const lip = at(origin, cameraRay, lipTime);
  if (scene.recess.some(wall => dot(wall.normal, lip) > wall.limit)) {
    return { point: lip, normal: up, material: [154, 148, 137] };
  }
  const floorTime = -origin[2] / cameraRay[2];
  const wall = intersect(lip, cameraRay, scene.recess);
  if (wall?.last && lipTime + wall.exit < floorTime) {
    return { point: at(lip, cameraRay, wall.exit), normal: sub([0, 0, 0], wall.last.normal),
      material: [100, 96, 89] };
  }
  return { point: at(origin, cameraRay, floorTime), normal: up, material: [104, 100, 94] };
}

function castEdge(scene: Model, minimum: number) {
  for (let y = scene.frontY - 3; y < scene.frontY + 30; y += 0.05) {
    if (lightAt(scene, [0, y / cos, 0], up, false).fraction >= minimum) return y;
  }
  throw new Error("The cast shadow extends beyond the sampled floor.");
}

const cellWidth = 350;
const cellHeight = 98;
const imageWidth = cellWidth * poses.length;
const imageHeight = cellHeight * profiles.length;
const stride = imageWidth * 3 + 1;
const pixels = Buffer.alloc(stride * imageHeight);
const measurements = [];

for (const [row, profile] of profiles.entries()) {
  for (const [column, pose] of poses.entries()) {
    const scene = model(profile, pose);
    const edge = castEdge(scene, 0.5);
    const penumbra = castEdge(scene, 0.85) - castEdge(scene, 0.15);
    let crownVisibility = 1;
    for (let y = 2; y < cellHeight - 2; y++) {
      for (let x = 2; x < cellWidth - 2; x++) {
        const sample = imageRay(scene, x - cellWidth / 2 + 0.5, y - cellHeight / 2 + 0.5);
        const light = lightAt(scene, sample.point, sample.normal, true);
        if (sample.isCrown) crownVisibility = Math.min(crownVisibility, light.fraction);
        const tone = Math.sqrt(0.35 + 0.65 * light.value);
        const pixel = (row * cellHeight + y) * stride + 1 + (column * cellWidth + x) * 3;
        for (const [channel, value] of sample.material.entries()) pixels[pixel + channel] = Math.round(value * tone);
      }
    }
    measurements.push({ profile: profile.name, pose: pose.name, crownVisibility,
      shadowPastCap: +(edge - scene.frontY - pose.travel).toFixed(2), penumbra: +penumbra.toFixed(2) });
  }
}

function chunk(name: string, bytes: Buffer) {
  const type = Buffer.from(name);
  const suffix = Buffer.alloc(4);
  suffix.writeUInt32BE(crc32(Buffer.concat([type, bytes])));
  const length = Buffer.alloc(4);
  length.writeUInt32BE(bytes.length);
  return Buffer.concat([length, type, bytes, suffix]);
}

const header = Buffer.alloc(13);
header.writeUInt32BE(imageWidth, 0);
header.writeUInt32BE(imageHeight, 4);
header[8] = 8;
header[9] = 2;
await Bun.write(Bun.argv[2] ?? "/tmp/pud-keycap-lighting.png", Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", header),
  chunk("IDAT", deflateSync(pixels)),
  chunk("IEND", Buffer.alloc(0)),
]));
console.table(measurements);
