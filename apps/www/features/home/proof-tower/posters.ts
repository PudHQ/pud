import { openings } from "./opening";
import { createTowerRenderer } from "./renderer";
import { glassCourses, glassSide } from "./glass-stack";
import { glassStock } from "./glass-stock";
import { posterFilm,proofFilm,proofPosterAspect,proofPosterAxis,testFilm } from "./composition";

/** Development utility. Both reduced-motion stills use the real mesh, material,
 * light and camera. The nine-unit film leaves room outside the nominal rack
 * for a departing brick. The page doesn't import this module. */
export async function renderTowerPosters(seed: number, time: number) {
  const canvas = document.createElement("canvas");
  const renderer = createTowerRenderer(canvas, seed);
  try {
    function capture(proof: number) {
      const gate=proof?proofFilm:testFilm;
      const aspect=proof?proofPosterAspect:1;
      const width=gate.width/(posterFilm*aspect);
      renderer.resize(1080*aspect, 1080, 1, {
        x: (proof?proofPosterAxis:.5)+proofFilm.offset*width*proof, y: .5, width, height: gate.height/posterFilm,
      });
      renderer.draw({ time, proof, yaw: 0, pitch: 0 });
      return canvas.toDataURL("image/webp", .94);
    }
    return { tests: capture(0), proof: capture(1) };
  } finally {
    renderer.dispose();
    canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}

/** Run from the development site's console, then pass the download to
 * bun run stills:install. No compute or download is added to the public page. */
export async function downloadOpenings() {
  const frames = [];
  for (const { seed, time } of openings) frames.push(await renderTowerPosters(seed, time));
  const url = URL.createObjectURL(new Blob([JSON.stringify(frames)], { type: "application/json" }));
  const link = document.createElement("a");
  link.download = "pud-tower-frames.json"; link.href = url; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** A contact sheet from the actual material. Hold inscription, lighting,
 * bevel width and camera fixed so height and refraction can be judged separately.
 * This module is only loaded on demand by the development tools. */
export function glassContactSheet() {
  const size=250, caption=34, head=42;
  const canvas=document.createElement("canvas"), sheet=document.createElement("canvas");
  const heights=[glassCourses[0][0], glassSide, glassCourses[3][0]];
  sheet.width=size*glassStock.length; sheet.height=head+(size+caption)*heights.length;
  const ctx=sheet.getContext("2d");
  if(!ctx)throw Error("No canvas for the glass study");
  ctx.fillStyle="#141519";ctx.fillRect(0,0,sheet.width,sheet.height);
  ctx.font="600 17px ui-monospace, monospace";ctx.fillStyle="#f4f0e6";
  let material=0,height=3;
  const renderer=createTowerRenderer(canvas,0,data=>{
    data.set([0,2.4,0,glassSide/2,height/2,glassSide/2,0,0,0,9,3,material/(glassStock.length-1)]);
    return 1;
  });
  try{
    renderer.resize(size,size,1);
    glassStock.forEach((stock,col)=>{
      ctx.fillText("n = "+stock.index.toFixed(2),col*size+13,29);
      material=col;
      heights.forEach((h,row)=>{
        height=h;
        renderer.draw({time:1+col*heights.length+row,proof:1,yaw:.12,pitch:.08});
        const y=head+row*(size+caption);
        ctx.drawImage(canvas,col*size,y);
        ctx.font="14px ui-monospace, monospace";
        ctx.fillText((h/glassSide).toFixed(2)+" × width",col*size+13,y+size+20);
      });
      ctx.font="600 17px ui-monospace, monospace";
    });
    return sheet.toDataURL("image/jpeg",.91);
  }finally{
    renderer.dispose();
    canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
