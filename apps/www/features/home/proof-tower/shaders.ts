import { cartridge } from "./cartridge";
import { lowHaze, rackMist } from "./air";
import { cartridgeStocks, inkChannels } from "./stock";
import { displayGLSL } from "./display";
import { faultDriveGLSL } from "./register";
import { legendAtlas as a } from "./legends";
import { prism, prismSet } from "./prism";
import { glassStockGLSL } from "./glass-stock";

export const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 core;
layout(location=1) in vec3 bevel;
layout(location=2) in float face;
layout(location=3) in vec3 center;
layout(location=4) in vec3 halfSize;
layout(location=5) in vec3 angles;
layout(location=6) in vec3 info;
layout(location=7) in float headFade;
uniform mat4 uCamera, uLight;
uniform vec3 uEye;
out vec3 vWorld, vNormal, vLocal, vLN, vShadow;
out vec2 vLensShift;
flat out vec3 vInfo;
flat out vec3 vBlockHalf;
flat out int vFace;
flat out float vCover;
${glassStockGLSL}

vec3 rotatePart(vec3 p,vec3 c,vec3 s) {
  p.yz=mat2(c.x,s.x,-s.x,c.x)*p.yz;
  p.xz=mat2(c.y,-s.y,s.y,c.y)*p.xz;
  p.xy=mat2(c.z,s.z,-s.z,c.z)*p.xy;
  return p;
}
void main() {
  bool glass=info.y>2.;
  float r=glass?glassBevel(halfSize):min(.064,min(halfSize.x,min(halfSize.y,halfSize.z))*.40);
  // The proof branch traces the same round-over on its far surface.
  vec3 p=core*(halfSize-r)+bevel*r;
  vec3 c=cos(angles),s=sin(angles);
  vWorld=rotatePart(p,c,s)+center;
  vNormal=rotatePart(bevel,c,s); vLN=bevel; vLocal=p/max(halfSize,vec3(.0001));
  vLensShift=vec2(0.);
  if(!glass && face==4.){
    vec3 view=normalize(uEye-vWorld*.026);
    view.xy=mat2(c.z,-s.z,s.z,c.z)*view.xy;
    view.xz=mat2(c.y,s.y,-s.y,c.y)*view.xz;
    view.yz=mat2(c.x,-s.x,s.x,c.x)*view.yz;
    vec3 ray=refract(-view,vec3(0.,1.,0.),1./1.49);
    vLensShift=.024*ray.xz/max(.35,-ray.y);
  }
  vFace=int(face+.1); vInfo=info; vBlockHalf=halfSize; vCover=1.-headFade;
  vShadow=(uLight*vec4(vWorld,1.)).xyz*.5+.5;
  gl_Position=uCamera*vec4(vWorld,1.);
}`;

export const depthFragment = `#version 300 es
precision mediump float;
out vec4 outColor;
void main(){outColor=vec4(1.);}`;

const shadow = `
uniform highp sampler2DShadow uDepth;
float shadowAt(vec3 p,float bias){
  vec2 uv=p.xy;
  float d=p.z-bias;
  float s=.00155;
  return .25*(texture(uDepth,vec3(uv+vec2(-s,-s),d))+texture(uDepth,vec3(uv+vec2(s,-s),d))+
    texture(uDepth,vec3(uv+vec2(-s,s),d))+texture(uDepth,vec3(uv+s,d)));
}`;
// The pilot switches electrically. Its lens, reflector and studio reflections
// remain visible between the irregular pulses of each sample's activity line.
const pilot = `
float pilotNoise(float x) {
  x=fract(x*.1031); x*=x+33.33; return fract(x*(x+x));
}
float pilotPulse(float t,float on) {
  return smoothstep(0.,.014,t)*exp(-max(0.,t-on)*34.);
}
float pilotFlux(float id,float t,float hot) {
  float serial=pilotNoise(id+10.3);
  float period=mix(1.02,2.12,serial), beats=(t+serial*9.5)/period;
  float serialBeat=id+floor(beats)*13.7;
  float event=pilotNoise(serialBeat+.8);
  float local=fract(beats)*period-(.036+.31*event);
  float light=pilotPulse(local,.088+.105*pilotNoise(serialBeat+3.3));
  if(event>.61) light=max(light,pilotPulse(local-.23-.11*event,.055+.065*event));
  if(event<.22) light=max(light,pilotPulse(local-.64,.12));
  return mix(light,faultPower(hot),smoothstep(.025,.062,hot));
}`;
const spotInks = cartridgeStocks.map(stock =>
  `vec3(${inkChannels(stock.face).map(c => (c/255).toFixed(6)).join(",")})`).join(",");
const printStock = `
vec2 cartridgePrintMeta(float id){
  ivec2 address=ivec2(mod(id,${a.columns}.)*${a.tileWidth}.,floor(id/${a.columns}.)*${a.tileHeight}.);
  return floor(texelFetch(uAtlas,address,0).gb*255.+.5);
}
vec3 cartridgeStock(float dye){
  const vec3 inks[${cartridgeStocks.length}]=vec3[${cartridgeStocks.length}](${spotInks});
  return inks[clamp(int(dye),0,${cartridgeStocks.length-1})];
}`;
export const fragment = `#version 300 es
precision highp float;
in vec3 vWorld,vNormal,vLocal,vLN,vShadow;
in vec2 vLensShift;
flat in vec3 vInfo;
flat in vec3 vBlockHalf;
flat in int vFace;
flat in float vCover;
uniform vec3 uEye;
uniform float uTime;
uniform vec4 uFault[3];
uniform sampler2D uAtlas;
out vec4 color;
${shadow}
${lowHaze}
${rackMist}
float sq(float x){return x*x;}
${glassStockGLSL}
${prism}
float box(vec2 p,vec2 h, float r){ vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }
float inside(float d,float aa){return 1.-smoothstep(-aa,aa,d);}
${cartridge}
${printStock}
${faultDriveGLSL}
${pilot}
${displayGLSL}
void main(){
  vec3 N=normalize(vNormal), V=normalize(uEye-vWorld*.026), R=reflect(-V,N);
  vec3 K=normalize(vec3(-.54,.86,.44));
  float nl=max(0.,dot(N,K)), nv=clamp(dot(N,V),0.,1.);
  float vis=shadowAt(vShadow,mix(.003,.00065,nl));
  vec2 uv=vFace==0?vLocal.xy:vFace==1?vec2(-vLocal.z,vLocal.y):
    vFace==2?vec2(-vLocal.x,vLocal.y):vFace==3?vec2(vLocal.z,vLocal.y):
    vec2(vLocal.x,-vLocal.z);
  float aa=max(.001,max(fwidth(uv.x),fwidth(uv.y))*.62);
  float flatness=smoothstep(.96,.999,max(abs(vLN.x),max(abs(vLN.y),abs(vLN.z))));
  float fres=pow(1.-nv,2.);
  // Broad rectangular softboxes. The thin edge of the key is particularly
  // visible on the polished bevel as the camera moves past it.
  float soft=exp(-3.1*sq((R.x+.62)*1.05)-3.5*sq((R.y-.57)*1.4));
  float strip=exp(-sq((R.x+R.y*.25-.57)*5.1))*smoothstep(-.4,.72,R.y);
  float narrow=exp(-sq((R.x-R.y*.28+.71)*19.));
  vec3 C;
  if(vInfo.y>2.){
    bool side=vFace==1 || vFace==3;
    vec3 stock=glassStock(vInfo.z);
    float cutWidth=glassBevel(vBlockHalf);
    vec3 cut=vFace<4?glassCut(uv,vBlockHalf,vInfo.x,side,cutWidth)*flatness:vec3(0.);
    vec3 tangent=side?vec3(0.,0.,vFace==1?-1.:1.):vec3(vFace==2?-1.:1.,0.,0.);
    C=opticalGlass(vLocal,vBlockHalf,vWorld,normalize(vLN),V,cut,tangent,stock,cutWidth,vInfo.z);
  }else{
    float id=vInfo.x, hot=vInfo.z;
    C=cartridgeResin(vLocal*vBlockHalf,vBlockHalf,vWorld,N,V,vFace,flatness,vis);
    if(vFace==4) C=cartridgeDisplay(C,vLocal*vBlockHalf,id,vInfo.y,hot,pilotFlux(id,uTime,hot),flatness,vis,soft,vLensShift);

    bool broad=vFace==0 || vFace==2;
    bool end=vFace==1 || vFace==3;
    if(broad || end){
      vec2 faceHalf=vec2(broad?vBlockHalf.x:vBlockHalf.z,vBlockHalf.y);
      vec2 p=uv*faceHalf;
      vec2 dpdx=dFdx(p),dpdy=dFdy(p);
      vec3 dwdx=dFdx(vWorld),dwdy=dFdy(vWorld);
      float fw=clamp(.57*max(fwidth(p.x),fwidth(p.y)),.001,.039);
      if(broad){
        vec2 tile=vec2(${a.tileWidth}.,${a.tileHeight}.);
        vec2 sheet=tile*vec2(${a.columns}.,${a.rows}.);
        vec2 cell=vec2(mod(id,${a.columns}.),floor(id/${a.columns}.))*tile;
        vec2 stock=cartridgePrintMeta(id);
        float dye=stock.y;
        vec3 paper=cartridgeStock(dye);
        float left=p.x+faceHalf.x-${a.leftInset};
        float width=(stock.x+2.*${a.guard}.)/${a.texelsPerUnit}.;
        vec2 cutSize=vec2(width*.5,.115), q=vec2(left-cutSize.x,p.y);
        float die=box(q,cutSize,.029);
        float contact=inside(box(q+vec2(-.005,.012),cutSize,.029),fw);
        float face=inside(die,fw)*flatness;
        C*=1.-.23*contact*flatness;
        vec3 print=paper*(.87+.13*nl)*(.90+.10*vis);
        print+=vec3(1.,.98,.94)*(.022*soft+.021*strip);
        float cutEdge=face*(1.-inside(die+.010,fw));
        float lip=mix(.13,.46,smoothstep(-.065,.085,q.y-.026*q.x));
        C=mix(C,print,face);
        C+=vec3(.49,.47,.43)*lip*cutEdge;

        // The letters stay in physical units when a brick is tilted, enters
        // the rack or drops away. Both faces read from their own left edge.
        vec2 xy=vec2(left*${a.texelsPerUnit}.,tile.y*.5-p.y*${a.texelsPerUnit}.);
        vec2 tex=(cell+clamp(xy,vec2(1.),tile-1.))/sheet;
        vec2 dx=dFdx(xy),dy=dFdy(xy);
        float footprint=max(length(dx),length(dy)),limit=min(1.,8./max(1.,footprint));
        float ink=textureGrad(uAtlas,tex,dx*limit/sheet,dy*limit/sheet).r;
        ink*=1.-smoothstep(7.,15.,footprint);
        vec3 letter=dye<2.?vec3(1.,.977,.905):vec3(.095,.073,.095);
        C=mix(C,letter,ink*face);
      }

      if(vFace==3) C=cartridgeConnector(C,p,fw,nl,soft,vis);
      vec2 q=broad?p+vec2(faceHalf.x-.162,0.):p;
      // Opposite long sides carry the small square repeater. Only the short
      // extraction end carries the brighter, forward-facing round pilot.
      if(vFace!=3 && max(abs(q.x),abs(q.y))<(broad?.155:.270)){
        float orientation=dpdx.x*dpdy.y-dpdy.x*dpdx.y<0.?-1.:1.;
        vec3 T=normalize((dwdx*dpdy.y-dwdy*dpdx.y)*orientation);
        vec3 B=normalize((dwdy*dpdx.x-dwdx*dpdy.x)*orientation);
        vec3 F=normalize(cross(T,B));
        vec3 eye=normalize(vec3(dot(V,T),dot(V,B),max(.045,dot(V,F))));
        vec3 key=normalize(vec3(dot(K,T),dot(K,B),dot(K,F)));
        vec3 axes=broad?vec3(.065,.061,.032):vec3(.112,.112,.086);
        vec3 hit,dome;
        float span=cartridgeCover(q,eye,axes,broad,fw,hit,dome);
        float seat=broad?box(q,axes.xy,.022):length(q)-axes.x;
        float red=smoothstep(.042,.093,hot), flux=pilotFlux(id,uTime,hot);
        vec3 hue=mix(vec3(.122,.994,.333),vec3(1.,.047,.020),red);
        vec3 coreColor=mix(vec3(.87,1.,.80),vec3(1.,.865,.708),red);
        float fall=broad?35.:23.;
        C+=hue*flux*exp(-max(0.,seat)*fall)*(broad?.066:.13);
        float rim=inside(seat-.014,fw), gasket=inside(seat-.006,fw);
        float rimLight=smoothstep(-.065,.065,q.y-.27*q.x);
        C=mix(C,vec3(.127,.131,.126)+.182*rimLight,rim);
        C=mix(C,vec3(.068,.074,.070),gasket);
        if(span>.001){
          vec3 rayIn=refract(-eye,dome,1./1.49);
          vec2 die=(hit.xy+rayIn.xy*(hit.z+.011)/max(.18,-rayIn.z))/axes.xy;
          float blur=clamp(fw/axes.y,.010,.38);
          float cupRadius=broad?length(die*.94):length(die);
          float cup=exp(-sq((cupRadius-.64)*10.));
          float chip=inside(box(die,vec2(.175,.153),.036),blur);
          float nearDie=exp(-dot(die,die)*5.0);
          vec3 halfLight=normalize(eye+key);
          vec2 delta=dome.xy-halfLight.xy;
          float glint=exp(-91.*sq(delta.x+.20*delta.y)-295.*sq(delta.y));
          float softGlint=exp(-19.*sq(delta.x+.20*delta.y)-69.*sq(delta.y));
          float skim=pow(1.-clamp(dot(dome,eye),0.,1.),3.);
          vec3 glass=vec3(.029,.033,.031)+hue*(.049+.036*nearDie)+
            vec3(.123,.122,.104)*(.68*cup+chip);
          float power=broad?.76:1.;
          glass+=hue*flux*power*(.26+.60*nearDie+.22*cup)+
            coreColor*flux*power*(1.03*chip+.18*nearDie);
          glass+=vec3(.88,.935,.958)*(.81*glint+.104*softGlint+.17*skim);
          C=mix(C,glass,span);
        }
      }
    }
    // Light from a departing fault reaches neighbouring faces facing the lamp.
    // A sample keeps its neutral pigment and label throughout.
    for(int i=0;i<3;i++){
      vec3 delta=uFault[i].xyz-vWorld;
      float d2=dot(delta,delta);
      float receive=max(0.,dot(N,delta*inversesqrt(.0001+d2)));
      C+=vec3(.25,.029,.013)*uFault[i].w*receive/(1.+d2*15.);
    }
  }
  // Keep a readable leading edge to a long exposure. The red pilot sits on
  // local +X even as the body turns away from its original rail.
  float cover=vCover+(1.-vCover)*.46*smoothstep(.12,.96,vLocal.x);
  C=stageAir(C,vWorld,uEye);
  if(vInfo.y<2.)C=throughMist(C,mistAt(vWorld,uEye));
  color=vec4(clamp(C,0.,1.)*cover,cover);
}`;

export const floorVertex = `#version 300 es
precision highp float;
uniform mat4 uCamera,uLight;
out vec2 pos;
out vec3 lightCoord;
out vec3 clipXYW;
const vec2 verts[4] = vec2[4](vec2(-1.,-1.),vec2(-1.,1.),vec2(1.,-1.),vec2(1.,1.));
void main(){pos=verts[gl_VertexID]*10.;vec4 p=vec4(pos.x,-.015,pos.y,1.);
lightCoord=(uLight*p).xyz*.5+.5;gl_Position=uCamera*p;clipXYW=gl_Position.xyw;}
`;
export const floorFragment = `#version 300 es
precision highp float;
in vec2 pos;in vec3 lightCoord,clipXYW;
uniform float uProof;
uniform vec3 uEye;
${shadow}
${prismSet}
${rackMist}
out vec4 color;
void main(){
  float r=length(pos*.94),fade=(1.-smoothstep(2.6,6.15,r));
  vec2 film=abs(clipXYW.xy/clipXYW.z);
  fade*=1.-smoothstep(.65,1.,max(film.x,film.y));
  // Keep the tiny meeting points of the two frame edges at the wall's black.
  // This trims the corners alone and leaves the full lower pool in frame.
  vec4 fog=mistAt(vec3(pos.x,-.015,pos.y),uEye)*(1.-smoothstep(.87,.985,min(film.x,film.y)));
  if(fade<=.002 && fog.a<.001)discard;
  if(fade<=.002){color=fog;return;}
  // The softbox casts a tight contact at the feet and a wider penumbra
  // where light travels farther from the higher bricks to the receiving floor.
  float penumbra=mix(.0016,.028,smoothstep(1.45,4.8,r));
  vec2 a=vec2(.83,.37)*penumbra,b=vec2(-.37,.83)*penumbra;
  float z=lightCoord.z-.0012;
  float visibility=(2.*texture(uDepth,vec3(lightCoord.xy,z))+
    texture(uDepth,vec3(lightCoord.xy+a,z))+texture(uDepth,vec3(lightCoord.xy-a,z))+
    texture(uDepth,vec3(lightCoord.xy+b,z))+texture(uDepth,vec3(lightCoord.xy-b,z))+
    texture(uDepth,vec3(lightCoord.xy+.65*(a+b),z))+texture(uDepth,vec3(lightCoord.xy-.65*(a+b),z)))/8.;
  float ao=exp(-.36*dot(pos,pos));
  vec2 steps=abs(fract(pos/.63+.5)-.5)*.63;
  float w=max(.006,fwidth(pos.x)*.45);
  float dotMask=1.-smoothstep(.012-w,.012+w,length(steps));
  float ambient=.16+.09*(1.-ao);
  float shadow=(1.-visibility)*.49+.15*ao;
  vec3 floorColor=mix(vec3(.105,.113,.117),vec3(.182,.203,.197),.16+dotMask*.23);
  floorColor*=1.-shadow*.81;
  float alpha=ambient+.63*shadow+.20*dotMask;
  if(uProof>.001){
    vec2 rake=studioRakes(pos,max(.018,w));
    floorColor+=uProof*(rake.x*vec3(.22,.196,.175)+rake.y*vec3(.13,.15,.19));
    alpha+=uProof*max(rake.x,rake.y)*.24;
  }
  alpha=fade*min(alpha,1.);
  color=vec4(throughMist(floorColor*alpha,fog),alpha*(1.-fog.a)+fog.a);
}
`;

export const glowVertex = `#version 300 es
precision highp float;
uniform mat4 uCamera;
uniform vec4 uFault[3];
uniform vec3 uRight,uUp,uEye;
out vec2 uv;
flat out float flux;
const vec2 verts[4]=vec2[4](vec2(-1.,-1.),vec2(1.,-1.),vec2(-1.,1.),vec2(1.,1.));
void main(){uv=verts[gl_VertexID];vec4 lamp=uFault[gl_InstanceID];flux=lamp.w;
gl_Position=uCamera*vec4(lamp.xyz+.027*uEye+.42*(uRight*uv.x+uUp*uv.y),1.);}
`;
export const glowFragment = `#version 300 es
precision mediump float;
in vec2 uv;
flat in float flux;
out vec4 color;
void main(){float r=dot(uv,uv);float w=flux*.23*max(0.,exp(-8.*r)-.001);
color=vec4(vec3(1.,.145,.055)*w,w);}
`;
