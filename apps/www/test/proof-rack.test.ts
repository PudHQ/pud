import { expect, test } from "bun:test";
import { Euler, Ray, Triangle, Vector3 } from "three";
import { defaultSeed, faultEvent, fillInstances, instanceWidth, maxInstances, rackCoursePitch } from "../features/home/proof-tower/model";
import { writePilotLights } from "../features/home/proof-tower/pilots";
import { buildRack, frontPost } from "../features/home/proof-tower/rack";

test("the red die follows the nose on both guides and around an airborne turn", () => {
  const data = new Float32Array(maxInstances * instanceWidth), light = new Float32Array(12);
  const events = Array.from({ length: 12 }, (_, beat) => faultEvent(beat, defaultSeed));
  for (const axis of ["x", "z"] as const) {
    const event = events.find(e => e.axis === axis)!;
    for (const time of [event.time + .08, event.freeAt + .22]) {
      const count = fillInstances(data, time, 0, defaultSeed);
      let i = 0;
      while (i < count * instanceWidth && data[i + 9] !== event.label) i += instanceWidth;
      expect(i).toBeLessThan(count * instanceWidth);
      const piece = data.subarray(i, i + instanceWidth);
      expect(writePilotLights(piece, 1, light)).toBe(1);
      const offset = new Vector3().fromArray(light).sub(new Vector3().fromArray(piece));
      // The renderer applies local X, then Y, then Z rotations to the box.
      const forward = new Vector3(1, 0, 0).applyEuler(new Euler(piece[6], piece[7], piece[8], "ZYX"));
      const standOff = offset.dot(forward) - piece[3];
      expect(standOff).toBeCloseTo(.047, 4); // Optical center inside the projecting lens.
      expect(offset.clone().cross(forward).length()).toBeLessThan(.00001);
      if (time < event.freeAt) expect(forward[axis]).toBeGreaterThan(.999);
      else expect(Math.abs(forward.y)).toBeGreaterThan(.3);
    }
  }
});

test("the three strongest powered dies win, and a frame of glass clears every lamp", () => {
  const data = new Float32Array(maxInstances * instanceWidth), lights = new Float32Array(12);
  const heat = [.066, .607, .263, .84, .52];
  heat.forEach((power, i) => { data.set([0,i,0, 1.44,.17,.42, 0,0,0, i,.3,power], i * instanceWidth); });
  expect(writePilotLights(data, heat.length, lights)).toBe(3);
  expect([lights[1], lights[5], lights[9]]).toEqual([3, 2, 1]);
  expect(lights[3]).toBe(1);
  expect(lights[7]).toBeGreaterThan(lights[11]);
  const count = fillInstances(data, .7, 1);
  for (let n = 0; n < count; n++) data[n * instanceWidth + 11] = 1;
  expect(writePilotLights(data, count, lights)).toBe(0);
  expect([...lights]).toEqual(Array(12).fill(0));
});

function faces(data: Float32Array) {
  const result = [];
  for (let i = 0; i < data.length; i += 21) {
    const point = (j: number) => new Vector3(data[i+j], data[i+j+1], data[i+j+2]);
    result.push({ triangle: new Triangle(point(0), point(7), point(14)), stock: data[i+6] });
  }
  return result;
}
type Faces = ReturnType<typeof faces>;
type Axis = "x" | "z";

// Join intersections with actual triangles. A break anywhere along a flange
// stays a break, even if both ends are correctly positioned.
function section(deck: Faces, axis: Axis, at: number) {
  const along = axis === "x" ? "z" : "x", spans: [number, number][] = [];
  for (const { triangle: { a, b, c } } of deck) {
    const ends: number[] = [];
    for (const [p, q] of [[a,b], [b,c], [c,a]]) {
      if ((p[axis] - at) * (q[axis] - at) > 0 || p[axis] === q[axis]) continue;
      ends.push(p[along] + (q[along] - p[along]) * (at - p[axis]) / (q[axis] - p[axis]));
    }
    if (ends.length >= 2) spans.push([Math.min(...ends), Math.max(...ends)]);
  }
  const result: [number, number][] = [];
  for (const span of spans.sort((a, b) => a[0] - b[0])) {
    const last = result.at(-1);
    if (last && span[0] <= last[1] + .00001) last[1] = Math.max(last[1], span[1]);
    else result.push(span);
  }
  return result;
}

function firstHit(mesh: Faces, origin: Vector3, direction: Vector3) {
  const ray = new Ray(origin, direction), point = new Vector3();
  let distance = Infinity, stock = -1;
  for (const face of mesh) {
    const { a, b, c } = face.triangle;
    if (ray.intersectTriangle(a, b, c, false, point)) {
      const d = origin.distanceTo(point);
      if (d < distance) { distance = d; stock = face.stock; }
    }
  }
  return { distance, stock };
}

test("alternate shelves have a continuous front across all three bays and four runners from back to lip", () => {
  const mesh = faces(buildRack());
  for (const axis of ["x", "z"] as const) {
    const cross = axis === "x" ? "z" : "x", y = axis === "x" ? 0 : rackCoursePitch;
    const deck = mesh.filter(({ triangle: { a, b, c }, stock }) =>
      stock === 4 && a.y < y && a.y > y - rackCoursePitch / 2 && a.y === b.y && b.y === c.y);
    const lip = section(deck, axis, 1.51);
    expect(lip).toHaveLength(1);
    expect(lip[0][0]).toBeLessThan(-1.5);
    expect(lip[0][1]).toBeGreaterThan(1.5);
    for (const laneEdge of [-1.49, -.57, -.43, .43, .57, 1.49]) {
      const track = section(deck, cross, laneEdge);
      expect(track).toHaveLength(1);
      expect(track[0][0]).toBeLessThan(-1.53);
      expect(track[0][1]).toBeGreaterThan(1.52);
    }
    const rails = section(deck, axis, 0);
    expect(rails).toHaveLength(4); // Daylight still passes through the three bays.
    for (let i = 0; i < 4; i++) expect(rails[i][0]).toBeCloseTo(-rails[3-i][1], 5);

    // An empty outlet looks into its recessed socket. Its perpendicular wall
    // is a continuous steel sheet at this height, independent of the case.
    for (const lane of [-1, 0, 1]) {
      const origin = new Vector3(0, y + .12, 0), inward = new Vector3();
      origin[cross] = lane; origin[axis] = 2; inward[axis] = -1;
      expect(firstHit(mesh, origin, inward).stock).toBe(5);
      origin[cross] = 2; origin[axis] = lane; inward[axis] = 0; inward[cross] = -1;
      expect(firstHit(mesh, origin, inward).stock).toBe(0);
    }
  }
});

test("one black corner post meets both front lips without breaks between repeated shelves", () => {
  const mesh=faces(buildRack()), shaft=mesh.filter(f=>f.stock===6), {x,z,radius,jointRadius}=frontPost;
  const lo=-rackCoursePitch/2, hi=lo+2*rackCoursePitch;
  for(const {triangle:{a,b,c}} of shaft) for(const p of [a,b,c]){
    const r=Math.hypot(p.x-x,p.z-z);
    expect(r).toBeGreaterThan(radius-.00001); expect(r).toBeLessThan(jointRadius+.00001);
  }
  for(const y of [lo+.0001,-.222,-.016,.15,rackCoursePitch-.222,hi-.0001]) {
    const collar=[-.222,rackCoursePitch-.222].includes(y);
    for(const [axis,side] of [["x","z"],["z","x"]] as const){
      const ray=new Vector3(), from=new Vector3(x,y,z);
      from[axis]+=.15; ray[axis]=-1;
      expect(firstHit(shaft,from,ray).distance).toBeCloseTo(.15-(collar?jointRadius:radius),5);
      if(collar){
        const lip=new Vector3(x-.02,y+.05,z-.02);
        const join=firstHit(mesh.filter(f=>f.stock!==6),lip,new Vector3(0,-1,0));
        expect(join.distance).toBeLessThan(.06);
        expect(Math.hypot(lip[axis]-x,lip[side]-z)).toBeLessThan(jointRadius);
      }
    }
  }
  const rings=(h:number)=>new Set(shaft.flatMap(({triangle:{a,b,c}})=>[a,b,c])
    .filter(p=>Math.abs(p.y-h)<.000001).map(p=>[p.x,p.z].join("/")));
  expect(rings(lo).size).toBe(12); expect(rings(hi)).toEqual(rings(lo));
});
