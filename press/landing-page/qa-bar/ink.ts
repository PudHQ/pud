// Contact plate for the "Old way" rubber stamp. No bitmap text, runtime filter or animation.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const width=512, height=144, pixels=new Uint8Array(width*height*4);
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const smooth=(x:number)=>{const t=clamp(x);return t*t*(3-2*t);};
function hash(x:number,y:number,n:number){
  let v=Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^Math.imul(n,0x6c8e9cf5);
  v=Math.imul(v^(v>>>15),0x2c1b3c6d);return ((v^(v>>>12))>>>0)/0x100000000;
}
function field(x:number,y:number,n:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(x-i),v=smooth(y-j);
  return (1-v)*((1-u)*hash(i,j,n)+u*hash(i+1,j,n))+v*((1-u)*hash(i,j+1,n)+u*hash(i+1,j+1,n));
}
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=x/width,v=y/height;
  // The heel and the lower left of the die saw more pressure than the toe.
  const heel=.17*Math.exp(-(((u-.18)/.31)**2)-(((v-.81)/.53)**2));
  const dry=.33*Math.exp(-(((u-.77)/.32)**2)-(((v-.23)/.52)**2));
  const pressure=.86+heel-.73*dry+.19*(field(x/84,y/38,184)-.5);
  const pore=.45*field((x+.21*y)/3.1,y/2.5,39)+.32*field(x/1.23,y/1.34,805)
    +.23*field((x-.32*y)/10.9,y/1.8,51);
  const contact=smooth((pore-(.31-(pressure-.78)*.18))/.25);
  const grain=.84+.16*hash(x,y,291);
  const alpha=pressure*(.16+.84*contact)*grain;
  const at=(y*width+x)*4; pixels[at]=pixels[at+1]=pixels[at+2]=255; pixels[at+3]=Math.round(clamp(alpha)*31)*8;
}
const result=Bun.spawnSync(["magick","-size",width+"x"+height,"-depth","8","rgba:-","-strip","-define","webp:lossless=true","webp:-"],{stdin:pixels});
if(!result.success)throw Error(result.stderr.toString());
writeFileSync(fileURLToPath(new URL("../../../apps/www/public/qa-bar/stamp-contact.webp",import.meta.url)),result.stdout);
