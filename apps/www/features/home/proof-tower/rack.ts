import { rackCoursePitch } from "./model";
import { lowHaze, rackMist } from "./air";

type V = [number, number, number];
type Point = readonly [number, number];
const pitch = rackCoursePitch, back = -1.625, edge = 1.54;
export const rackRepeats = 23;
export const frontPost = { x: edge, z: edge, radius: .031, jointRadius: .044 } as const;

/** Two pierced sheets meet on the two far faces. One repeat has an X outlet
 * and a Z outlet a course above it. Both empty and occupied sockets are drawn.
 * All apertures, returns, contact recesses and guides share one static buffer. */
export function buildRack() {
  const mesh: number[] = [];
  for (const xWall of [true, false]) {
    const pos = (u: number,y: number,d: number): V => xWall ? [d,y,u] : [u,y,d];
    function quad(a: V,b: V,c: V,d: V,mat: number) {
      const [x,y,z]=a, ux=b[0]-x,uy=b[1]-y,uz=b[2]-z,vx=c[0]-x,vy=c[1]-y,vz=c[2]-z;
      const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,mag=Math.hypot(nx,ny,nz);
      if(mag<1e-9) return;
      for(const p of [a,b,c,a,c,d]) mesh.push(...p,nx/mag,ny/mag,nz/mag,mat);
    }
    function face(l:number,r:number,b:number,t:number,d:number,mat:number) {
      quad(pos(l,b,d),pos(r,b,d),pos(r,t,d),pos(l,t,d),mat);
    }
    function outline(u:number,v:number,w:number,h:number,clip:number): Point[] {
      return [[u-w+clip,v-h],[u+w-clip,v-h],[u+w,v-h+clip],[u+w,v+h-clip],
        [u+w-clip,v+h],[u-w+clip,v+h],[u-w,v+h-clip],[u-w,v-h+clip]];
    }
    function throat(outer: Point[],a:number,inner: Point[],b:number,mat:number){
      for(let i=0;i<8;i++) { const j=(i+1)%8;
        quad(pos(...outer[i],a),pos(...outer[j],a),pos(...inner[j],b),pos(...inner[i],b),mat);
      }
    }
    for (const row of [0,1]) {
      const y=row*pitch, lo=y-pitch/2, hi=y+pitch/2, active=xWall === (row===0);
      // Bend and rolled vertical free edge catch one slender highlight.
      face(back-.023,back+.034,lo,hi,back+.008,1);
      face(back+.034,-1.5,lo,hi,back,0);
      face(1.5,edge-.012,lo,hi,back,0);
      quad(pos(edge-.012,lo,back),pos(edge,lo,back-.013),pos(edge,hi,back-.013),pos(edge-.012,hi,back),1);
      quad(pos(edge,lo,back-.013),pos(edge,lo,back-.073),pos(edge,hi,back-.073),pos(edge,hi,back-.013),0);
      if(!active){face(-1.5,1.5,lo,hi,back,0);continue;}
      for (const u of [-1,0,1]){
        const cell=outline(u,y,.5,pitch/2,.0001), punch=outline(u,y,.488,.231,.022);
        const base=outline(u,y,.482,.228,.020);
        const outer=outline(u,y,.489,.229,.018), mouth=outline(u,y,.473,.221,.014);
        const inner=outline(u,y,.467,.217,.009);
        throat(cell,back,punch,back,0); // Real gap in the sheet.
        throat(punch,back,base,back+.020,1);
        throat(base,back+.020,outer,-1.370,2); // Stepped socket protrudes around the inserted tail.
        throat(outer,-1.370,mouth,-1.366,2);
        throat(mouth,-1.366,inner,-1.387,1);
        throat(inner,-1.387,inner,back-.042,2);
        face(u-.467,u+.467,y-.217,y+.217,back-.044,5);
        face(u-.315,u+.315,y-.060,y+.040,back-.036,3);
      }
      // A complete pressed shelf. All three bays share one straight front
      // crossmember and the same four full-length runners. Flanges extend
      // under both neighbouring cartridges, leaving the middle open.
      const t=y-.218,b=y-.237, nose=edge, sill=nose-.065, heel=back+.026;
      function beam(l:number,r:number,start:number,end:number){
        quad(pos(l,t,start),pos(r,t,start),pos(r,t,end),pos(l,t,end),4);
        quad(pos(l,b,end),pos(r,b,end),pos(r,b,start),pos(l,b,start),2);
        quad(pos(l,b,start),pos(l,t,start),pos(l,t,end),pos(l,b,end),2);
        quad(pos(r,b,start),pos(r,t,start),pos(r,t,end),pos(r,b,end),2);
      }
      for(const u of [-1.5,-.5,.5,1.5]) beam(Math.max(-edge,u-.096),Math.min(edge,u+.096),heel,sill);
      beam(-edge,edge,sill,nose-.008);
      quad(pos(-edge,t,nose-.008),pos(edge,t,nose-.008),pos(edge,t-.006,nose),pos(-edge,t-.006,nose),1);
      face(-edge,edge,b,t-.006,nose,4);
    }
  }
  // Turn one continuous post at the intersection of the two open faces. Each
  // collar meets a shelf lip. Coincident end rings join neighbouring repeats
  // without an end cap, seam or duplicate length of metal.
  const lo=-pitch/2, hi=lo+2*pitch, r=frontPost.radius, collar=frontPost.jointRadius;
  const profile: Point[]=[[lo,r]];
  for(const y of [0,pitch]){
    const lip=y-.218;
    profile.push([lip-.018,r],[lip-.014,collar],[lip+.003,collar],[lip+.007,r]);
  }
  profile.push([hi,r]);
  for(let j=1;j<profile.length;j++){
    const [y0,r0]=profile[j-1], [y1,r1]=profile[j], ny=(r0-r1)/(y1-y0);
    for(let k=0;k<12;k++){
      for(const [end,top] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
        const a=2*Math.PI*(k+end)/12, cx=Math.cos(a), cz=Math.sin(a), inv=1/Math.hypot(1,ny);
        const rad=top?r1:r0;
        mesh.push(edge+rad*cx,top?y1:y0,edge+rad*cz,cx*inv,ny*inv,cz*inv,6);
      }
    }
  }
  return new Float32Array(mesh);
}

export const rackVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 model;
layout(location=1) in vec3 normal;
layout(location=2) in float stock;
uniform mat4 uCamera,uLight;
uniform vec2 uFeed;
out vec3 world,n,depth;
flat out float finish;
void main(){
  world=model;
  world.y=(world.y+(float(gl_InstanceID)-8.)*${(2*pitch).toFixed(3)}+uFeed.x)*uFeed.y;
  n=normal;
  finish=stock;depth=(uLight*vec4(world,1.)).xyz*.5+.5;
  gl_Position=uCamera*vec4(world,1.);
}`;
export const rackFragment = `#version 300 es
precision highp float;
in vec3 world,n,depth;
flat in float finish;
uniform highp sampler2DShadow uDepth;
uniform vec3 uEye;
uniform vec4 uFault[3];
uniform float uFront;
out vec4 color;
${lowHaze}
${rackMist}
float lineNoise(vec2 p){vec3 a=fract(p.xyx*vec3(.109,.113,.179));a+=dot(a,a.yxz+23.4);return fract((a.x+a.y)*a.z);}
void main(){
  if(world.y<uFront)discard;
  vec3 V=normalize(uEye-world*.025), N=normalize(n); if(dot(N,V)<0.)N=-N;
  vec3 L=normalize(vec3(-3.7,6.4,4.5)-world),R=reflect(-V,N);
  float u=world.x>world.z?world.x:world.z, y=world.y;
  float vis=.5*(texture(uDepth,vec3(depth.xy-.0014,depth.z-.0018))+texture(uDepth,vec3(depth.xy+.0014,depth.z-.0018)));
  float diff=max(0.,dot(N,L)), f=pow(1.-max(0.,dot(N,V)),3.);
  vec2 windowRay=vec2((R.x-.16*R.z+.22+.026*y)*1.7,(R.y-.33)*1.5);
  float soft=exp(-dot(windowRay,windowRay));
  vec2 p=vec2(u*4.8,y*160.),i=floor(p),a=smoothstep(vec2(0),vec2(1),fract(p));
  float brush=mix(mix(lineNoise(i),lineNoise(i+vec2(1,0)),a.x),mix(lineNoise(i+vec2(0,1)),lineNoise(i+1.),a.x),a.y)-.5;
  brush*=1.-smoothstep(.34,1.4,fwidth(p.y));
  vec3 C;
  if(finish<.5) C=vec3(.083,.091,.099)*(.78+.30*diff)+vec3(.115,.123,.129)*(.33+f)*soft+brush*.025;
  else if(finish<1.5) C=vec3(.125,.138,.146)+vec3(.165,.178,.181)*(.33+.62*soft+.4*f);
  else if(finish<2.5) C=vec3(.048,.052,.057)+vec3(.076,.078,.078)*(.37*diff+soft*.24+f*.9);
  else if(finish<3.5){
    float teeth=fract((u+.5)*13.);float gold=smoothstep(.12,.23,teeth)*(1.-smoothstep(.69,.79,teeth));
    C=mix(vec3(.070,.067,.057),vec3(.49,.372,.225)*(.74+soft*.33),gold);
  }else if(finish<4.5) C=vec3(.104,.115,.121)+vec3(.125,.133,.135)*(.32+.6*soft+.49*f);
  else if(finish<5.5) C=vec3(.026,.030,.035);
  else {
    float gleam=pow(max(0.,dot(R,normalize(vec3(-.56,.36,.75)))),14.);
    C=vec3(.070,.078,.084)*(.72+.39*diff)+vec3(.155,.166,.174)*(.33*soft+gleam+.42*f)+.013*brush;
  }
  C*=.66+.34*vis;
  // The flange and turned steel post catch the nearest live pilot. Most of
  // the rack receives zero light. Only evaluate the polish at that one hit.
  if(finish==1. || finish==4. || finish==6.){
    float gain=0.;vec3 dir=vec3(0.);
    for(int i=0;i<3;i++){
      vec3 toLamp=uFault[i].xyz-world;
      float dd=dot(toLamp,toLamp);
      float local=uFault[i].w*max(0.,1.-dd*.94)/(1.+dd*16.);
      if(local>gain && dot(N,toLamp)>0.){gain=local;dir=toLamp;}
    }
    if(gain>.003){
      dir*=inversesqrt(max(.00001,dot(dir,dir)));
      float spec=clamp(dot(R,dir),0.,1.);
      float lobe=spec*spec; lobe*=lobe; lobe*=lobe;
      C+=gain*vec3(.70,.075,.031)*(.30*max(0.,dot(N,dir))+.96*lobe);
    }
  }
  color=vec4(throughMist(stageAir(C,world,uEye),mistAt(world,uEye)),1.);
}`;

export const rackDepthFragment = `#version 300 es
precision highp float;
in vec3 world; uniform float uFront; out vec4 color;
void main(){if(world.y<uFront)discard;color=vec4(1.);}`;
