// The original studio atmosphere is also part of the glass exposure.
export const lowHaze = `
vec3 stageAir(vec3 radiance,vec3 world,vec3 eye){
  float height=exp(-.91*max(0.,world.y+.82));
  float path=clamp(3.55-dot(world.xz,eye.xz),.12,6.2);
  float transmission=exp(-.034*height*path);
  return mix(vec3(.365,.406,.455),radiance,transmission);
}`;

// Three slow, continuous offsets in world space; compute them once for all passes.
export function rackMistFrame(time: number, proof: number, out: Float32Array) {
  out[0] = Math.sin(time * .22 + .51);
  out[1] = Math.sin(time * .17 - .83);
  out[2] = Math.sin(time * .31 + 1.92);
  const fade = Math.max(0, Math.min(1, proof / .60));
  out[3] = 1 - fade * fade * (3 - 2 * fade);
}

export const rackMist = `
uniform vec4 uMist;
// Exact optical length from the visible surface towards the camera through a
// soft ellipsoid with density (1 - r²)². A rear socket sees more of the same
// volume than its lip. A ray that misses the bank contributes precisely zero.
float bankPath(vec3 p,vec3 v,vec3 inverseRadii){
  vec3 o=p*inverseRadii,d=v*inverseRadii;
  float invA=1./dot(d,d),mid=-dot(o,d)*invA;
  vec3 nearest=o+mid*d;
  float peak=1.-dot(nearest,nearest);
  if(peak<=0.)return 0.;
  float halfChord=sqrt(peak*invA);
  if(mid+halfChord<=0.)return 0.;
  float u=clamp(-mid/max(.00001,halfChord),-1.,1.),u2=u*u;
  return max(0.,peak*peak*halfChord*(.53333333-u*(1.+u2*(-.66666667+.2*u2))));
}
float mistNoise(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  vec4 h=fract((i.x+37.*i.y+vec4(0.,1.,37.,38.))*.1031);
  h=fract(h*(h+33.33)*(2.*h+13.17));
  return mix(mix(h.x,h.y,u.x),mix(h.z,h.w,u.x),u.y);
}
// Premultiplied in-scatter for the segment in front of a point. Floor and
// hardware evaluate the same camera ray; its density cannot jump at a cutout.
vec4 mistAt(vec3 world,vec3 eye){
  if(uMist.w<=0. || world.y>2.18 || world.x>4.5 || world.z>4.2)return vec4(0.);
  vec3 v=normalize(eye+.016*(vec3(0.,2.4,0.)-world));
  // Register the drifting structure to a horizontal plane, shared along the ray.
  vec2 footprint=world.xz+v.xz*((.58-world.y)/max(v.y,.16));
  if(dot(footprint,footprint)>41.)return vec4(0.);
  vec2 q=mat2(.84,-.54,.54,.84)*footprint;
  float eddy=mistNoise(q*vec2(.79,1.05)+vec2(-.54*uMist.x,.46*uMist.y));
  float fold=mistNoise(q*vec2(1.63,2.86)+vec2(1.6*eddy-.54*uMist.z,.62*uMist.x-eddy));
  // The variation stays broad. It lifts the crest and breaks up its edge,
  // while the denser body remains soft behind the lowest shelves.
  vec3 p=world; p.y-=.42*(eddy-.5)+.18*(fold-.5);
  float bed=bankPath(p-vec3(.12+.28*uMist.x,.10,.46+.23*uMist.y),v,vec3(.303,1.02,.372));
  float fore=bankPath(p-vec3(.74+.39*uMist.y,.45+.09*uMist.z,1.12+.23*uMist.x),v,vec3(.423,1.62,.61));
  float curl=bankPath(p-vec3(-.46+.33*uMist.z,.70+.12*uMist.x,-.16+.24*uMist.y),v,vec3(.46,.985,.60));
  float tau=(.56*bed+.69*fore+.50*curl)*(.57+.83*eddy+.34*fold)*uMist.w;
  float opacity=1.-exp(-tau);
  vec3 scatter=mix(vec3(.405,.453,.495),vec3(.575,.608,.635),.65*fold+.25*eddy);
  return vec4(scatter*opacity,opacity);
}
vec3 throughMist(vec3 rgb,vec4 mist){return rgb*(1.-mist.a)+mist.rgb;}
`;
