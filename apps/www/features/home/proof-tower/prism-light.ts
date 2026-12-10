import { glassGap, glassSide } from "./glass-stack";
import { glassBevelWidth, glassStock } from "./glass-stock";

const angle=34*Math.PI/180, half=glassSide/2;
export const slit = {
  direction: [Math.sin(angle),0,-Math.cos(angle)] as const, height: 3.25,
  emitterClipX: -1.035, screenPlane: 5.35, seam: .018,
};
export const wavelengths = [430,462,490,525,565,605,656] as const;
const lines = [656,588,486].map(w => (588/w)**2);
// Cauchy interpolation through the three measured C, d and F lines.
export function indexWeights(wavelength:number) {
  const u=(588/wavelength)**2;
  return lines.map((v,i)=>lines.reduce((k,other,j)=>i===j?k:k*(u-other)/(v-other),1));
}

type XZ = readonly [number,number];
const sinI=slit.direction[0], cosI=-slit.direction[2];
const xz=(forward:number,across:number):XZ=>[across,-forward];
const dot=(a:XZ,b:XZ)=>a[0]*b[0]+a[1]*b[1];
// A finite collimated source illuminates a narrow strip on the front face.
// At each stock's index, a slightly different part of that aperture feeds
// the cylindrical edge on the far right. Every wavelength uses the same
// entry point in a stock. Its actual exit point and direction fall out of Snell.
export function solveLight(stockIndex:number,nm:number) {
  const s=glassStock[stockIndex],r=glassBevelWidth,c=half-r;
  const n=indexWeights(nm).reduce((sum,w,i)=>sum+w*[s.c,s.index,s.f][i],0);
  const nominal=[54,50,44,40.7][stockIndex]*Math.PI/180;
  const greenAngle=Math.asin(sinI/s.index);
  const entryX=c+r*Math.sin(nominal)-(c+r*Math.cos(nominal)+half)*Math.tan(greenAngle);
  const entry:XZ=[entryX,half];
  const t=sinI/n,m=Math.sqrt(1-t*t);
  const internal=xz(m,t);
  // Coordinates along -Z and +X. Resolve either flat face or the circular
  // quadrant between them. Start at the radius centre to avoid cancellation.
  const h=entryX+(c+half)*t/m-c;
  let f:number,a:number,nf:number,na:number;
  if(h+r*t/m<=0) {f=half;a=entryX+2*half*t/m;nf=1;na=0;}
  else if(h>=r) {a=half;f=-half+(half-entryX)*m/t;nf=0;na=1;}
  else {
    const u=-h*t+Math.sqrt(Math.max(0,r*r-h*h*m*m));
    nf=u*m/r;na=(h+u*t)/r;f=c+r*nf;a=c+r*na;
  }
  const tip=xz(f,a),normal=xz(nf,na),ci=dot(normal,internal);
  const discriminant=1-n*n*(1-ci*ci);
  if(discriminant<=0) throw Error("Optical bench ray reached total internal reflection");
  const ct=Math.sqrt(discriminant),off=ct-n*ci;
  const outgoing:XZ=[n*internal[0]+off*normal[0],n*internal[1]+off*normal[1]];
  const reflected:XZ=[internal[0]-2*ci*normal[0],internal[1]-2*ci*normal[1]];
  // First forward intersection of the return ray with the rounded rectangle.
  // The near boundary has t=0. Check the four flats and four quarter-circles.
  const hits:number[]=[];
  for(const axis of [0,1]){
    for(const side of [-1,1]){
      const k=(side*half-tip[axis])/reflected[axis];
      if(k>.0000001 && Math.abs(tip[1-axis]+k*reflected[1-axis])<=c)hits.push(k);
    }
  }
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const x=tip[0]-sx*c,z=tip[1]-sz*c,wd=x*reflected[0]+z*reflected[1];
    const discr=wd*wd-x*x-z*z+r*r;
    if(discr<0)continue;
    for(const k of [-wd-Math.sqrt(discr),-wd+Math.sqrt(discr)]){
      if(k>.0000001 && (x+k*reflected[0])*sx>=0 && (z+k*reflected[1])*sz>=0)hits.push(k);
    }
  }
  const travel=Math.min(...hits),far:XZ=[tip[0]+reflected[0]*travel,tip[1]+reflected[1]*travel];
  const rs=(n*ci-ct)/(n*ci+ct),rp=(n*ct-ci)/(n*ct+ci);
  return {index:n,entry,internal,tip,normal,outgoing,reflected,far,reflectance:(rs*rs+rp*rp)*.5};
}
const paths=glassStock.flatMap((_,i)=>wavelengths.map(w=>solveLight(i,w)));
const entries=glassStock.map((_,i)=>paths[i*wavelengths.length].entry[0]);
const smooth=(a:number,b:number,x:number)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);
};
// The part not caught by a moving blank is transmitted through air and stays
// white. During the gap, follow the finite aperture from one contact to the next.
export function airExposure(data:Float32Array,count:number,out:Float32Array){
  let lit=0,lower=-Infinity,upper=Infinity,lowerX=.37,upperX=.37;
  for(let j=0;j<count*12;j+=12){
    if(data[j+10]<2)continue;
    const lo=data[j+1]-data[j+4],hi=data[j+1]+data[j+4],entry=entries[Math.round(data[j+11]*3)];
    lit+=(smooth(-slit.seam,slit.seam,hi-slit.height)-smooth(-slit.seam,slit.seam,lo-slit.height))*
      smooth(.025,.14,data[j+4]);
    if(lo<=slit.height && hi>lower){lower=hi;lowerX=entry;}
    if(hi>=slit.height && lo<upper){upper=lo;upperX=entry;}
  }
  const f=Number.isFinite(lower)&&Number.isFinite(upper)&&upper>lower?smooth(lower,upper,slit.height):0;
  out[0]=Math.max(0,1-lit);out[1]=lowerX+(upperX-lowerX)*f;
}
const gl=(n:number)=>n.toFixed(8);
const table=(name:string,fn:(p:typeof paths[number])=>number[])=>`const vec4 ${name}[28]=vec4[28](${paths.map(p=>'vec4('+fn(p).map(gl).join(',')+')').join(',')});`;
export const prismLight = `
const float slitHeight=${slit.height},screenPlane=${slit.screenPlane},seam=${slit.seam};
const float glassGap=${glassGap}, blankHalf=${half};
const vec3 incidentLight=vec3(${gl(sinI)},0.,-${gl(cosI)});
const vec3 filmRight=vec3(.70710678,0.,-.70710678);
vec3 benchPoint(vec2 p){return vec3(p.x,slitHeight,p.y);}
vec3 atStation(vec3 root,vec3 d,float station){return root+d*((station-dot(root,filmRight))/dot(d,filmRight));}
// Solve x/w against the left edge of the actual framed, panned camera.
vec3 emitterEdge(mat4 camera,vec3 entry){
  const float left=${slit.emitterClipX};
  vec4 p=camera*vec4(entry,1.),d=camera*vec4(incidentLight,0.);
  float travel=(left*p.w-p.x)/max(.00001,d.x-left*d.w);
  return entry+travel*incidentLight;
}
float slitFraction(float cy,float halfY){
  return smoothstep(-seam,seam,cy+halfY-slitHeight)-smoothstep(-seam,seam,cy-halfY-slitHeight);
}
`;
// The aperture and the fixed cross section let us bake all 28 solved paths.
// The exterior mesh and the volume shader read the very same contacts.
export const slitDispersion = `
${table("entryAndTip",p=>[...p.entry,...p.tip])}
${table("beamDirections",p=>[...p.internal,...p.outgoing])}
${table("reflectionEnd",p=>[...p.far,p.reflectance,0])}
int lightID(float serial,int band){return clamp(int(serial*3.+.5),0,3)*7+band;}
`;
