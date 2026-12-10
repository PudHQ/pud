import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { openings } from "../apps/www/features/home/proof-tower/opening";

const scene = fileURLToPath(new URL("../apps/www/features/home/proof-tower/", import.meta.url));
const publicDir = fileURLToPath(new URL("../apps/www/public/proof-tower/", import.meta.url));
const manifest = join(scene, "stills.json");
const kinds = ["tests","proof"] as const;
type Frame = Record<typeof kinds[number],string>;
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex").slice(0,12);

async function sourceHash() {
  const hash=createHash("sha256");
  const sources=(await readdir(scene)).filter(s=>s.endsWith(".ts")).sort();
  for(const path of sources.map(s=>join(scene,s))){
    hash.update(basename(path)).update("\0").update(await readFile(path)).update("\0");
  }
  return hash.digest("hex").slice(0,16);
}
function validateWebp(bytes:Buffer){
  if(bytes.length<256 || bytes.toString("ascii",0,4)!=="RIFF" || bytes.toString("ascii",8,12)!=="WEBP")
    throw Error("Expected a WebP frame rendered by the proof tower.");
}
export async function verifyStills() {
  const meta = JSON.parse(await readFile(manifest,"utf8")) as {source:string; openings:Frame[]};
  if(meta.source!==await sourceHash()) throw Error("The proof tower has changed. Re-render its stills as described in apps/www/README.md.");
  if(meta.openings.length!==openings.length) throw Error("Missing tower opening.");
  for(const entry of meta.openings) for(const kind of kinds){
    const url=entry[kind];
    if(!new RegExp("^/proof-tower/"+kind+"-[0-9a-f]{12}\\.webp$").test(url)) throw Error("Unexpected still path: "+url);
    const bytes=await readFile(join(publicDir,basename(url)));
    validateWebp(bytes);
    if(basename(url)!==kind+"-"+digest(bytes)+".webp") throw Error("Stale content hash for "+url);
  }
}
if(import.meta.main){
  const path=process.argv[2];
  if(!path) throw Error("Pass the pud-tower-frames.json download, or --check.");
  if(path!=="--check"){
    const frames=JSON.parse(await readFile(path,"utf8")) as Frame[];
    if(frames.length!==openings.length) throw Error("Expected one pair of frames per opening.");
    const urls:Frame[]=[];
    for(const pair of frames){
      const entry={} as Frame;
      for(const kind of kinds){
        const prefix="data:image/webp;base64,";
        if(!pair[kind]?.startsWith(prefix)) throw Error("Expected a "+kind+" WebP frame.");
        const bytes=Buffer.from(pair[kind].slice(prefix.length),"base64");
        validateWebp(bytes);
        const filename=kind+"-"+digest(bytes)+".webp";
        await writeFile(join(publicDir,filename),bytes);entry[kind]="/proof-tower/"+filename;
      }
      urls.push(entry);
    }
    await writeFile(manifest,JSON.stringify({source:await sourceHash(),openings:urls},null,2)+"\n");
  }
  await verifyStills();
  console.log("Verified the two views of every tower opening.");
}
