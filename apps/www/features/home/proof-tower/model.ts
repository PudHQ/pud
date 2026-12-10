import { failureHeat, faultWarning, sampleRegister } from "./register";
import { appendGlass, glassFront, glassSide } from "./glass-stack";
import { axialTravel, flightLifetime, latchRattle, lipImpulse, springProfile, type SpringProfile } from "./release";

/** One printed test per brick. Positions use model units and the clock uses seconds. */
export const instanceWidth = 12;
export const secondsPerCourse = 0.91;
export const rackCoursePitch = 0.475;
export const rackLanePitch = 1;
export const cartridgeHalfWidth = .423, cartridgeHalfHeight = .170, cartridgeMaxHalfLength = 1.455;
export const rackFront = 1.62;
const lift = rackCoursePitch, seatOffset = .0015;
const courses = 20; // Several full courses run behind the navbar, above the camera.
const below = 10; // The stock is already assembled before it reaches the bottom of the film.
const windowSize = below + courses + 1;
export const maxInstances = windowSize * 3 + 8;
export const defaultSeed = 0x505544;

export interface TowerFrame {
  time: number;
  proof: number;
  yaw: number;
  pitch: number;
}

const departureOrders = [
  [2, 0, 3, 1], [3, 2, 0, 1], [2, 3, 1, 0], [1, 3, 0, 2],
  [2, 1, 3, 0], [3, 0, 1, 2], [1, 3, 2, 0], [3, 1, 0, 2],
] as const;
function hash(n: number): number {
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad);
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97);
  return (n ^ (n >>> 15)) >>> 0;
}
const byte = (n: number, offset = 0) => ((n >>> offset) & 255) / 255;
function smooth(lo: number, hi: number, value: number) {
  const x = Math.max(0, Math.min(1, (value - lo) / (hi - lo)));
  return x * x * (3 - 2 * x);
}

function boundary(index: number, seedBits: number) {
  return index * secondsPerCourse + (index ? (byte(hash(index ^ seedBits ^ 0x5a6fda33)) - .5) * .20 : 0);
}
export function courseStartTime(index: number, seed = defaultSeed) {
  return boundary(index, hash(seed | 0));
}
export function rackCourseY(time: number, seed = defaultSeed) {
  return (feedAt(Math.max(0, time), hash(seed | 0)) % 2 - .5) * lift + seatOffset;
}
export function rackSqueeze(proof: number) {
  return 1 - (1 - glassSide / (10.65 * lift)) * smooth(.04, .92, proof);
}
function feedAt(time: number, seedBits: number, velocity = false) {
  let row = Math.floor(time / secondsPerCourse);
  if (time < boundary(row, seedBits)) row--;
  else if (time >= boundary(row + 1, seedBits)) row++;
  const a = boundary(row, seedBits), b = boundary(row + 1, seedBits);
  const u = (time - a) / (b - a);
  // Cubic Hermite travel preserves velocity when two courses take different
  // amounts of time to arrive. No per-course sawtooth or impulse reaches the bed.
  const v0 = 2 * (b - a) / (b - boundary(row - 1, seedBits));
  const v1 = 2 * (b - a) / (boundary(row + 2, seedBits) - a);
  if (velocity) return (1 + (v0 - 1) * (1 - u) * (1 - 3 * u) + (1 - v1) * u * (2 - 3 * u)) / (b - a);
  return row + u + u * (1 - u) * ((v0 - 1) * (1 - u) - (v1 - 1) * u);
}

interface Fault {
  at: number; seat: number; lane: number; sign: number; shoulder: number;
  profile: SpringProfile; energy: number; bits: number;
}
interface Course { row: number; seed: number; count: number; seats: number; hole: number; first: number; faults: [Fault, Fault] }
const spareProfile = springProfile(0,.05,1.44);
const newFault = (): Fault => ({ at: 0, seat: 0, lane: 0, sign: 1, shoulder: 1, profile: spareProfile, energy: 0, bits: 0 });
const newCourse = (): Course => ({ row: NaN, seed: NaN, count: 0, seats: 0, hole: 0, first: 0, faults: [newFault(), newFault()] });
// The renderer reads each result synchronously into its own instance buffer.
// All row and contact storage is fixed at module load, including blur samples.
const working = Array.from({ length: windowSize + 2 }, newCourse);
function requestedRelease(beat: number, seedBits: number, bits: number) {
  // Both opening posters start at .16–.18 s. Leave the first red hold on screen.
  if (beat === 0) return .638 + .035 * byte(bits);
  const group = Math.floor(beat / 7), member = beat - group * 7;
  const first = 1 + hash(group ^ seedBits ^ 0x9e3779b9) % 4;
  const shuffle = member === first ? .25 : member === first + 1 ? -.24 : 0;
  return beat * secondsPerCourse + .33 + shuffle + (byte(bits) - .5) * .25;
}
function logicalRowFor(beat: number, seedBits: number) {
  const batch = Math.floor(beat / 4) * 4;
  return batch - 5 + departureOrders[hash(batch ^ seedBits) & 7][beat - batch];
}
function actualRow(logical: number, seedBits: number) {
  return logical + Number(((logical + (seedBits & 3)) & 7) === 3);
}
export const railHeadway = .69;
function releaseTime(beat: number, seedBits: number, bits: number, parity: number) {
  let when = requestedRelease(beat, seedBits, bits), sameRail = 0;
  // Two faces may fire together. On a shared axis the earlier cartridge needs
  // room for both bodies even if the following spring throws faster. Twelve
  // periods comfortably exceed the full jitter envelope at the residual rate.
  for (let prev = beat - 1; prev >= beat - 12; prev--) {
    if ((actualRow(logicalRowFor(prev, seedBits), seedBits) & 1) !== parity) continue;
    sameRail++;
    const previous = requestedRelease(prev, seedBits, hash(prev ^ seedBits ^ 0x51ed270b));
    when = Math.max(when, previous + sameRail * railHeadway);
  }
  return when;
}
function laneOf(c: Course, seat: number) {
  return c.seats === 2 && seat >= c.hole ? seat + 1 : seat;
}
function setFault(f: Fault, logicalRow: number, c: Course, seedBits: number, otherSeat?: number) {
  const batch = Math.floor((logicalRow + 5) / 4) * 4;
  const order = departureOrders[hash(batch ^ seedBits) & 7];
  const beat = batch + order.indexOf(((logicalRow + 5) & 3) as 0 | 1 | 2 | 3);
  const bits = hash(beat ^ seedBits ^ 0x51ed270b);
  const preferred = beat === 0 || (bits & 3) !== 0 ? c.seats - 1 : 0;
  f.seat = preferred === otherSeat ? c.seats - 1 - preferred : preferred;
  f.lane = laneOf(c, f.seat) - 1;
  f.at = releaseTime(beat, seedBits, bits, c.row & 1);
  f.sign = 1;
  f.shoulder = f.lane > 0 ? -1 : f.lane < 0 ? 1 : ((bits & 32) ? 1 : -1);
  const body = hash((c.first + f.seat) ^ seedBits ^ 0x68bc21eb);
  f.profile = springProfile(bits, .047 + byte(body) * .022, cartridgeMaxHalfLength - .025 + .025 * byte(body,24));
  f.energy = .84 + .37 * byte(bits, 24);
  f.bits = bits;
}
function setCourse(c: Course, row: number, seedBits: number) {
  if (c.row === row && c.seed === seedBits) return;
  c.row = row; c.seed = seedBits;
  const serial = row + (seedBits & 3);
  const tie = (serial & 7) === 3, double = (serial & 7) === 4;
  c.seats = (serial & 3) === 3 || double ? 3 : 2;
  c.hole = hash(row ^ seedBits) % 3;
  c.first = 2 * serial + Math.floor(serial / 4) + Math.floor((serial + 3) / 8);
  c.count = tie ? 0 : double ? 2 : 1;
  if (c.count) setFault(c.faults[0], row, c, seedBits);
  // Leave complete three-seat cross ties intact. A neighboring three-seat row
  // takes the extra fault on a distinct brick; one support always survives.
  if (c.count === 2) setFault(c.faults[1], row - 1, c, seedBits, c.faults[0].seat);
}
function labelOf(birth: number, seedBits: number) {
  return (Math.imul(birth, ((seedBits >>> 8) & 255) | 1) + seedBits) & 255;
}

/** Address an actual piece at its release instant, for motion studies and captures. */
export function faultEvent(beat: number, seed = defaultSeed) {
  const seedBits = hash(seed | 0);
  const logical = logicalRowFor(beat, seedBits);
  const row = actualRow(logical, seedBits), second = row !== logical;
  const c = newCourse();
  setCourse(c, row, seedBits);
  const f = c.faults[second ? 1 : 0];
  return { time: f.at, row, lane: f.lane, sign: f.sign, axis: (row & 1) ? "z" : "x",
    freeAt: f.at + f.profile.freeAt, profile: f.profile, label: labelOf(c.first + f.seat, seedBits) };
}
// Contact can carry a release into an adjacent shelf only after it happens.
function spring(t: number, energy: number, lag: number) {
  t -= lag;
  if (t <= 0 || t >= .46) return 0;
  return 1.32 * energy * Math.exp(-10*t) * Math.sin(23.5*t) * (1-smooth(.26,.46,t));
}
const limit = (value: number, range: number) => value ? range * Math.tanh(value / range) : 0;
function write(
  data: Float32Array, i: number, x: number, y: number, z: number,
  hx: number, hy: number, hz: number, rx: number, ry: number, rz: number,
  label: number, material: number, heat: number,
) {
  data[i] = x; data[i + 1] = y; data[i + 2] = z;
  data[i + 3] = hx; data[i + 4] = hy; data[i + 5] = hz;
  data[i + 6] = rx; data[i + 7] = ry; data[i + 8] = rz;
  data[i + 9] = label; data[i + 10] = material; data[i + 11] = heat;
  return i + instanceWidth;
}

export function fillInstances(data: Float32Array, time: number, proof: number, seed = defaultSeed) {
  const p = Math.max(0, Math.min(1, proof));
  const now = Math.max(0, time);
  if (p === 1) return appendGlass(data, 0, now, 1, seed) / instanceWidth;
  const seedBits = hash(seed | 0), feed = feedAt(now, seedBits), newest = Math.floor(feed);
  const squeeze = rackSqueeze(p);
  const front = glassFront(p);
  const flightSize = 1 - smooth(.035, .67, p);
  let used = 0;
  // Future courses enter at full thickness below the film. Y=0 is just a
  // point along the carrier; only the moving glass front can cut a test brick.
  const guardRow = newest + below + 1;
  for (let j = 0; j < working.length; j++) setCourse(working[j], guardRow - j, seedBits);
  for (let j = 1; j <= windowSize; j++) {
    const row = guardRow - j, c = working[j];
    const age = feed - row, bed = (age - .5) * lift + seatOffset;
    const upper = bed + cartridgeHalfHeight, lower = bed - cartridgeHalfHeight;
    const across = (row & 1) === 0;
    for (let seat = 0; seat < c.seats; seat++) {
      const own = c.count && c.faults[0].seat === seat ? c.faults[0]
        : c.count === 2 && c.faults[1].seat === seat ? c.faults[1] : undefined;
      const airborneTime = own ? now - own.at : -1;
      if (airborneTime >= flightLifetime) continue;
      const n = c.first + seat, bits = hash(n ^ seedBits ^ 0x68bc21eb);
      const lane = laneOf(c, seat) - 1, jog = .047 + byte(bits) * .022;
      let x = across ? jog : lane, z = across ? lane : jog, dy = 0, heat = 0;
      // Three quarter-turns equal a single yaw at rest and let a north/south
      // piece tip around the physical ledge in the shader's Rz * Ry * Rx basis.
      let rx = across ? 0 : Math.PI / 2;
      let ry = across ? 0 : Math.PI / 2;
      let rz = across ? 0 : Math.PI / 2;
      let pitch = 0, roll = 0, shearX = 0, shearZ = 0;
      // A flying piece inherits the flex present at release. Later shocks
      // cannot move it. Nothing transmits through an empty seat or a second bed.
      const held = Math.max(0, airborneTime);
      const coupling = (1 - smooth(0, .16, held)) * smooth(.65, 1.15, age) * (1 - p);
      if (coupling > 0) for (let dj = -1; dj <= 1; dj++) {
        const source = working[j + dj];
        for (let k = 0; k < source.count; k++) {
          const f = source.faults[k], isOwn = dj === 0 && f.seat === seat;
          const since = now - held - f.at;
          if (since <= 0 || since > .81) continue;
          let e: number;
          if (dj === 0) {
            // Its own launch is entirely on the guide axis.
            if (isOwn || lane - f.lane !== f.shoulder) continue;
            e = spring(since, f.energy, .019) * coupling;
            if (!e) continue;
            const side = -e * f.shoulder * .085;
            if (across) shearZ += side; else shearX += side;
            dy += e * .042;
            roll += e * f.shoulder * .049;
          } else {
            // The crossing bars touch at a single bearing. Most of the impulse
            // goes into the bearing nearest the exit. Its remote end responds later.
            const distance = Math.abs(lane - f.sign);
            if (distance === 2) continue;
            const above = dj === -1; // Source has a higher row number and is below us.
            const lag = (above ? .062 : .034) + .036 * distance;
            e = spring(since, f.energy, lag) * (distance ? .42 : 1) * coupling;
            if (!e) continue;
            const along = e * f.sign * (above ? .067 : .043);
            shearX += across ? 0 : along; shearZ += across ? along : 0;
            dy += e * (above ? .059 : .038);
            pitch += e * (f.lane || f.shoulder * .34) * (above ? .061 : .042);
          }
        }
      }
      // A locked case cannot slide along its rail. Neighbours transmit only
      // bounded transverse vibration; the failing seat stays fixed during the warning.
      const play = own ? 1 - smooth(-faultWarning-.14, -faultWarning, airborneTime) : 1;
      const side = limit(across ? shearZ : shearX, .019) * play;
      if (across) z += side; else x += side;
      dy = limit(dy, .016) * play * squeeze;
      rx += limit(roll, .021) * play * squeeze;
      pitch = limit(pitch, .012) * play * squeeze;
      if (across) rz += pitch; else ry += pitch;
      if (own) {
        const t = airborneTime;
        heat = failureHeat(t);
        const profile=own.profile, outward=axialTravel(profile,t);
        x+=across?outward:0; z+=across?0:outward;
        if(t<0){
          const knock=latchRattle(t,own.bits);
          // A loose fit across the socket is visible. The rear stop prevents
          // all fore-aft movement, and the side chatter settles before launch.
          if(across)z+=.016*knock;else x+=.016*knock;
          dy+=.006*knock;
        }
        if(t>0) {
          // All corners must be out of the guide before the rear contact
          // can turn the nose up. In free flight the case keeps the angular
          // velocity from that release and the center falls under gravity.
          const impulse=lipImpulse(profile,t);
          const tip=profile.spin*impulse, cross=profile.sideSpeed*impulse;
          rx+=profile.bank*impulse;
          dy+=profile.liftSpeed*impulse;
          if(across){z+=cross; rz+=tip;}else{x+=cross; ry+=tip;}
          const air=t-profile.freeAt;
          if(air>0){
            const releaseAt=own.at+profile.freeAt;
            dy+=(feedAt(releaseAt,seedBits)+feedAt(releaseAt,seedBits,true)*air-feed)*lift*squeeze;
            dy-=.5*9.81*air*air;
          }
        }
      }
      const top = upper * squeeze + dy;
      const bottom = p > 0 ? Math.max(lower * squeeze + dy, front + .004) : lower * squeeze + dy;
      if (top - bottom < .001) continue;
      // The pilot is on local +X. Turn the Z cartridges end for end about
      // their own up axis; only the material orientation changes, including in flight.
      if (!across) { rx = -rx; ry -= Math.PI; }
      used = write(data, used, x, (top + bottom) * .5, z,
        cartridgeMaxHalfLength - .025 + .025 * byte(bits, 24), (top - bottom) * .5, cartridgeHalfWidth,
        rx, ry, rz, labelOf(n, seedBits), (across ? 0 : 1) + sampleRegister(bits, now, own?.at), heat * flightSize);
    }
  }
  return appendGlass(data, used, now, p, seed) / instanceWidth;
}
