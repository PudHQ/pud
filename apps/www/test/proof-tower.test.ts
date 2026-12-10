import { expect, test } from "bun:test";
import { testLabels } from "../features/home/proof-tower/bank";
import { glassFront } from "../features/home/proof-tower/glass-stack";
import { cartridgeHalfHeight, cartridgeHalfWidth, cartridgeMaxHalfLength, courseStartTime, defaultSeed, faultEvent, fillInstances, instanceWidth, maxInstances, rackCoursePitch, rackCourseY, rackFront, railHeadway, secondsPerCourse } from "../features/home/proof-tower/model";

import { frontPost } from "../features/home/proof-tower/rack";
import { faultPower, faultWarning, redHold } from "../features/home/proof-tower/register";
import { axialTravel, axialVelocity, flightLifetime, springProfile } from "../features/home/proof-tower/release";

function frame(time: number, proof = 0, seed = defaultSeed) {
  const data = new Float32Array(maxInstances * instanceWidth);
  const count = fillInstances(data, time, proof, seed);
  return Array.from({ length: count }, (_, i) => data.slice(i * instanceWidth, (i + 1) * instanceWidth));
}
const tests = (t: number, seed = defaultSeed) => frame(t, 0, seed);
const byLabel = (bricks: Float32Array[]) => new Map(bricks.map(b => [b[9], b]));
const at = (t: number, label: number, seed = defaultSeed) => byLabel(tests(t, seed)).get(label)!;
const horizontal = (a: Float32Array, b: Float32Array) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const angular = (a: Float32Array, b: Float32Array) => Math.hypot(a[6]-b[6], a[7]-b[7], a[8]-b[8]);

test("the continuous feed crosses both frame edges with complete courses and varied speed", () => {
  for (const seed of [defaultSeed, -197, 28]) {
    const intervals: number[] = [];
    for (let course = 1; course <= 18; course++) {
      const t = courseStartTime(course, seed);
      intervals.push(t - courseStartTime(course - 1, seed));
      const before = byLabel(tests(t - .0004, seed)), after = byLabel(tests(t + .0004, seed));
      for (const [id, a] of before) {
        const b = after.get(id);
        if (!b) { expect(a[1] > 8 || a[1] < -8).toBe(true); continue; }
        for (let k = 0; k <= 8; k++) expect(Math.abs(a[k]-b[k])).toBeLessThan(.023);
        expect(Math.floor(a[10])).toBe(Math.floor(b[10])); // Same rail orientation as the register advances.
      }
      const justBorn = tests(t + .10, seed).filter(b => !before.has(b[9]));
      expect([2, 3]).toContain(justBorn.length);
      // The simulation creates full bricks several units below the camera.
      expect(justBorn.every(b => b[1]+b[4] < -4 && Math.abs(b[4]-cartridgeHalfHeight)<.00001)).toBe(true);
      for (const dt of [0, .22, .48, .67]) {
        const slab = tests(t+dt,seed).filter(b => Math.abs(b[0])<1.2 && Math.abs(b[2])<1.2);
        expect(Math.min(...slab.map(b => b[1]-b[4]))).toBeLessThan(-4.7);
        const seam = slab.filter(b => Math.abs(b[1]) < .48);
        expect(seam.length).toBeGreaterThanOrEqual(2);
        expect(seam.every(b => Math.abs(b[4]-cartridgeHalfHeight)<.00001)).toBe(true);
      }
      const upper = tests(t, seed).filter(b => b[1] > 5.4 && horizontal(b, new Float32Array(3)) < 1.2);
      expect(Math.max(...upper.map(b => b[1]))).toBeGreaterThan(9);
      // The far beds preserve full-size bricks and keep climbing through the bezel.
      for (const b of upper) {
        expect(b[3]).toBeGreaterThan(1.42);
        expect(b[4]).toBeCloseTo(cartridgeHalfHeight, 5);
        expect(b[11]).toBe(0);
      }
      const topCourseSizes = new Map<number, number>();
      for (const b of upper) topCourseSizes.set(b[1], (topCourseSizes.get(b[1]) ?? 0) + 1);
      expect([...topCourseSizes.values()].includes(3)).toBe(true);
    }
    const mean = intervals.reduce((sum, n) => sum+n) / intervals.length;
    expect(2.6 / mean).toBeGreaterThan(2.5);
    expect(2.6 / mean).toBeLessThan(3.1);
    expect(Math.max(...intervals) - Math.min(...intervals)).toBeGreaterThan(.12);
  }
});

test("faults are frequent and irregular, with real overlap and occasional doubles", () => {
  for (const seed of [defaultSeed, 713, -781]) {
    const events = Array.from({ length: 48 }, (_, i) => faultEvent(i, seed));
    expect(events[0].time-.18).toBeGreaterThan(redHold);
    expect(events[0].time).toBeLessThan(.70);
    const gaps = events.slice(1).map((e, i) => e.time-events[i].time).sort((a,b) => a-b);
    expect(gaps[0]).toBeGreaterThan(.16);
    expect(gaps[0]).toBeLessThan(.47);
    expect(gaps[23]).toBeGreaterThan(.65);
    expect(gaps[23]).toBeLessThan(1);
    expect(gaps.at(-1)!).toBeGreaterThan(1.12);
    const heights: number[] = [], toward: number[] = [];
    for (let i = 0; i < events.length; i++) {
      const e = events[i], release = at(e.time, e.label, seed), later = at(e.time + .50, e.label, seed);
      expect(release[11]).toBeGreaterThan(.99);
      expect(horizontal(release, later)).toBeGreaterThan(1.75);
      heights.push(release[1]);
      toward.push(.56*(later[0]-release[0]) + .82*(later[2]-release[2]));
      if (i && e.time - events[i-1].time < .55) {
        expect(at(e.time+.12, events[i-1].label, seed)[11]).toBeGreaterThan(.95);
        expect(at(e.time+.12, e.label, seed)[11]).toBeGreaterThan(.95);
      }
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(2);
    expect(Math.max(...toward)).toBeGreaterThan(1.1);
    expect(Math.min(...toward)).toBeGreaterThan(1.1);
  }
});

test("a loaded bearing and the one above it rock in sequence and damp, while far beds and gaps carry no shock", () => {
  const e = faultEvent(0), base = tests(0), v = at(0, e.label);
  const bearing = (dy: number) => base.find(b => Math.abs(b[1]-v[1]-dy)<.005 && Math.abs(b[0]-1)<.02)!;
  const lower = bearing(-.475), upper = bearing(.475);
  const far = base.find(b => Math.abs(b[1]-v[1]-.95)<.001 && b[2] < -.9)!;
  const acrossEmptyLane = base.find(b => Math.abs(b[1]-v[1])<.001 && b[2]<-.9)!;
  const quiet = far[9];
  const shift = (b: Float32Array, t: number) => {
    const p = at(t,b[9]), anchor = at(t, quiet);
    return { x:p[0]-b[0], y:p[1]-b[1]-(anchor[1]-far[1]), tilt:p[7]-b[7] };
  };
  for (const b of [lower, upper]) {
    const load = shift(b, e.time-.035), rebound = shift(b,e.time+.116), settled = shift(b,e.time+.53);
    expect(Math.abs(load.x)).toBeLessThan(.0001); expect(Math.abs(load.y)).toBeLessThan(.0001);
    expect(rebound.x).toBeGreaterThan(.010); expect(rebound.y).toBeGreaterThan(.008);
    expect(Math.abs(rebound.tilt)).toBeGreaterThan(.003);
    expect(Math.abs(settled.x)).toBeLessThan(.004);
    expect(Math.abs(settled.tilt)).toBeLessThan(.004);
  }
  const peakTime = (b: Float32Array) => {
    let when = 0, max = -Infinity;
    for (let tick=0; tick<50; tick++) {
      const t=.06+tick*.003, x=shift(b,e.time+t).x;
      if (x>max) { when=t; max=x; }
    }
    return when;
  };
  expect(peakTime(upper)-peakTime(lower)).toBeGreaterThan(.015);
  for (const b of [far, acrossEmptyLane]) for (const dt of [-.11,-.035,.12,.31,.49]) {
    const moving=at(e.time+dt,b[9]);
    expect(horizontal(b,moving)).toBeLessThan(.001);
    expect(angular(b,moving)).toBeLessThan(.001);
  }
});

test("a touching shoulder gives a small lateral kick after its neighbour fires", () => {
  let observed=0;
  for(let i=0; i<26; i++) {
    const e=faultEvent(i), neutral=tests(e.time-.3).find(b=>b[9]===e.label);
    if (!neutral) continue;
    const initial=tests(e.time-.3);
    const shoulder=initial.find(b => b[9]!==e.label && Math.abs(b[1]-neutral[1])<.002 &&
      horizontal(b,neutral)>.93 && horizontal(b,neutral)<1.07);
    if(!shoulder) continue;
    const loaded=at(e.time-.016,shoulder[9]), rebound=at(e.time+.12,shoulder[9]);
    if(!loaded || !rebound) continue;
    const across=(e.row & 1)===0, lateral=across?2:0;
    const dx=loaded[lateral]-shoulder[lateral], ex=rebound[lateral]-shoulder[lateral];
    if (Math.abs(dx)<.003 && Math.abs(ex)>.012 && angular(loaded,rebound)>.009) observed++;
  }
  expect(observed).toBeGreaterThan(4);
});

test("the same brick kicks out, tumbles under gravity, and stays missing as its course climbs", () => {
  const e=faultEvent(0), t=e.time;
  const seated=at(t-.22,e.label), pull=at(t+.25,e.label), airborne=at(t+.78,e.label), falling=at(t+1.28,e.label);
  expect(horizontal(seated,pull)).toBeGreaterThan(.72);
  expect(horizontal(airborne,pull)).toBeGreaterThan(2);
  expect(angular(airborne,seated)).toBeGreaterThan(.30);
  expect(falling[1]).toBeLessThan(airborne[1]-1.3);
  const early=at(t-.22,e.label), other=tests(t-.22).find(b=>b[9]!==e.label && Math.abs(b[1]-early[1])<.01 && horizontal(b,early)>.85)!;
  expect(other).toBeDefined();
  for(const dt of [flightLifetime + .04, 3.3, 5.1]) {
    const later=byLabel(tests(t+dt)), neighbor=later.get(other[9])!;
    expect(later.has(e.label)).toBe(false); expect(neighbor).toBeDefined();
    expect([...later.values()].some(b=>Math.abs(b[1]-neighbor[1])<.065 && horizontal(b,seated)<.12)).toBe(false);
  }
  // Once unsupported, its path remains ballistic as other seats begin to fail.
  const points=[.72,.80,.88,.96].map(dt=>at(t+dt,e.label));
  const acceleration=(k:number,j:number)=>points[j+2][k]-2*points[j+1][k]+points[j][k];
  expect(acceleration(1,0)).toBeLessThan(-.055);
  for(const k of [e.axis === "x" ? 0 : 2, 1]) expect(Math.abs(acceleration(k,0)-acceleration(k,1))).toBeLessThan(.0001);
});

test("a seed reproduces the run, different seeds change it, and all engraved labels appear", () => {
  expect(frame(17.09,.28,90210)).toEqual(frame(17.09,.28,90210));
  expect(frame(17.09,0,90210)).not.toEqual(frame(17.09,0,90211));
  expect(new Set(testLabels).size).toBe(256);
  const seen=new Set<number>();
  for(let i=0;i<130;i++){
    const items=tests(i*secondsPerCourse+.23);
    expect(byLabel(items).size).toBe(items.length);
    for(const b of items){ expect(Number.isInteger(b[9])&&b[9]>=0&&b[9]<testLabels.length).toBe(true); seen.add(b[9]); }
  }
  expect(seen.size).toBe(256);
});

test("the shared glass reveal plane clears the whole tower without oversized or invalid instance buffers", () => {
  for(const time of [0,.32,2.81,17.88,320.22,31536000.33]) for(let i=0;i<=32;i++) {
    const p=i/32, items=frame(time,p);
    expect(items.length).toBeLessThanOrEqual(maxInstances);
    for(const b of items){
      expect(b.every(Number.isFinite)).toBe(true);
      expect(Math.min(...b.slice(3,6))).toBeGreaterThan(0);
      expect(b[11]>=0 && b[11]<=1).toBe(true);
      if(p>0 && b[10]<=2) expect(b[1]-b[4]).toBeGreaterThan(glassFront(p)-.001);
    }
    if(p===1) expect(items.length>0 && items.every(b=>b[10]>2)).toBe(true);
  }
});

type Vec = [number, number, number];
type Bounds = { b: Float32Array, axes: [Vec,Vec,Vec], reach: Vec };
const dot = (a:Vec,b:Vec) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a:Vec,b:Vec):Vec => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
function bounds(b: Float32Array): Bounds {
  const cx=Math.cos(b[6]), sx=Math.sin(b[6]), cy=Math.cos(b[7]), sy=Math.sin(b[7]), cz=Math.cos(b[8]), sz=Math.sin(b[8]);
  const axes: [Vec,Vec,Vec] = [
    [cz*cy,sz*cy,-sy], [cz*sy*sx-sz*cx,sz*sy*sx+cz*cx,cy*sx],
    [cz*sy*cx+sz*sx,sz*sy*cx-cz*sx,cy*cx],
  ];
  const reach = [0,1,2].map(k=>axes.reduce((s,axis,i)=>s+Math.abs(axis[k])*b[i+3],0)) as Vec;
  return { b, axes, reach };
}
function intersect(a:Bounds,b:Bounds) {
  const d:Vec=[b.b[0]-a.b[0],b.b[1]-a.b[1],b.b[2]-a.b[2]];
  if (d.some((v,i)=>Math.abs(v)>=a.reach[i]+b.reach[i])) return false;
  const separate=(axis:Vec)=>{
    if(dot(axis,axis)<1e-10) return false;
    const ra=a.axes.reduce((s,v,i)=>s+Math.abs(dot(axis,v))*a.b[i+3],0);
    const rb=b.axes.reduce((s,v,i)=>s+Math.abs(dot(axis,v))*b.b[i+3],0);
    return Math.abs(dot(axis,d))>ra+rb-0.000001;
  };
  for(const axis of a.axes) if(separate(axis)) return false;
  for(const axis of b.axes) if(separate(axis)) return false;
  for(const u of a.axes) for(const v of b.axes) if(separate(cross(u,v))) return false;
  return true;
}

test("the local +X pilot is on the outward end of every seated X and Z cartridge", () => {
  const faces=new Set<number>();
  for(const seed of [defaultSeed,0,5,-892]) {
    const events=Array.from({length:20},(_,i)=>faultEvent(i-3,seed));
    for(let tick=0;tick<150;tick++) {
      const time=tick*.071, phase=rackCourseY(time,seed);
      const leaving=new Set(events.filter(e=>e.time<=time && time-e.time<flightLifetime).map(e=>e.label));
      for(const b of tests(time,seed)) {
        if(leaving.has(b[9])) continue;
        const axis=(Math.round((b[1]-phase)/rackCoursePitch)&1)?2:0;
        faces.add(axis);
        const pilot=bounds(b).axes[0];
        if(pilot[axis]<.999) throw Error(`rear plug faces outlet: ${seed}/${b[9]}/${time}`);
      }
    }
  }
  expect(faces.size).toBe(2);
});

test("every extraction follows the longer rail toward the lens until its trailing corner has cleared the rack", () => {
  let guidedSamples=0, freeSamples=0;
  const dirs=new Set<string>();
  for (const seed of [defaultSeed, 0, 2, 5, 72, 353, -892, 8183]) {
    const previous=[-Infinity,-Infinity];
    for(let beat=0;beat<36;beat++){
      const f=faultEvent(beat,seed), axis=f.axis==="x"?0:2, crossAxis=2-axis;
      const parity=f.row&1;
      expect(f.time-previous[parity]).toBeGreaterThanOrEqual(railHeadway-1e-9);
      previous[parity]=f.time;
      const release=at(f.time,f.label,seed);
      dirs.add(f.axis);
      let last=release[axis], tipMax=0;
      for(let tick=0;tick<Math.floor(flightLifetime*360);tick++){
        const t=f.time+tick/360, value=at(t,f.label,seed), box=bounds(value);
        // A circumscribed box includes every rotating corner. Keep even the
        // widest collar of the full-height front upright clear on both axes.
        const gapX=Math.max(0,Math.abs(value[0]-frontPost.x)-box.reach[0]);
        const gapZ=Math.max(0,Math.abs(value[2]-frontPost.z)-box.reach[2]);
        if(Math.hypot(gapX,gapZ)<=frontPost.jointRadius)throw Error(`front post collision: ${seed}/${beat}/${tick}`);
        if(value[axis]<last-.0001) throw Error(`cartridge ${f.label} reversed its axial flight`);
        last=value[axis];
        if(t<f.freeAt) {
          guidedSamples++;
          // The row's exact Y is moving. Compare to the matching phase of the
          // periodic rack, and ensure this case stays registered to that slot.
          const halfPitch=(rackCourseY(t,seed)-value[1])/rackCoursePitch;
          const yOffset=Math.abs(halfPitch-Math.round(halfPitch))*rackCoursePitch;
          // No bank, pitch or transverse motion until the complete case clears.
          if(yOffset>.00001 || Math.abs(value[crossAxis]-f.lane)>.00001 ||
             angular(value,release)>.00001 || box.axes[0][axis]<.99999 || box.reach[1]+yOffset>.215 ||
             box.reach[crossAxis]+Math.abs(value[crossAxis]-f.lane)>.465 || Math.abs(value[4]-cartridgeHalfHeight)>.00001) {
            throw Error(`unguided inside socket: beat ${beat}, seed ${seed}, t=${t}`);
          }
        } else {
          freeSamples++;
          if(value[axis]-box.reach[axis]<=rackFront) throw Error(`tumble touches rack at ${seed}/${beat}/${t}`);
          tipMax=Math.max(tipMax,Math.abs(box.axes[0][1]));
        }
      }
      expect(tipMax).toBeGreaterThan(.70);
    }
  }
  expect(dirs.size).toBe(2);
  expect(Math.min(guidedSamples,freeSamples)).toBeGreaterThan(15000);
});

test("oriented cartridge bodies stay clear of the pocket mouth, shelves, other parked bodies and simultaneous ejectees", () => {
  let paired=0, crossPaired=0, parallelPaired=0, count=0;
  for(const seed of [defaultSeed,0,2,5,72,-892,8183]){
    const events=Array.from({length:26},(_,i)=>faultEvent(i-3,seed));
    for(let tick=0;tick<20*96;tick++){
      const t=tick/96, items=tests(t,seed).map(bounds);
      const active=events.filter(e=>t>=e.time && t-e.time<flightLifetime);
      const moving=new Set(active.map(e=>e.label));
      for(let i=0;i<items.length;i++){
        const a=items[i], b=a.b;
        if(!moving.has(b[9])){
          // All eight corners must fit inside the registered opening, including
          // any shoulder or bearing reacting to an adjacent cartridge latch.
          const ax=Math.abs(a.axes[0][0])>0.8?0:2, side=2-ax;
          const yPhase=(b[1]-rackCourseY(t,seed))/rackCoursePitch;
          const yOffset=Math.abs(yPhase-Math.round(yPhase))*rackCoursePitch;
          if(b[ax]-a.reach[ax]<-1.53 || b[ax]+a.reach[ax]>rackFront ||
             Math.abs(b[side]-Math.round(b[side]))+a.reach[side]>.465 ||
             yOffset+a.reach[1]>.215) throw Error(`outside aperture ${seed}/${b[9]}/${t}`);
        }
        for(let j=i+1;j<items.length;j++){
          // Seated pairs always occupy disjoint registered apertures. Sweep
          // every pair with a moving case and periodically also check the complete bed.
          if(!moving.has(b[9]) && !moving.has(items[j].b[9]) && tick%32) continue;
          count++;
          if(intersect(a,items[j])) throw Error(`intersecting OBBs ${b[9]} and ${items[j].b[9]} at ${seed}/${t}`);
        }
      }
      if(active.length>=2){
        paired++;
        if(active.some(e=>e.axis!==active[0].axis)) crossPaired++;
        if(active.some((e,i)=>active.slice(i+1).some(o=>o.axis===e.axis))) parallelPaired++;
      }
    }
  }
  expect(count).toBeGreaterThan(1e6);
  expect(Math.min(paired,crossPaired,parallelPaired)).toBeGreaterThan(500);
  const r=Math.hypot(cartridgeMaxHalfLength,cartridgeHalfWidth,cartridgeHalfHeight);
  // The slowest predecessor and fastest follower are still separated over a
  // complete lifetime. Free-flight x(t)=v*t+intercept. The worst intercepts
  // are verified across spring, friction, mass, and length extremes below.
  expect(13.6*flightLifetime+.42 - (15*(flightLifetime-railHeadway)+.75)).toBeGreaterThan(2*r);
  // Before guide-off the follower has at most .195s to make up any of the gap.
  expect(13.6*railHeadway+.42-.07-(22.4-13.6)*.195).toBeGreaterThan(2*r);
  // The two perpendicular outlet paths remain separated even at maximum bank
  // and lateral drift. Early on neither can meet the other's departing tail.
  const transverse=Math.hypot(cartridgeHalfWidth,cartridgeHalfHeight);
  expect(1+transverse+.65*.15).toBeLessThan(rackFront);
  expect(rackFront+13.6*.15).toBeGreaterThan(1+transverse+.65*(flightLifetime-.165));
});

test("the latched cartridge starts from rest, accelerates through the spring stroke and coasts under rail drag", () => {
  const speeds:number[]=[], strokes:number[]=[];
  for(const seed of [defaultSeed,5,72,-892]) for(let beat=0;beat<32;beat++){
    const p=faultEvent(beat,seed).profile, peakAt=Math.PI/(2*p.omega);
    for(const dt of [-1,-faultWarning,-.14,-.06,-.016,0]){
      expect(axialTravel(p,dt)).toBe(0); expect(axialVelocity(p,dt)).toBe(0);
    }
    expect(p.freeAt).toBeGreaterThan(p.springEnd);
    expect(p.springEnd).toBeGreaterThan(peakAt);
    // The first visible frame carries almost the full impulse. The speed then
    // falls visibly over the rail and stays constant along the free-flight axis.
    expect(axialVelocity(p,1/120)/p.peakSpeed).toBeGreaterThan(.83);
    expect(axialVelocity(p,1/60)/p.peakSpeed).toBeGreaterThan(.98);
    const loadedFrame=axialTravel(p,2/60)-axialTravel(p,1/60);
    expect(loadedFrame/(p.freeSpeed/60)).toBeGreaterThan(1.22);
    expect(axialVelocity(p,peakAt)).toBeCloseTo(p.peakSpeed,9);
    expect(p.pushEndSpeed-p.freeSpeed).toBeGreaterThan(.20);
    for(const t of [0,.08,peakAt,p.springEnd,(p.springEnd+p.freeAt)/2,p.freeAt]){
      const x=axialTravel(p,t), v=axialVelocity(p,t);
      const energy=.5*v*v+.5*(p.omega*Math.max(0,p.stroke-x))**2+p.drag*x;
      expect(energy).toBeCloseTo(.5*(p.omega*p.stroke)**2,7);
    }
    // Position and velocity match on both sides of the physical joins.
    for(const join of [0,p.springEnd,p.freeAt]){
      const h=1e-7,v=axialVelocity(p,join);
      expect((axialTravel(p,join)-axialTravel(p,join-h))/h).toBeCloseTo(v,3);
      expect((axialTravel(p,join+h)-axialTravel(p,join))/h).toBeCloseTo(v,3);
    }
    expect(axialVelocity(p,p.freeAt+1)).toBe(p.freeSpeed);
    speeds.push(p.freeSpeed);strokes.push(p.stroke);
  }
  expect(Math.max(...speeds)-Math.min(...speeds)).toBeGreaterThan(.92);
  expect(Math.max(...strokes)-Math.min(...strokes)).toBeGreaterThan(.047);
});

test("only the failed case rattles against its closed socket through the 300 ms red hold", () => {
  expect(redHold).toBe(.30);
  for(const seed of [defaultSeed,92,817]) for(let beat=1;beat<24;beat++){
    const f=faultEvent(beat,seed), axis=f.axis==="x"?0:2, side=2-axis, rest=at(f.time,f.label,seed);
    let min=0,max=0,crossings=0,lastSign=0;
    for(let i=0;i<=160;i++){
      const age=-faultWarning+i*faultWarning/160,t=f.time+age, b=at(t,f.label,seed);
      const offset=b[side]-f.lane;
      expect(b[axis]).toBeCloseTo(f.profile.home,6);
      expect(angular(b,rest)).toBeLessThan(1e-6);
      const relative=(b[1]-rackCourseY(t,seed))/rackCoursePitch;
      expect(Math.abs(relative-Math.round(relative))*rackCoursePitch).toBeLessThan(.0061);
      if(age<=-redHold) expect(Math.abs(offset)).toBeLessThan(.00001);
      else {
        expect(faultPower(b[11])).toBe(1);
        expect(Math.abs(offset)).toBeLessThan(.0161);
        min=Math.min(min,offset);max=Math.max(max,offset);
        const sign=Math.abs(offset)>.002?Math.sign(offset):0;
        if(sign){if(lastSign && lastSign!==sign)crossings++;lastSign=sign;}
      }
    }
    expect(max-min).toBeGreaterThan(.023);expect(crossings).toBeGreaterThanOrEqual(3);
    expect(at(f.time+1/120,f.label,seed)[axis]-rest[axis]).toBeGreaterThan(.06);
  }
  const opening=faultEvent(0), neutral=at(opening.time,opening.label);
  const anchor=tests(opening.time).find(b=>b[9]!==opening.label&&Math.abs(b[1]-neutral[1])<.001)!;
  for(let i=0;i<=72;i++){
    const b=at(opening.time-redHold+i/240,anchor[9]);
    expect(horizontal(b,anchor)).toBeLessThan(.0001);
    expect(angular(b,anchor)).toBeLessThan(.0001);
  }
});

test("launch bounds protect a slower predecessor from a faster follower over the entire flight", () => {
  for(const f of [0,32,128,255]) for(const l of [0,64,192,255]) for(const e of [0,96,255]) for(const m of [0,144,255])
    for(const home of [.047,.069]) for(const length of [1.43,1.455]){
      const p=springProfile(f|(l<<8)|(e<<16)|(m<<24),home,length), intercept=home+axialTravel(p,p.freeAt)-p.freeSpeed*p.freeAt;
      expect(intercept).toBeGreaterThan(.42);expect(intercept).toBeLessThan(.75);
      expect(p.freeAt).toBeGreaterThan(.165);expect(p.freeAt).toBeLessThan(.195);
      expect(p.peakSpeed).toBeLessThan(22.4);
    }
});

test("guide-off inherits velocity and angular momentum, and keeps full dimensions until outside the film", () => {
  for(const seed of [defaultSeed,517,-2708]) for(let i=0;i<20;i++){
    const e=faultEvent(i,seed), t=e.freeAt, axis=e.axis==="x"?0:2, other=2-axis, h=.00025;
    const left=at(t-h,e.label,seed), mid=at(t,e.label,seed), right=at(t+h,e.label,seed), late=at(t+.62,e.label,seed);
    for(const k of [axis,1,other]){
      expect(Math.abs((right[k]-mid[k])/h-(mid[k]-left[k])/h)).toBeLessThan(.024);
    }
    const fwd=(b:Float32Array)=>bounds(b).axes[0];
    const v0=fwd(left), v1=fwd(mid), v2=fwd(right);
    for(let k=0;k<3;k++) expect(Math.abs((v2[k]-v1[k])/h-(v1[k]-v0[k])/h)).toBeLessThan(.025);
    const end=at(e.time+flightLifetime-.01,e.label,seed), start=at(e.time,e.label,seed);
    for(const k of [3,4,5]) {expect(late[k]).toBeCloseTo(start[k],5);expect(end[k]).toBeCloseTo(start[k],5);}
    expect(end[1]).toBeLessThan(-9); expect(end[axis]).toBeGreaterThan(15);
    expect(byLabel(tests(e.time+flightLifetime+.02,seed)).has(e.label)).toBe(false);
  }
});

test("the seated spring reaches peak speed in one frame and the free cartridge flips nose-up while visible", () => {
  const banks=new Set<number>();
  for(let i=0;i<32;i++){
    const e=faultEvent(i), p=e.profile;
    expect(p.springEnd).toBeLessThan(1/60);
    expect(p.freeAt).toBeLessThan(.195);
    expect(axialTravel(p,1/60)).toBeGreaterThan(.22);
    expect(axialTravel(p,.1)).toBeGreaterThan(1.58);
    const pilot=bounds(at(e.freeAt+.10,e.label)).axes[0];
    expect(pilot[1]).toBeGreaterThan(.70);
    expect(Math.abs(p.bank)*.10).toBeGreaterThan(.21);
    banks.add(Math.sign(p.bank));
  }
  expect(banks.size).toBe(2);

  // Measure a projected edge, with the actual hero lens and neutral pointer.
  // A fast fling that first turns outside the film would pass a world-space test.
  const yaw=.59, pitch=.358;
  const right:Vec=[Math.cos(yaw),0,-Math.sin(yaw)];
  const eye:Vec=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
  const up:Vec=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];
  for(const [w,h,fx,fy,fw,fh] of [
    [1280,662,1280*.715,331,1280*.52,662], [390,718,390*.52,542,390*1.04,352],
  ]){
    const px=Math.min(fw/4.10,fh/4.982);
    function project(v:Vec){
      const d:Vec=[v[0],v[1]-2.4,v[2]], k=px/(1-.016*dot(eye,d));
      return [fx+k*dot(right,d),fy-k*dot(up,d)];
    }
    for(const beat of [0,2]){ // default opening, right and left outlets
      const e=faultEvent(beat);
      const view=(t:number)=>{
        const b=at(e.freeAt+t,e.label), {axes}=bounds(b);
        const point=(x:number,y:number,z:number)=>project([0,1,2].map(k=>
          b[k]+x*b[3]*axes[0][k]+y*b[4]*axes[1][k]+z*b[5]*axes[2][k]) as Vec);
        const tail=point(-1,0,0), nose=point(1,0,0);
        const corners=[-1,1].flatMap(x=>[-1,1].flatMap(y=>[-1,1].map(z=>point(x,y,z))));
        // A long sloping edge may cross the bottom-right corner of the film
        // with both tips outside. Clip each actual box edge to the rectangle.
        function visibleSegment(a:number[],b:number[]){
          let lo=0,hi=1;
          for(const [k,size] of [[0,w],[1,h]]){
            const v=b[k]-a[k];
            if(Math.abs(v)<1.e-6){if(a[k]<0||a[k]>size)return false;continue;}
            const t0=-a[k]/v,t1=(size-a[k])/v;
            lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
          }
          return lo<hi;
        }
        const visible=corners.some((q,i)=>[1,2,4].some(bit=>!(i&bit)&&visibleSegment(q,corners[i|bit])));
        return { angle:Math.atan2(nose[1]-tail[1],nose[0]-tail[0]), visible };
      };
      // Five displayed frames buy a useful read even on the right-hand outlet,
      // whose trailing corner exits the phone film shortly after that.
      const first=view(0), next=view(5/60);
      expect(first.visible&&next.visible).toBe(true);
      expect(Math.acos(Math.cos(next.angle-first.angle))*180/Math.PI).toBeGreaterThan(41);
    }
  }
});
