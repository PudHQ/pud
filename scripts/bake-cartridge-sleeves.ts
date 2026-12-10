import { createHash } from "node:crypto";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFile, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { cartridgeStocks, inkChannels, sleevePress as s } from "../apps/www/features/home/proof-tower/stock";

const source = fileURLToPath(new URL("../press/landing-page/cartridge-labels/illustrations-master.webp", import.meta.url));
const out = fileURLToPath(new URL("../press/landing-page/cartridge-labels/", import.meta.url));
const manifest = fileURLToPath(new URL("../press/landing-page/cartridge-labels/sleeve-atlas.json", import.meta.url));
const stockFile = fileURLToPath(new URL("../apps/www/features/home/proof-tower/stock.ts", import.meta.url));
const { width: w, height: h, pad, columns } = s;
const cellWidth = w+2*pad, cellHeight = h+2*pad;
const width = columns*cellWidth, height = cellHeight*Math.ceil(s.plates*cartridgeStocks.length/columns);
const hash = (data: Uint8Array) => createHash("sha256").update(data).digest("hex").slice(0,12);
async function sourceHash() {
  const h = createHash("sha256");
  for(const path of [source,stockFile,fileURLToPath(import.meta.url)])h.update(await readFile(path)).update("\0");
  return h.digest("hex").slice(0,16);
}
function image(args: string[], input?: Uint8Array) {
  const r = spawnSync("magick", args, { input, maxBuffer: 16*1024*1024 });
  if (r.status !== 0) throw Error(r.error?.message ?? String(r.stderr));
  return r.stdout;
}
function noise(x: number, y: number, seed: number) {
  let n = Math.imul(x+137*y+991*seed+73,0x21f0aaad);
  n=Math.imul(n^(n>>>15),0x735a2d97);
  return ((n^(n>>>15))>>>0)/4294967296;
}
const clamp=(v:number, lo:number, hi:number)=>Math.min(hi,Math.max(lo,v));

function separate(value: number, x: number, y: number, row: number, plate: number) {
  const { face, shadow, paper } = cartridgeStocks[row];
  const a=inkChannels(shadow), b=inkChannels(face), c=inkChannels(paper);
  // Increase separation on shadow-rich photographs when reduced to three
  // printing inks. The stock's actual RGB is held at the middle of the curve.
  const v=clamp((value/255-.04)*1.095,0,1);
  const t=v<.52? v/.52 : (v-.52)/.48;
  const start=v<.52?a:b, end=v<.52?b:c;
  const tint=t*t*(2.45-1.45*t)*.45+t*.55;
  // Fine fiber exposure lives in the PRINT, so it foreshortens and filters with
  // the sleeve. Most of the paper remains intact, including the open highlights.
  const tooth=noise(x,y,plate), grain=(tooth-.5)*2.5;
  const speck=(tooth>.989 && noise(x+1,y-1,plate)>.42) ? .115*(1-v):0;
  return start.map((channel,i)=>{
    const mixed=channel+(end[i]-channel)*tint;
    return clamp(Math.round(mixed+(c[i]-mixed)*speck+grain),0,255);
  });
}

function bake() {
  const atlas=Buffer.alloc(width*height*3);
  for(let i=0;i<s.plates;i++) {
    // A small trim clears any neighboring art or edge line on the contact sheet.
    const x=(i%2)*768, y=Math.floor(i/2)*256;
    const gray=image([source,"-crop",`756x252+${x+6}+${y+2}`,"+repage",
      "-filter","Lanczos","-resize",`${w}x${h}!`,"-unsharp","0x0.57+0.55+0.025",
      "-colorspace","Gray","-depth","8","gray:-"]);
    if(gray.length!==w*h) throw Error("Unexpected plate dimensions.");
    for(let stock=0;stock<cartridgeStocks.length;stock++) {
      const tile=i+stock*s.plates, ox=(tile%columns)*cellWidth, oy=Math.floor(tile/columns)*cellHeight;
      const ink=Buffer.alloc(w*h*3);
      for(let ty=0;ty<h;ty++) for(let tx=0;tx<w;tx++) {
        const src=ty*w+tx, rgb=separate(gray[src],tx,ty,stock,i);
        for(let k=0;k<3;k++)ink[src*3+k]=rgb[k];
      }
      // Eight texels of extended edge ink protect oblique mip samples.
      for(let ty=0;ty<cellHeight;ty++) for(let tx=0;tx<cellWidth;tx++) {
        const dst=((ty+oy)*width+tx+ox)*3;
        const src=(clamp(ty-pad,0,h-1)*w+clamp(tx-pad,0,w-1))*3;
        for(let k=0;k<3;k++)atlas[dst+k]=ink[src+k];
      }
    }
  }
  const bytes=image(["-size",`${width}x${height}`,"-depth","8","rgb:-","-set","colorspace","sRGB","-strip",
    "-define","webp:method=6","-define","webp:use-sharp-yuv=true","-quality","83","webp:-"],atlas);
  return bytes;
}

async function verify({ url, source }: { url: string; source: string }) {
  if(source!==await sourceHash())throw Error("The artwork, stock or press has changed. Bake the sleeves again.");
  const name=basename(url);
  const bytes=await readFile(join(out,name));
  if(url!==`cartridge-sleeves-${hash(bytes)}.webp`) throw Error("Invalid sleeve atlas digest.");
  const info=image(["-ping",join(out,name),"-format","%w %h","info:"]).toString();
  if(info!==`${width} ${height}`) throw Error(`Expected ${width} × ${height}, found ${info}.`);
  // A stock with a particularly dark pigment still has to retain legible
  // midtones in every plate. Reject a blank/swapped tile or a lost separation.
  const rgb=image([join(out,name),"-depth","8","rgb:-"]), unique=new Set<string>();
  for(let i=0;i<s.plates*cartridgeStocks.length;i++) {
    const ox=(i%columns)*cellWidth+pad,oy=Math.floor(i/columns)*cellHeight+pad;
    const lumas:number[]=[], samples:number[]=[];
    for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4) {
      const k=((y+oy)*width+x+ox)*3, r=rgb[k], g=rgb[k+1], b=rgb[k+2];
      lumas.push(.2126*r+.7152*g+.0722*b);
      samples.push(r,g,b);
    }
    lumas.sort((a,b)=>a-b);
    if(lumas[Math.floor(lumas.length*.96)]-lumas[Math.floor(lumas.length*.04)]<95)
      throw Error(`Illustration on tile ${i} has insufficient tonal range.`);
    unique.add(hash(Uint8Array.from(samples)));
  }
  if(unique.size!==s.plates*cartridgeStocks.length)throw Error("Duplicate art or stock in the printed sheet.");
  console.log(`Verified ${s.plates} illustrations on ${cartridgeStocks.length} stocks · ${width} × ${height} · ${bytes.length} bytes`);
}

if(import.meta.main) {
  if(process.argv.includes("--check")) {
    await verify(JSON.parse(await readFile(manifest,"utf8")));
  } else {
    const bytes=bake(), file=`cartridge-sleeves-${hash(bytes)}.webp`, url=file;
    await writeFile(join(out,file),bytes);
    const entry={url,source:await sourceHash()};
    await writeFile(manifest,JSON.stringify(entry,null,2)+"\n");
    await verify(entry);
  }
}
