import {expect,test} from "bun:test";
import { Vector2, Vector3 } from "three";
import { engravings, specifications } from "../features/home/proof-tower/engravings";
import { appendGlass, glassCourses, glassGap, glassPeriod, glassSide, glassSpeed } from "../features/home/proof-tower/glass-stack";
import { glassStock, glassBevelWidth } from "../features/home/proof-tower/glass-stock";
import { proofFilm } from "../features/home/proof-tower/composition";
import { airExposure, indexWeights, slit, solveLight, wavelengths } from "../features/home/proof-tower/prism-light";
import { instanceWidth } from "../features/home/proof-tower/model";
import { createShutter, shutterSeconds, shutterTaps } from "../features/home/proof-tower/shutter";

test("mixed-height prisms keep a real, constant air gap, glass and inscription across feed wraps",()=>{
  const data=new Float32Array(10*instanceWidth);
  function frame(time:number){
    const width=appendGlass(data,0,time,1,239);
    return Array.from({length:width/instanceWidth},(_,i)=>data.slice(i*instanceWidth,(i+1)*instanceWidth));
  }
  const seen=new Set<number>(),labels=new Set<number>(),period=glassPeriod;
  const wrap=(period-glassSide*.38)/glassSpeed;
  for(const t of [...Array.from({length:120},(_,i)=>i*1.03),wrap-.020,wrap,wrap+.020,31536000.33]){
    const a=frame(t),b=frame(t+.075);
    expect(a[0][1]-a[0][4]).toBeLessThanOrEqual(-5.5+glassGap+.0021);
    expect(a.at(-1)![1]+a.at(-1)![4]).toBeGreaterThan(11.5-glassGap-.0021);
    for(let i=1;i<a.length;i++) expect(a[i][1]-a[i][4]).toBeCloseTo(a[i-1][1]+a[i-1][4]+glassGap,5);
    for(const q of a.filter(q=>q[1]>-1.1&&q[1]<6)){
      const stock=Math.round(q[11]*(glassStock.length-1));seen.add(stock);labels.add(q[9]);
      expect(glassCourses.some(([h,k])=>Math.abs(h-q[4]*2)<.00001 && k===stock)).toBe(true);
      expect(q[10]).toBe(3);
      expect(q[3]*2).toBeCloseTo(glassSide,5);expect(q[5]).toBe(q[3]);
      const same=b.find(n=>n[9]===q[9]);expect(same).toBeDefined();
      expect(same!.slice(3)).toEqual(q.slice(3));
      expect(same![1]-q[1]).toBeCloseTo(glassSpeed*.075,5);
    }
  }
  expect(seen.size).toBe(glassStock.length);expect(labels.size).toBe(engravings.length);
});
test("the narrow polished cut and dispersion stay within the selected optical glass stocks",()=>{
  expect(glassBevelWidth/glassSide).toBeLessThan(.007);
  for(const stock of glassStock){
    expect(stock.c).toBeLessThan(stock.index);expect(stock.index).toBeLessThan(stock.f);
    const abbe=(stock.index-1)/(stock.f-stock.c);
    expect(abbe).toBeGreaterThan(32);expect(abbe).toBeLessThan(65);
  }
});
const half=glassSide/2, radius=glassBevelWidth;
const point=(v:readonly [number,number])=>new Vector3(v[0],slit.height,v[1]);
const direction=(v:readonly [number,number])=>new Vector3(v[0],0,v[1]);
const incident=new Vector3(...slit.direction);
const receiver=new Vector3(Math.SQRT1_2,0,-Math.SQRT1_2);
function onPlane(p:Vector3,d:Vector3,station:number) {
  return p.clone().addScaledVector(d,(station-p.dot(receiver))/d.dot(receiver));
}
function film(p:Vector3,yaw:number,pitch:number){
  const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const eye=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
  const r=p.clone().sub(new Vector3(0,2.4,0));
  return new Vector2(r.dot(right),r.dot(eye.clone().cross(right))).divideScalar(1-.016*r.dot(eye));
}
function surfaceDistance(xz:readonly [number,number]){
  const q=xz.map(v=>Math.abs(v)-(half-radius));
  return Math.hypot(Math.max(0,q[0]),Math.max(0,q[1]))+Math.min(0,Math.max(...q))-radius;
}
test("seven rays refract at the actual front and rounded exit, with a Fresnel return inside",()=>{
  expect(wavelengths).toEqual([430,462,490,525,565,605,656]);
  const front=new Vector3(0,0,1);
  for(const [i,stock] of glassStock.entries()){
    for(const [nm,n] of [[656,stock.c],[588,stock.index],[486,stock.f]]){
      const [c,d,f]=indexWeights(nm);expect(c*stock.c+d*stock.index+f*stock.f).toBeCloseTo(n,11);
    }
    const common=solveLight(i,525).entry;
    for(const nm of wavelengths){
      const q=solveLight(i,nm),inside=direction(q.internal),out=direction(q.outgoing),normal=direction(q.normal);
      expect(q.entry).toEqual(common);expect(q.entry[1]).toBeCloseTo(half,12);
      expect(surfaceDistance(q.tip)).toBeCloseTo(0,10);
      expect(out.length()).toBeCloseTo(1,11);expect(normal.length()).toBeCloseTo(1,11);
      expect(incident.clone().cross(front).length()).toBeCloseTo(q.index*inside.clone().cross(front).length(),10);
      expect(out.clone().cross(normal).length()).toBeCloseTo(q.index*inside.clone().cross(normal).length(),10);
      expect(inside.angleTo(incident)).toBeGreaterThan(.19);
      expect(point(q.tip).sub(point(q.entry)).normalize().distanceTo(inside)).toBeLessThan(1e-9);
      expect(inside.clone().reflect(normal).distanceTo(direction(q.reflected))).toBeLessThan(1e-9);
      expect(q.reflectance).toBeGreaterThan(.035);expect(q.reflectance).toBeLessThan(.4);
      expect(surfaceDistance(q.far)).toBeCloseTo(0,7);
      expect(surfaceDistance([(q.tip[0]+q.far[0])/2,(q.tip[1]+q.far[1])/2])).toBeLessThanOrEqual(.000001);
    }
    const mid=solveLight(i,525);
    expect(point(mid.tip).distanceTo(point(mid.far))).toBeGreaterThan(2.7);
  }
});
test("the bent beam and the full ordered spectrum stay readable across both camera axes",()=>{
  for(let i=0;i<glassStock.length;i++){
    const rays=wavelengths.map(w=>solveLight(i,w));
    const neutral=rays[3],a=point(neutral.entry),z=point(neutral.tip),source=onPlane(a,incident,-3.9);
    for(const yaw of [proofFilm.yaw-.195,proofFilm.yaw,proofFilm.yaw+.195]){
      for(const pitch of [.358-.071,.358,.358+.071]){
        const [f0,f1,f2]=[source,a,z].map(p=>film(p,yaw,pitch));
        const before=f1.clone().sub(f0),inner=f2.clone().sub(f1);
        expect(before.x).toBeGreaterThan(2.4);expect(inner.x).toBeGreaterThan(2.25);
        expect(Math.abs(before.angle()-inner.angle())).toBeGreaterThan(.039);
        const spots=rays.map(q=>film(onPlane(point(q.tip),direction(q.outgoing),slit.screenPlane),yaw,pitch));
        for(let j=1;j<spots.length;j++)expect(spots[j].y-spots[j-1].y).toBeGreaterThan(.009);
        expect(spots[6].y-spots[0].y).toBeGreaterThan(.60);
      }
    }
  }
});

test("the upstream source intersects the left film edge at every pointer extreme",()=>{
  const port=point(solveLight(2,525).entry);
  for(const aspect of [.42,.78,1.92,3.56,7]){
    for(const yaw of [proofFilm.yaw-.195,proofFilm.yaw,proofFilm.yaw+.195]){
      for(const pitch of [.358-.071,.358,.358+.071]){
        const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
        const eye=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));
        const halfW=Math.max(proofFilm.width/2,aspect*proofFilm.height/2),offset=aspect>1?.44:0;
        const clip=(p:Vector3)=>{
          const r=p.clone().sub(new Vector3(0,2.4,0)),w=1-.016*r.dot(eye);
          return {x:r.dot(right)/halfW+offset*w,w};
        };
        const p=clip(port),dw=-.016*incident.dot(eye),dx=incident.dot(right)/halfW+offset*dw;
        const distance=(slit.emitterClipX*p.w-p.x)/(dx-slit.emitterClipX*dw);
        const end=clip(port.clone().addScaledVector(incident,distance));
        expect(distance).toBeLessThan(0);expect(end.w).toBeGreaterThan(0);
        expect(end.x/end.w).toBeCloseTo(slit.emitterClipX,10);
        expect(end.x/end.w).toBeLessThan(-1.01);
      }
    }
  }
});

test("a widening spectral interval recovers its transverse position on either side of the triangle diagonal",()=>{
  // A straight interpolation of endpoint hues compresses the spectrum toward
  // each upper edge, especially at the outlet. Check the projected moments
  // on both mesh triangles using two actual neighbouring exit directions.
  const rays=[solveLight(2,525),solveLight(2,565)];
  const endpoints=(t:number)=>rays.map(q=>point(q.tip).lerp(onPlane(point(q.tip),direction(q.outgoing),slit.screenPlane),t));
  const project=(t:number)=>{
    const [a,b]=endpoints(t).map(p=>film(p,proofFilm.yaw,.358));return Math.max(.002,a.distanceTo(b));
  };
  for(const [a,b] of [[0,.105],[.105,.37],[.37,1]]){
    const w=project(a),v=project(b);let checkedBelow=false,checkedAbove=false;
    for(const t of [.005,.11,.32,.63,.93]){
      for(const u of [.071,.32,.69,.958,.99999]){
        const p=u*((1-t)*w+t*v);
        let uv:number,width:number;
        if(p<=t*v){
          const c=p/v;uv=c*v;width=(1-t)*w+t*v;checkedBelow=true;
        }else{
          const d=(p-t*v)/w;uv=t*v+d*w;width=(1-t)*w+t*v;checkedAbove=true;
        }
        expect(uv/width).toBeCloseTo(u,10);
      }
    }
    expect(checkedBelow && checkedAbove).toBe(true);
  }
});

test("light stays accounted for in the real air gap, and resumes at the adjoining glass contact",()=>{
  const data=new Float32Array(12*instanceWidth),air=new Float32Array(2);
  // At a 375px-wide view .045 units leaves ~2.4px of projected clearance,
  // .090 leaves ~4.8px. Keep 3–4px on phones and a clear separation on desktop.
  const clearance=(gap:number,px:number,pitch:number)=>px*gap*Math.cos(pitch)/proofFilm.width;
  expect(glassGap).toBeGreaterThan(.045);expect(glassGap).toBeLessThan(.090);
  expect(clearance(glassGap,375,.358+.071)).toBeGreaterThan(3.5);
  expect(clearance(glassGap,750,.358-.071)).toBeLessThan(8);
  const smooth=(d:number)=>{
    const f=Math.max(0,Math.min(1,(d+slit.seam)/(2*slit.seam)));return f*f*(3-2*f);
  };
  let peak=0,sawPartial=false,prev=0,litSamples=0;let lastPort=0;
  for(let t=0;t<=glassPeriod/glassSpeed;t+=.008){
    const count=appendGlass(data,0,t,1,239)/instanceWidth;
    airExposure(data,count,air);
    let glass=0;
    for(let k=0;k<count;k++){
      const j=k*instanceWidth,y=data[j+1]-slit.height;
      glass+=smooth(y+data[j+4])-smooth(y-data[j+4]);
    }
    expect(air[0]+glass).toBeCloseTo(1,5);
    if(air[0]>.0001 && t>0 && prev>.0001)expect(Math.abs(air[1]-lastPort)).toBeLessThan(.016);
    expect(air[1]).toBeGreaterThan(.28);expect(air[1]).toBeLessThan(.45);
    if(t>0)expect(Math.abs(air[0]-prev)).toBeLessThan(.18);
    peak=Math.max(peak,air[0]);sawPartial ||= air[0]>.01&&air[0]<.99;
    if(air[0]<.001)litSamples++;prev=air[0];lastPort=air[1];
  }
  expect(peak).toBeCloseTo(1,8);expect(sawPartial).toBe(true);expect(litSamples).toBeGreaterThan(400);
});
test("the side inscription and front type belong to the same exported example",async()=>{
  expect(specifications.length).toBe(engravings.length);
  expect(new Set(engravings.map(a=>a[0])).size).toBe(16);
  for(const [i,[name,types,source]] of engravings.entries()){
    const code=await Bun.file(new URL("../../../packages/pud/.examples/"+source+".ts",import.meta.url)).text();
    const found=new RegExp("export (?:function "+name+"|const "+name+"\\s*=\\s*)\\(([^)]*)\\)\\s*:\\s*([\\w\\[\\]]+)").exec(code);
    if(!found) throw Error("Missing signature for "+name);
    const args=found[1].split(",").map(arg=>arg.split(":")[1].trim());
    expect("("+args.join(", ")+") → "+found[2]).toBe(types);
    expect(specifications[i].every(s=>s.length>0&&s.length<33)).toBe(true);
  }
});
test("the long shutter opens on release and integrates the real turning pose",()=>{
  const d=new Float32Array(instanceWidth);
  let time=0, count=0;
  const shutter=createShutter(()=>time);
  const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
  const x=(u:number)=>3*u+5*u*u;
  const y=(u:number)=>.7+1.8*u*u;
  const roll=(u:number)=>1.64+2.6*u+1.3*u*u; // Crosses π within the last exposure.
  for(let i=0;i<=72;i++) {
    time=i/120;
    const u=Math.max(0,time-.1);
    d.set([x(u),y(u),1,1.44,.17,.42,0,0,wrap(roll(u)),47,.36,1]);
    count=shutter.sample(d,1,time,0);
    if(i<=12) expect(count).toBe(0); // The locked socket, including a lit pilot, stays sharp.
    if(i===13) expect(count).toBeGreaterThan(0);
    for(let n=0;n<count;n++) expect(shutter.trails[n*instanceWidth]).toBeGreaterThan(0);
  }
  expect(count).toBe(shutterTaps);
  expect(shutterSeconds).toBeGreaterThanOrEqual(.16);
  expect(d[0]-shutter.trails[0]).toBeGreaterThan(1.12);
  expect(d[0]-shutter.trails[0]).toBeLessThan(1.23);
  let lastWeight=0;
  for(let n=0;n<count;n++) {
    const offset=n*instanceWidth, age=shutterSeconds*(1-(n+.5)/count), u=time-age-.1;
    expect(shutter.trails[offset]).toBeCloseTo(x(u),3);
    expect(shutter.trails[offset+1]).toBeCloseTo(y(u),3);
    expect(Math.abs(wrap(shutter.trails[offset+8]-roll(u)))).toBeLessThan(.0002);
    expect(shutter.trails[offset+9]).toBe(47);
    const weight=shutter.trails[offset+10];
    expect(weight).toBeGreaterThan(lastWeight);
    expect(weight).toBeLessThan(.15);
    lastWeight=weight;
  }
});

test("departures keep their own histories and reset across missing IDs, proof transitions and suspended clocks",()=>{
  const d=new Float32Array(4*instanceWidth);
  let t=0, wall=0;
  const shutter=createShutter(()=>wall);
  function next(count=4,proof=0,displayStep=1/60,clockStep=1/60){
    wall+=displayStep;t+=clockStep;
    const records=[
      [6.7*t,.7,1,1.44,.17,.42,0,0,0,47,.36,.98],
      [-7*t,.7,1,1.44,.17,.42,0,0,0,82,.12,.95],
      [0,.5*t,1,1.44,.17,.42,0,0,0,23,.42,.95],
      [9*t,.7,1,1,1,1,0,0,0,4,2.2,.98],
    ];
    if(Math.round(wall*73)%2) records.reverse();
    records.forEach((a,i)=>{ d.set(a,instanceWidth*i); });
    return shutter.sample(d,count,t,proof);
  }
  for(let i=0;i<40;i++) next();
  const n=next(); expect(n).toBe(2*shutterTaps);
  for(let i=0;i<n*instanceWidth;i+=instanceWidth) {
    const id=shutter.trails[i+9]; expect([47,82]).toContain(id);
    expect(id===47?shutter.trails[i]:-shutter.trails[i]).toBeGreaterThan(0);
  }
  expect(next(0)).toBe(0); expect(next()).toBe(0); expect(next()).toBeGreaterThan(0);
  for(let i=0;i<8;i++) next();
  expect(next()).toBeGreaterThan(0);
  expect(next(4,.002)).toBe(0); expect(next()).toBe(0);
  for(let i=0;i<8;i++) next();
  expect(next()).toBeGreaterThan(0);
  expect(next(4,0,1.6)).toBe(0); expect(next()).toBeGreaterThan(0); // Simulation resumed at a normal dt.
  for(let i=0;i<8;i++) next();
  expect(next(4,0,1/60,0)).toBe(0); expect(next()).toBeGreaterThan(0);
});

test("both release axes expose a long dense sweep without doubling the parked case or losing its label",()=>{
  const d=new Float32Array(3*instanceWidth), sh=createShutter(()=>t);
  let t=0,n=0;
  for(let j=0;j<48;j++){
    t=j/120;
    const u=Math.max(0,t-.10), wobble=.009*Math.sin(70*t);
    d.set([18*u,.7,0,1.44,.17,.42,0,0,0,7,.4,1]);
    d.set([1,.5,19*u,1.44,.17,.42,0,-1.57,0,11,1.2,1],instanceWidth);
    d.set([wobble,1.2,1,1.44,.17,.42,0,0,0,22,.8,1],2*instanceWidth);
    n=sh.sample(d,3,t,0);
    if(j<=12) expect(n).toBe(0);
    if(j===13) expect(n).toBeGreaterThan(0);
  }
  expect(n).toBe(2*shutterTaps);
  expect(sh.partition(d,3)).toBe(1);
  expect(sh.sorted[9]).toBe(22);
  for(let i=0;i<2;i++){
    const h=i*(instanceWidth+1);
    expect(sh.heads[h+9]).toBe(i?11:7);
    expect(sh.heads[h+10]).toBe(d[i*instanceWidth+10]);
    expect(sh.heads[h+12]).toBeGreaterThan(.50);
    expect(sh.heads[h+12]).toBeLessThan(.64);
    let clear=1;
    for(let j=0;j<shutterTaps;j++){
      const k=(i*shutterTaps+j)*instanceWidth;
      expect(sh.trails[k+9]).toBe(sh.heads[h+9]);
      clear*=1-sh.trails[k+10];
    }
    expect(1-clear).toBeGreaterThan(.84);
    const axis=i?2:0;
    expect(d[i*instanceWidth+axis]-sh.trails[i*shutterTaps*instanceWidth+axis]).toBeGreaterThan(2.8);
  }
});
