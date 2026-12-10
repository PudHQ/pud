import { testSignatures } from "./bank";
import { registerLayout } from "./inputs";
import { sampleCount } from "./register";

// One byte per 5-dot scanline. Lowercase hex, bigint and callback markers
// have their own glyphs. Values and glyph ROM live in the same R8 texture.
const font:Record<string,readonly number[]>={
 " ":[0,0,0,0,0,0,0], "0":[14,17,19,21,25,17,14], "1":[4,12,4,4,4,4,14],
 "2":[14,17,1,2,4,8,31], "3":[30,1,1,14,1,1,30], "4":[2,6,10,18,31,2,2],
 "5":[31,16,16,30,1,1,30], "6":[6,8,16,30,17,17,14], "7":[31,1,2,4,8,8,8],
 "8":[14,17,17,14,17,17,14], "9":[14,17,17,15,1,2,12],
 A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
 D:[28,18,17,17,17,18,28], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
 G:[14,17,16,23,17,17,14], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
 J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
 M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14],
 P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
 S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
 V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
 Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31], n:[0,0,22,25,17,17,17],
 a:[0,0,14,1,15,17,15], b:[16,16,22,25,17,17,30], c:[0,0,14,17,16,17,14], g:[0,0,15,17,15,1,14],
 h:[16,16,22,25,17,17,17], i:[4,0,12,4,4,4,14], j:[2,0,6,2,2,18,12], k:[16,16,18,20,24,20,18],
 l:[12,4,4,4,4,4,14], m:[0,0,26,21,21,21,21], o:[0,0,14,17,17,17,14], r:[0,0,22,25,16,16,16],
 s:[0,0,15,16,14,1,30], t:[8,8,30,8,8,9,6], u:[0,0,17,17,17,19,13], y:[0,0,17,17,15,1,14],
 x:[0,0,17,10,4,10,17], f:[6,9,8,28,8,8,8], p:[0,0,30,17,30,16,16],
 d:[1,1,15,17,17,17,15], e:[0,0,14,17,31,16,14], v:[0,0,17,17,17,10,4],
 '(': [2,4,8,8,8,4,2], ')':[8,4,2,2,2,4,8], '[':[14,8,8,8,8,8,14],
 ']':[14,2,2,2,2,2,14], '{':[3,4,4,8,4,4,3], '}':[24,4,4,2,4,4,24],
 '<':[1,2,4,8,4,2,1], '>':[16,8,4,2,4,8,16], ',':[0,0,0,0,0,4,8],
 '.':[0,0,0,0,0,0,4], ':':[0,0,4,0,0,4,0], '-':[0,0,0,14,0,0,0],
 '=':[0,0,31,0,31,0,0], '#':[10,10,31,10,31,10,10], '/':[1,1,2,4,8,16,16],
 '"':[10,10,10,0,0,0,0], '?':[14,17,1,2,4,0,4], '@':[14,17,23,21,23,16,14],
};
const cols=24, stride=2*cols, meta=sampleCount*stride, glyphRow=256;
export function matrixAtlas(){
  const width=meta+4, height=glyphRow+7, data=new Uint8Array(width*height);
  for(let id=0;id<testSignatures.length;id++){
    const {lines,columns,double}=registerLayout(id), y=id*width;
    if(columns>cols) throw Error('Input exceeds the cartridge register');
    data[y+meta]=columns; data[y+meta+1]=Number(double);
    for(const [s,pair] of lines.entries()) for(const [l,line] of pair.entries()){
      for(let i=0;i<line.length;i++){
        if(!font[line[i]]) throw Error('Missing matrix glyph '+line[i]);
        data[y+stride*s+l*cols+i]=line.charCodeAt(i);
      }
    }
  }
  for(const [ch,rows] of Object.entries(font)) rows.forEach((mask,y)=>{data[(glyphRow+y)*width+ch.charCodeAt(0)]=mask;});
  return {width,height,data};
}

// The physical dot pitch stays fixed for each function. Narrow input tuples
// get larger elements. Two-register displays wrap at an argument boundary.
export const panelLight = `
vec3 panelBase(float fault,float pulse,float visibility){
  return mix(vec3(.426,.512,.468)*(.84+.16*visibility),
    mix(vec3(.264,.086,.083),vec3(.603,.124,.091),pulse),fault);
}
vec3 panelInk(float fault,float pulse){
  return mix(vec3(.910,.997,.826),mix(vec3(.995,.585,.398),vec3(1.,.955,.794),pulse),fault);
}`;
export const displayGLSL = `
${panelLight}
uniform highp sampler2D uMatrix;
int matrixByte(int x,int y){return int(texelFetch(uMatrix,ivec2(x,y),0).r*255.+.5);}
float bitAt(int mask,int col){
  return col<0 || col>4 ? 0. : float((mask>>(4-col))&1);
}
vec3 cartridgeDisplay(vec3 C,vec3 pos,float serial,float reg,float hot,float flux,float flatness,float vis,float soft,vec2 shift){
  vec2 q=pos.xz+vec2(.150,0.); // In front of the rear collar, short of the thumb flutes.
  float d=box(q,vec2(1.029,.331),.047);
  vec2 footprint=fwidth(q);
  float aa=clamp(.48*max(footprint.x,footprint.y),.001,.032);
  if(d>.045+aa)return C;
  float wall=inside(d-.028,aa), seat=inside(d-.013,aa), glass=inside(d,aa)*flatness;
  float sideLight=smoothstep(-.20,.20,-q.y+.077*q.x);
  C=mix(C,C*(.60+.28*sideLight),wall*flatness);
  C=mix(C,vec3(.097,.113,.111)+.096*(1.-sideLight),seat*flatness);
  // Keep the outside aperture on the cover. The die lies below the surface
  // and shifts under its inner wall as the viewer (or cartridge) turns.
  q+=shift;
  float inner=inside(box(q,vec2(1.015,.317),.042),aa);
  if(reg>=1.)q=-q;
  int id=int(serial+.1), frame=int(fract(reg)*${sampleCount}.);
  int columns=matrixByte(${meta},id), dual=matrixByte(${meta+1},id);
  float pitch=min(1.884/(float(columns)*6.-1.),dual==1?.034:.053);
  // The lens sits a hair above the emitter mask. The aperture has a dark
  // rear return and a hairline reflection along the light-facing edge.
  float rows=dual==1?16.:7.;
  vec2 grid=q/pitch+vec2((float(columns)*6.-1.)*.5,rows*.5);
  vec2 fw=footprint/pitch;
  int ix=int(floor(grid.x/6.)), iy=int(floor(grid.y/9.));
  vec2 sub=vec2(mod(grid.x,6.),mod(grid.y,9.))-.5;
  ivec2 b=ivec2(floor(sub));
  vec2 kernel=clamp(fw*.56,vec2(.045),vec2(.50));
  vec2 w=smoothstep(.5-kernel,.5+kernel,fract(sub));
  int ch=matrixByte(frame*${stride}+clamp(iy,0,1)*${cols}+clamp(ix,0,${cols-1}),id);
  int lo=b.y<0||b.y>6?0:matrixByte(ch,${glyphRow}+b.y);
  int hi=b.y< -1||b.y>5?0:matrixByte(ch,${glyphRow+1}+b.y);
  float bits=mix(mix(bitAt(lo,b.x),bitAt(lo,b.x+1),w.x),mix(bitAt(hi,b.x),bitAt(hi,b.x+1),w.x),w.y);
  if(ix<0||ix>=columns||iy<0||iy>dual)bits=0.;
  vec2 cell=fract(grid)-.5;
  float resolved=1.-smoothstep(.35,1.25,max(fw.x,fw.y));
  float dotShape=mix(.79,1.-smoothstep(.31,.50,length(cell)),resolved);
  float border=clamp(-d/.038,0.,1.);
  float error=smoothstep(.050,.077,hot);
  // Pale mint emitters under grey-green glass. A fault switches to a
  // separate red die behind the same diffuser. Every optical element reads
  // the very same electrical pulse as the nose and side pilots.
  vec3 base=panelBase(error,flux,vis), ink=panelInk(error,flux);
  float elements=smoothstep(.027,.058,-d);
  float back=exp(-max(0.,.331+q.y)*24.);
  base*=1.-.19*back;
  base-=vec3(.100,.104,.094)*dotShape*elements*(1.-.66*error);
  // Light trapped under the window softens the gaps between adjacent lit
  // dots. Unpowered cells remain visible in the dark matrix.
  base+=mix(vec3(.099,.140,.100),vec3(.203,.063,.027),error)*bits*elements;
  vec3 surface=mix(base,ink,bits*dotShape*elements);
  surface*=.69+.31*inner;
  surface*=.82+.18*border;
  surface+=vec3(.140,.171,.161)*(.15+.17*soft)*(1.-.55*bits);
  float rim=glass*(1.-inside(d+.008,aa));
  return mix(C,surface,glass)+rim*mix(vec3(.238,.266,.245),vec3(.50,.13,.064),error*flux)*sideLight;
}`;
