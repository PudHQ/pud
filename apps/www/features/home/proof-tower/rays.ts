import { prismLight, slit, slitDispersion } from "./prism-light";

// Give the expanding aperture a few sections near the crown. The real seven
// wavelength paths still set every edge. Everything, including bloom, is
// shaded in this instanced mesh with the scene's depth test.
const stations = [0, .105, .37, 1];
const spans = stations.length - 1, lowerSkirt = 1 + 6 * spans;
const contacts = lowerSkirt + 2 * spans, receiver = contacts + 2, clear = receiver + 6;
export const rayQuads = clear + 1;

export const rayVertex = `#version 300 es
precision highp float;
layout(location=3) in vec3 center;
layout(location=4) in vec3 b;
layout(location=6) in vec3 info;
uniform mat4 uCamera;
uniform float uProof,uGlassFront;
uniform vec2 uAirSlit;
uniform vec3 uEye,uRight,uUp;
out vec2 uv,spectrumCoord;
flat out float energy;
flat out int kind;
${prismLight}
${slitDispersion}
const vec2 quad[6]=vec2[6](vec2(0,0),vec2(1,0),vec2(1,1),vec2(0,0),vec2(1,1),vec2(0,1));
const float stations[${stations.length}]=float[${stations.length}](${stations.map(s=>s.toFixed(3)).join(",")});

vec3 spectralPath(int band,float progress){
  int id=lightID(info.z,band);
  vec3 a=benchPoint(entryAndTip[id].zw),d=vec3(beamDirections[id].z,0.,beamDirections[id].w);
  return mix(a,atStation(a,d,screenPlane),progress)+uUp*((float(band)/6.-.5)*.050);
}
vec2 ndc(vec3 p){vec4 clip=uCamera*vec4(p,1.);return clip.xy/clip.w;}
void main(){
  int patchID=gl_VertexID/6;
  kind=patchID==0?0:patchID<${lowerSkirt}?1:patchID<${contacts}?2:patchID<${receiver}?3:patchID<${clear}?4:5;
  uv=quad[gl_VertexID%6];spectrumCoord=vec2(0.,1.);energy=0.;
  if(kind==5){
    if(gl_InstanceID!=0 || uAirSlit.x<.0001){gl_Position=vec4(2,2,2,1);return;}
    vec3 aperture=benchPoint(vec2(uAirSlit.y,blankHalf));
    vec3 p=mix(emitterEdge(uCamera,aperture),atStation(aperture,incidentLight,screenPlane),uv.x);
    uv.x=dot(p,filmRight);
    p+=normalize(cross(incidentLight,normalize(uEye-p*.016)))*(uv.y*2.-1.)*.061;
    energy=uAirSlit.x*smoothstep(.05,.92,uProof)*smoothstep(slitHeight-seam,slitHeight+seam,uGlassFront);
    gl_Position=uCamera*vec4(p,1.);gl_Position.z=max(gl_Position.z,-.98*gl_Position.w);return;
  }
  float lit=slitFraction(center.y,b.y)*smoothstep(.025,.14,b.y);
  if(info.y<2. || lit<.0002){gl_Position=vec4(2,2,2,1);return;}
  int middle=lightID(info.z,3);
  vec3 entry=benchPoint(entryAndTip[middle].xy),root=benchPoint(entryAndTip[middle].zw);
  vec3 eye=normalize(uEye-root*.016),p;
  energy=lit*smoothstep(.05,.92,uProof);
  if(kind==0){
    p=mix(emitterEdge(uCamera,entry),entry,uv.x);
    p+=normalize(cross(incidentLight,eye))*((uv.y*2.-1.)*.061);
  }else if(kind==3){
    bool exitLight=patchID==${contacts+1};
    vec3 contact=exitLight?root:entry;
    uv=uv*2.-1.;
    p=contact+(uRight*uv.x+uUp*uv.y)*(exitLight?.255:.108)+eye*.008;
    energy*=exitLight?1.:.64;
  }else{
    bool skirt=kind==2, scrim=kind==4;
    int cell=skirt?patchID-${lowerSkirt}:patchID-1;
    int band=scrim?patchID-${receiver}:skirt?(cell<${spans}?0:6):cell/${spans};
    int segment=cell%${spans};
    float t=scrim?1.:mix(stations[segment],stations[segment+1],uv.x);
    vec3 lo=spectralPath(band,t);
    if(skirt){
      int index=lightID(info.z,band);
      vec3 d=vec3(beamDirections[index].z,0.,beamDirections[index].w);
      vec3 away=normalize(cross(d,eye));
      if(dot(away,uUp)<0.)away=-away;
      float extent=.105+.24*t;
      p=lo+away*(band==0?-1.:1.)*uv.y*extent;
      spectrumCoord=vec2(float(band),1.);
    }else{
      vec3 hi=spectralPath(band+1,t);
      p=mix(lo,hi,uv.y);
      // Interpolating the wavelength itself squeezes each hue against a
      // triangle edge near the apex. Carry its projected first moment and
      // divide by the local band width, as in projective texture mapping.
      float width=max(.000012,length(ndc(hi)-ndc(lo)));
      spectrumCoord=vec2((float(band)+uv.y)*width,width);
      if(scrim)p.z+=(uv.x*2.-1.)*.14;
    }
    if(!scrim)uv.x=t;
  }
  gl_Position=uCamera*vec4(p,1.);
  if(kind==1 || kind==4)spectrumCoord*=gl_Position.w; // the measured widths live on the film
  if(kind==0)gl_Position.z=max(gl_Position.z,-.98*gl_Position.w);
}`;

export const rayFragment = `#version 300 es
precision highp float;
in vec2 uv,spectrumCoord;flat in float energy;flat in int kind;
out vec4 color;

// Adjacent wavebands illuminate the same finite aperture. Their overlapping
// responses give a continuous colour derivative across every optical sample.
vec3 spectrum(float wavelength){
  vec3 a=vec3(wavelength)-vec3(0.,1.,2.),b=vec3(wavelength)-vec3(3.,4.,5.);
  a=exp(-1.18*a*a);b=exp(-1.18*b*b);
  float c=exp(-1.18*(wavelength-6.)*(wavelength-6.));
  vec3 rgb=a.x*vec3(.55,.22,1.)+a.y*vec3(.13,.41,1.)+a.z*vec3(.08,.91,1.)+
    b.x*vec3(.21,1.,.51)+b.y*vec3(1.,.99,.28)+b.z*vec3(1.,.52,.16)+c*vec3(1.,.20,.23);
  return rgb/(dot(a+b,vec3(1.))+c);
}
void main(){
  vec3 hue;float strength;
  if(kind==0 || kind==5){
    float y=abs(uv.y*2.-1.),q=y*y;
    float core=exp(-27.*q),shoulder=exp(-8.*q),bloom=exp(-3.*q)*(1.-smoothstep(.72,1.,y));
    hue=mix(vec3(.86,.92,1.),vec3(1.,.995,.985),core);
    // Hold the white input across the whole film; only the far receiver fades.
    float envelope=kind==5?1.-smoothstep(${(slit.screenPlane-1.25).toFixed(3)},${slit.screenPlane.toFixed(3)},uv.x):1.;
    strength=envelope*(.94*core+.19*shoulder+.13*bloom);
  }else if(kind==3){
    vec2 p=abs(mat2(.994,.11,-.11,.994)*uv);
    float q=dot(p,p);
    strength=(1.20*exp(-62.*q)+.43*exp(-12.*q)+.19*exp(-3.2*q)+.11*exp(-9.*p.x-38.*p.y))*
      (1.-smoothstep(.64,1.,q));
    hue=mix(vec3(.83,.91,1.),vec3(1.,.995,.98),exp(-7.*q));
  }else{
    float wave=clamp(spectrumCoord.x/spectrumCoord.y,0.,6.);
    vec3 spectral=spectrum(wave);
    // A broad, even exposure across the fan. There are no individual
    // filaments or dark troughs at the six internal boundaries.
    float center=1.-abs(wave/3.-1.);
    float shoulder=.57+.43*smoothstep(0.,.31,center);
    if(kind==4){
      hue=spectral;float q=uv.x*2.-1.;strength=.17*exp(-4.8*q*q)*shoulder;
    }else{
      float t=uv.x;
      float white=.04+.72*exp(-14.*t)+.24*exp(-4.8*t);
      hue=mix(spectral,vec3(1.,.995,.98),white);
      float reach=1.-smoothstep(.68,1.,t);
      strength=(1.10-.16*t)*shoulder*reach;
      if(kind==2){
        // Matched value and zero slope at the seam. The wider lobe is bloom
        // in air, drawn only beside the ray. No screen texture or blur pass.
        float q=uv.y*uv.y;
        strength*=(.64*exp(-16.*q)+.36*exp(-3.55*q))*(1.-smoothstep(.76,1.,uv.y));
      }
    }
  }
  float a=clamp(strength*energy,0.,1.);
  color=vec4(min(vec3(1.),hue*a),a);
}`;
