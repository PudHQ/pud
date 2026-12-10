// Build with Bun and ImageMagick 7. All mark-making happens here, offline.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here=dirname(fileURLToPath(import.meta.url));
const dest=resolve(here,"../../../apps/www/public/rory-letter");
mkdirSync(dest,{recursive:true});
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
function hash(x:number,y:number,k=0){
  let n=(Math.imul(x,0x1f123bb5)^Math.imul(y,0x5f356495)^Math.imul(k,0x6c8e9cf5))>>>0;
  n=Math.imul(n^(n>>>15),0x2c1b3c6d);n=Math.imul(n^(n>>>12),0x297a2d39);
  return ((n^(n>>>15))>>>0)/4294967296;
}
function noise(x:number,y:number,k:number){
  const i=Math.floor(x),j=Math.floor(y),u=smooth(0,1,x-i),v=smooth(0,1,y-j);
  const a=hash(i,j,k)*(1-u)+hash(i+1,j,k)*u,b=hash(i,j+1,k)*(1-u)+hash(i+1,j+1,k)*u;
  return a*(1-v)+b*v;
}
function magick(args:string[],input?:Uint8Array){
  const p=Bun.spawnSync(["magick",...args],{stdin:input?Buffer.from(input):"ignore",stdout:"pipe",stderr:"pipe"});
  if(p.exitCode)throw Error(p.stderr.toString());return new Uint8Array(p.stdout);
}
function writeWebP(name:string,w:number,h:number,raw:Uint8Array){
  const out=magick(["-size",`${w}x${h}`,"-depth","8","rgba:-","-strip","-define","webp:lossless=true","-define","webp:method=6","webp:-"],raw);
  writeFileSync(resolve(dest,name),out);
}
type RGB = readonly [number, number, number];
const carbon: RGB = [36,31,32], dryCarbon: RGB = [20,16,13];

function portraitSource(){
  // The outline follows the photographed head and ears. The neckline fades
  // into the sheet so there is no rectangular photograph behind the impression.
  const mask=`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320">
    <rect width="320" height="320" fill="#000"/><path fill="#fff" d="M154 8 C176 6 198 16 216 31
    C237 45 247 64 250 88 C251 101 251 118 248 134 C257 127 271 125 272 136
    C272 147 266 161 262 171 C260 181 257 194 247 196 L241 194 C239 212 233 230 225 245
    L227 263 Q232 275 251 283 L282 302 L292 320 H30 L35 305 L66 285 Q87 275 97 258 L96 247
    C87 235 79 215 75 194 C65 199 60 187 60 178 C57 169 55 156 53 145 C49 132 53 119 62 124
    Q66 125 70 130 C70 113 69 90 71 75 C72 54 82 41 101 29 C121 17 137 10 154 8 Z"/></svg>`;
  const scale=1.17,x0=24,y0=4;
  const mono=magick([resolve(here,"rorz-avatar.png"),"-colorspace","Gray","-resize","320x320!","-depth","8","gray:-"]);
  const shape=magick(["-background","black","svg:-","-alpha","off","-colorspace","Gray","-depth","8","gray:-"],new TextEncoder().encode(mask));
  function sample(data:Uint8Array,x:number,y:number){
    x=clamp(x,0,318.999);y=clamp(y,0,318.999);
    const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,n=i+320*j;
    return ((1-a)*(1-b)*data[n]+a*(1-b)*data[n+1]+(1-a)*b*data[n+320]+a*b*data[n+321])/255;
  }
  return (x:number,y:number)=>{
    if(x<0 || x>=320 || y<0 || y>=360)return 0;
    const px=x0+x/scale,py=y0+y/scale,maskAt=sample(shape,px,py);
    if(maskAt<.32)return 0;
    const light=(dx:number,dy:number)=>sample(mono,px+dx,py+dy);
    const center=light(0,0);
    const cell=.58*center+.105*(light(-1.6,0)+light(1.6,0)+light(0,-1.5)+light(0,1.5));
    // Local contrast holds the brows, pupils and beard line at this cell size.
    const surround=(light(-5.4,0)+light(5.4,0)+light(0,-5.0)+light(0,5.0))*.25;
    const value=clamp(cell+.51*(cell-surround));
    const rim=Math.min(sample(shape,px-3.6,py),sample(shape,px+3.6,py),sample(shape,px,py-3.6),sample(shape,px,py+3.6));
    const shade=Math.max(clamp((.958-value)/.817)**1.03,.34*(1-rim)*maskAt);
    const fade=1-smooth(273+5*Math.sin(px*.032),307,py);
    return shade*maskAt*fade;
  };
}

function impactPrint(width:number, height:number, columns:number, feed:number, measure:(x:number,y:number)=>number) {
  // Nine fired pins share a carriage stop; successive sweeps share a paper feed.
  // Keep the centers registered even when a lightly loaded ribbon prints faintly.
  const pitch=width/columns, rows=Math.ceil(height/feed);
  const mass=new Float32Array(width*height), fiber=new Float32Array(mass.length);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    fiber[y*width+x]=.61*(noise(x*.18,y*.45,91)-.5)+.39*(noise(x*.43,y*.26,217)-.5);
  }

  // Lay dye into the paper rather than drawing opaque dots over one another.
  function strike(cx:number,cy:number,force:number,ink:number) {
    const rx=pitch*.457*force,ry=feed*.425*force;
    const x1=Math.max(0,Math.floor(cx-1.25*rx)),x2=Math.min(width-1,Math.ceil(cx+1.25*rx));
    const y1=Math.max(0,Math.floor(cy-1.25*ry)),y2=Math.min(height-1,Math.ceil(cy+1.25*ry));
    for(let y=y1;y<=y2;y++)for(let x=x1;x<=x2;x++){
      const i=y*width+x,grain=fiber[i],r=Math.hypot((x+.5-cx)/rx,(y+.5-cy)/ry);
      const contact=1-smooth(.78,1.15,r+.22*grain);
      // A woven return ribbon leaves broken warp and weft within each strike.
      const weave=.90+.16*Math.sin(.82*x+.23*y)*Math.cos(.94*y)+.21*grain;
      mass[i]+=ink*contact*(.96+.34*grain)*weave;
    }
  }

  // Diffuse the residual from each printable ribbon density into nearby stops.
  // An empty stop, light contact, full contact and a second pass produce the tones.
  const levels=[0,.32,.57,.88] as const, residual=new Float32Array(columns*rows);
  for(let row=0;row<rows;row++){
    const band=Math.floor(row/9),pin=row%9,dir=row%2===0?1:-1;
    const registerX=(hash(band,0,441)-.5)*pitch*.105;
    const registerY=(hash(band,0,564)-.5)*feed*.075;
    const pressure=1+.065*(2*hash(pin,1,92)-1)+.043*(2*hash(row,0,158)-1)-(pin===6?.052:0);
    for(let k=0;k<columns;k++){
      const col=dir===1?k:columns-1-k;
      const x=(col+.75)*pitch+registerX+(hash(col,row,708)-.5)*.16;
      const y=(row+.87)*feed+registerY+(hash(pin,0,681)-.5)*.24;
      const tone=measure(x,y);
      if(tone<.024)continue;
      const wanted=tone+residual[row*columns+col];
      let level=0;
      while(level<3 && wanted>(levels[level]+levels[level+1])*.5)level++;
      const error=wanted-levels[level];
      const carry=(dx:number,dy:number,part:number)=>{
        const ix=col+dx*dir,iy=row+dy;
        if(ix>=0&&ix<columns&&iy<rows)residual[iy*columns+ix]+=part*error;
      };
      carry(1,0,7/16);carry(-1,1,3/16);carry(0,1,5/16);carry(1,1,1/16);
      if(!level)continue;
      const bandLoad=[1.12,1.02,.87,1.12,.64,.98,.80,1.05,1.12][pin]
        *(.83+.32*noise(col*.065,band*.77,104));
      const load=pressure*(.97+.065*noise(col*.18,row*.16,650))*bandLoad;
      strike(x,y,(level===1?.91:1.06)*Math.sqrt(load),load*(level===1?1.20:2.12));
      if(level===3){
        // A dark cell gets the same pin twice. The return pass lies a fraction
        // of a stop to the side and loads already-wet fibers around the impact.
        const returnX=(band%2===0?1:-1)*pitch*.105;
        strike(x+returnX,y+.19,1.24*Math.sqrt(load),2.45*load);
      }
    }
  }

  // A small mobile fraction wicks along the sheet. Dense adjacent impressions
  // share this halo; the light forehead strikes keep their individual edges.
  let wick=new Float32Array(mass.length),next=new Float32Array(mass.length);
  for(let i=0;i<mass.length;i++){
    wick[i]=mass[i]*(.13+.39*smooth(.8,3.6,mass[i]));
    mass[i]-=wick[i];
  }
  for(let n=0;n<9;n++){
    for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
      const i=y*width+x,across=.205+.03*fiber[i],along=.115;
      next[i]=wick[i]*(1-2*(across+along))+(wick[i-1]+wick[i+1])*across+(wick[i-width]+wick[i+width])*along;
    }
    [wick,next]=[next,wick];
  }

  const rgba=new Uint8Array(width*height*4);
  for(let i=0;i<mass.length;i++){
    const ink=mass[i]+wick[i],opacity=1-Math.exp(-ink);
    if(opacity<.006)continue;
    const dry=Math.round(6*(1-smooth(.04,1.95,ink)))/6,p=4*i;
    for(let channel=0;channel<3;channel++) rgba[p+channel]=Math.round(carbon[channel]+dryCarbon[channel]*dry);
    rgba[p+3]=Math.round(opacity*85)*3;
  }
  return rgba;
}

function handwritingSource(width:number,height:number,pitch:number,feed:number){
  const master=Bun.spawnSync(["rsvg-convert","--width",String(width),"--height",String(height),resolve(here,"r-mcmeekin.svg")]);
  if(!master.success) throw Error("The sign-off bake needs librsvg’s rsvg-convert.");
  const shape=magick(["png:-","-alpha","extract","-depth","8","gray:-"],master.stdout);
  if(shape.length!==width*height || !shape.some(v=>v>220)) throw Error("The signature master has no printable strokes.");
  const sample=(x:number,y:number)=>{
    const i=Math.round(x),j=Math.round(y);
    return i>=0 && i<width && j>=0 && j<height ? shape[i+j*width]/255 : 0;
  };
  return (x:number,y:number)=>{
    if(x<0 || x>=width || y<0 || y>=height)return 0;
    let coverage=0,thickness=0;
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
      coverage+=sample(x+i*pitch*.25,y+j*feed*.25);
      thickness+=sample(x+i*pitch*.98,y+j*feed*.72);
    }
    if(!coverage)return 0;
    // Scan the original nib impression as a tone: wide downstrokes carry
    // more ink. Fast turns, the hairline and the dry edge break into dots
    // under the same quantisation used for cheeks, brows and beard.
    const tooth=noise(x*.12,y*.15,186),load=noise(x*.033,y*.042,311);
    const tone=clamp(.24+.55*thickness/25+.16*(load-.45)+.25*(tooth-.37),.19,.89);
    return (coverage/25)**.8*tone;
  };
}

function signoff(){
  const width=1088,height=360,columns=160,feed=5.5,pitch=width/columns;
  const portrait=portraitSource(),pen=handwritingSource(743,188,pitch,feed);
  const ink=impactPrint(width,height,columns,feed,(x,y)=>x<320 ? portrait(x,y) : pen(x-345,y-91));
  writeWebP("rory-signoff-carbon.webp",width,height,ink);
}
const square=(v:number)=>v*v;
const bell=(v:number)=>Math.exp(-v*v);
function ring(){
  const w=768,h=w,pixels=new Uint8Array(w*h*4);
  const blobs=[[.825,.767,.006,.009,.41],[.182,.802,.009,.007,.43],[.165,.823,.004,.004,.32],[.227,.849,.006,.009,.36]];
  const arc=(a:number,center:number,sigma:number)=>bell(Math.atan2(Math.sin(a-center),Math.cos(a-center))/sigma);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const X=(x+.5)/w,Y=(y+.5)/h,u=(X-.5)/.442,v=(Y-.5)/.442;
    const a=Math.atan2(v,u),r=Math.hypot(u,v),c=Math.cos(a),s=Math.sin(a);
    // Angular noise is periodic. A single wet contact is broken at the dry
    // side, opening again where the rim lifts. Low frequencies set the deposit;
    // the smaller variations describe individual paper fibres and seepage.
    const flow=noise(4.8*c,4.8*s,33),dry=noise(9.3*c,9.3*s,53);
    const wet=clamp(.24+.37*flow+.53*arc(a,1.94,.91)+.32*arc(a,-.61,.38)+.17*arc(a,.58,.42)-.41*arc(a,-2.14,.48));
    const broken=(.28+.72*smooth(.10,.60,dry))*(1-.99*arc(a,-2.00,.24))*(1-.96*arc(a,-.24,.18))*(1-.62*arc(a,2.70,.13));
    const pulp=noise(x*.192,y*.192,874)-.5,mottle=noise(x*.051,y*.062,172);
    // The mug rim has one radius. Wet patches affect width and pigment, while
    // individual fibres soften contact by less than one pixel at display size.
    const boundary=1+.002*pulp;
    const thickness=.014+.047*wet+.059*arc(a,2.13,.46)*(.43+.57*flow);
    const offset=r-boundary,grain=noise(x*.29,y*.47,68),fiber=noise(x*.43,y*.18,52);
    const wash=.41*bell((offset+.53*thickness)/(.50*thickness));
    const rim=.66*bell((offset+.0018)/(.0037+.0068*wet));
    const tide=.33*(.35+.65*dry)*bell((offset+thickness)/(.0038+.006*wet));
    const seep=.08*bell((offset-.003)/(.014+.008*wet));
    const granules=.51+.58*smooth(.17,.81,mottle)+.15*grain+.15*fiber;
    const base=wet*broken*(wash+rim+tide+seep)*granules;
    // A little more liquid wicks inward under the low point of the cup. Its
    // drying edge recedes unevenly and leaves a second, much quieter tideline.
    const pool=arc(a,2.06,.41),tongue=pool*(.068+.026*Math.sin(19*a+.5)+.018*flow);
    const margin=offset+thickness+.004+tongue;
    const reservoir=.145*pool*smooth(.0,.014,margin)*(1-smooth(-.002,.009,offset+thickness));
    const retreat=.19*pool*bell(margin/.0055)*(.43+.50*grain);
    let pigment=base+reservoir+retreat;
    for(const [cx,cy,rx,ry,str] of blobs){
      const k=Math.sqrt(square((X-cx)/rx)+square((Y-cy)/ry)),d=k-.82-(mottle-.5)*.26;
      pigment+=str*(.46*(1-smooth(.72,1.12,k))+.41*bell(d/.22));
    }
    if(pigment<.0048)continue;
    const coarse=clamp((rim*wet+retreat)*1.7),quant=Math.round(coarse*15)/15;
    const i=(y*w+x)*4;
    pixels[i]=Math.round(155-60*quant);pixels[i+1]=Math.round(92-40*quant);pixels[i+2]=Math.round(46-23*quant);
    pixels[i+3]=clamp(Math.round(pigment*128)*2,0,237);
  }
  writeWebP("coffee-ring.webp",w,h,pixels);
}
const target=process.argv[2];
if(target && !["--signoff","--ring"].includes(target)) throw Error("Use --signoff, --ring, or no argument.");
if(!target || target==="--signoff") signoff();
if(!target || target==="--ring") ring();
