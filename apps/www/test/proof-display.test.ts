import { expect, test } from "bun:test";
import { testSignatures } from "../features/home/proof-tower/bank";
import { matrixAtlas } from "../features/home/proof-tower/display";
import { inputValues, registerLayout } from "../features/home/proof-tower/inputs";
import { defaultSeed,faultEvent,fillInstances,instanceWidth,maxInstances } from "../features/home/proof-tower/model";
import { writePilotLights } from "../features/home/proof-tower/pilots";
import { failureHeat,faultPower,faultWarning,redHold,sampleCount,sampleRegister } from "../features/home/proof-tower/register";
import { createShutter } from "../features/home/proof-tower/shutter";

test("all 8,192 specimens retain the declared argument order, fit their fixed panel, and have actual matrix glyphs",()=>{
  const {data,width,height}=matrixAtlas(), meta=width-4, cols=meta/(2*sampleCount);
  expect(data.byteLength).toBeLessThan(410000);
  for(let id=0;id<testSignatures.length;id++){
    const {lines,columns,double}=registerLayout(id), {parameters}=testSignatures[id];
    expect(data[id*width+meta]).toBe(columns);expect(data[id*width+meta+1]).toBe(+double);
    for(let k=0;k<sampleCount;k++){
      const args=inputValues(id,k), text=lines[k].join('');
      expect(args.length).toBe(parameters.length);
      if(args.length)expect(text).toBe('('+args.join(',')+')');
      else expect(text).toMatch(/^#[0-9A-F]{2} {2}\(\)$/);
      lines[k].forEach((line,row)=>{
        const start=id*width+(2*k+row)*cols;
        expect(line.length).toBeLessThanOrEqual(columns);
        expect(String.fromCharCode(...data.subarray(start,start+line.length))).toBe(line);
        for(const char of line){
          const mask=Array.from({length:7},(_,y)=>data[(height-7+y)*width+char.charCodeAt(0)]);
          expect(mask.some(x=>x!==0)).toBe(char!==' ');
        }
      });
    }
    expect(new Set(lines.map(l=>l.join(''))).size).toBeGreaterThan(2);
  }
});

test("independent registers advance 17–24 samples per second and latch the incoming failure on the red edge",()=>{
  const rates=new Set<number>();
  for(const serial of [0,5432,7428,0xffffffff,0x97f520c1,17499]){
    let edges=0,last=sampleRegister(serial,0);
    const slots=new Set<number>();
    for(let tick=1;tick<=240;tick++){
      const v=sampleRegister(serial,tick/240);
      if(v!==last)edges++;
      last=v; slots.add(v);
    }
    expect(edges).toBeGreaterThanOrEqual(17);expect(edges).toBeLessThanOrEqual(24);
    expect(slots.size).toBeGreaterThanOrEqual(edges);rates.add(edges);
    const fire=3.181, start=fire-faultWarning, fixed=sampleRegister(serial,start,fire);
    expect(sampleRegister(serial,start-.001,fire)).not.toBe(fixed);
    for(const t of [start+.001,fire-.014,fire,fire+.324,fire+2])expect(sampleRegister(serial,t,fire)).toBe(fixed);
  }
  expect(rates.size).toBeGreaterThan(3);
});

test("both rack axes hold the same first failing value through the two red pulses, guide and shutter",()=>{
  const data=new Float32Array(instanceWidth*maxInstances), lamps=new Float32Array(12);
  const axes=new Set<string>();
  for(const seed of [defaultSeed,392])for(let beat=1;beat<15;beat++){
    const e=faultEvent(beat,seed);axes.add(e.axis);
    let saved=-1, left=-2, crests=0,wasOn=false,trailSeen=false,heldFrames=0;
    const shutter=createShutter(()=>now);let now=0;
    for(let k=-1;k<=244;k++){
      const age=-faultWarning+k/240+.000001;now=e.time+age;
      const n=fillInstances(data,now,0,seed);
      let i=0;while(i<n*instanceWidth&&data[i+9]!==e.label)i+=instanceWidth;
      const b=data.subarray(i,i+instanceWidth);
      expect(b.length).toBe(instanceWidth);expect(Math.floor(b[10])).toBe(e.axis==="x"?0:1);
      if(k===-1)left=b[10];
      if(k===0){saved=b[10];expect(saved).not.toBe(left);}
      if(k>=0)expect(b[10]).toBe(saved);
      expect(b[11]).toBeCloseTo(failureHeat(age),5);
      const power=faultPower(b[11]), lit=writePilotLights(b,1,lamps), on=power>.65;
      if(age>=-redHold && age<=0){expect(power).toBe(1);heldFrames++;}
      if(on&&!wasOn)crests++;wasOn=on;
      expect(lit).toBe(+(power>=.015));if(lit)expect(lamps[3]).toBeCloseTo(power,5);
      const count=shutter.sample(b,1,now,0);
      if(age<=0)expect(count).toBe(0);
      else if(count)trailSeen=true;
    }
    expect(crests).toBe(3);expect(heldFrames).toBe(72);expect(trailSeen).toBe(true);
  }
  expect(axes.size).toBe(2);
});
