// The texture supplies ink only. Text remains selectable HTML in Courier Prime.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const cols=41, rows=7, cw=22, rh=39, w=cols*cw, h=rows*rh, rgb=new Uint8Array(w*h*3);
function hash(x:number,y:number,z:number) {
  let v=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^Math.imul(z,0x6c8e9cf5);
  v=Math.imul(v^(v>>>15),0x2c1b3c6d);
  return ((v^(v>>>12))>>>0)/4294967296;
}
for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const c=Math.floor(x/cw), r=Math.floor(y/rh), u=(x%cw+.5)/cw, v=(y%rh+.5)/rh;
  const force=hash(c,r,82), worn=Math.sin(c*.69+r*2.4)*.5+.5;
  // Consecutive keys strike different portions of the ribbon. Each metal slug
  // also lands at a small inclination, leaving one side slightly less dense.
  const pressure=force*.69+worn*.17+hash((c/4)|0,r,34)*.14;
  const edge=(u-.5)*(hash(c,r,633)-.5)*24+(v-.5)*(hash(c,r,208)-.5)*15;
  const weft=3.8*Math.sin(y*2.6+.7*Math.sin(x*.2))+2.3*Math.sin(x*2.8+y*.36);
  const tooth=hash(x,y,331), miss=tooth>.952?16+(1-pressure)*22:0;
  const k=Math.round(22+57*(1-pressure)**1.12+edge+weft+(tooth-.5)*5+miss);
  const i=(y*w+x)*3; rgb[i]=k+4;rgb[i+1]=k+1;rgb[i+2]=k;
}
const result=Bun.spawnSync(["magick","-size",w+"x"+h,"-depth","8","rgb:-","-strip","-quality","88","webp:-"],{stdin:rgb});
if(!result.success)throw Error(result.stderr.toString());
writeFileSync(fileURLToPath(new URL("../../../apps/www/public/rory-letter/type-ribbon.webp",import.meta.url)),result.stdout);
