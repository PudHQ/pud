/** A test cartridge is one satin ABS tool with a snap-on lower shell. The
 * flutes, case joint and lamp all use the part's physical scale. */
export const cartridge = `
float moldingNoise(vec2 cell) {
  vec3 n=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  n+=dot(n,n.yzx+19.19); return fract((n.x+n.y)*n.z);
}

float moldingGrain(vec2 p) {
  vec2 f=p*41.;
  float footprint=max(fwidth(f.x),fwidth(f.y));
  if(footprint>=.73)return 0.;
  vec2 a=fract(f), i=floor(f);
  a=a*a*(3.-2.*a);
  float signal=mix(mix(moldingNoise(i),moldingNoise(i+vec2(1,0)),a.x),
    mix(moldingNoise(i+vec2(0,1)),moldingNoise(i+vec2(1)),a.x),a.y)-.5;
  return .012*signal*(1.-smoothstep(.26,.73,footprint));
}

vec3 cartridgeResin(vec3 pos,vec3 halfSize,vec3 world,vec3 N,vec3 V,int face,float flatness,float visibility) {
  // A finite softbox gives even the flat shell a gentle falloff as it passes
  // underneath. Grazing reflections concentrate on the tool-polished bevel.
  vec3 key=normalize(vec3(-4.7,7.8,5.7)-world);
  vec3 R=reflect(-V,N);
  float nv=clamp(dot(N,V),0.,1.), fresnel=.041+.65*pow(1.-nv,5.);
  float bevel=1.-flatness;
  float panel=R.x+.13*R.y+.52-.037*world.x+.045*(world.y-2.4)+.018*world.z;
  float broad=1.-smoothstep(.06,.65,abs(panel));
  float strip=exp(-sq((panel-.25)*6.8));
  float edge=exp(-sq((R.x-.31*R.y+.71+.021*world.z)*22.));
  float overhead=.61+.35*max(0.,dot(N,key))+.09*max(0.,N.y);
  vec3 absColor=vec3(.518,.530,.526)*overhead*(.76+.24*visibility);
  vec3 polish=vec3(.99,.98,.945)*(fresnel*(.18+.91*broad+.82*strip)+bevel*(.028+.086*broad+.17*edge));
  vec2 plane=face==0||face==2?pos.xy:face==1||face==3?pos.zy:pos.xz;
  vec3 C=absColor+polish+moldingGrain(plane);

  if(face==0 || face==2 || face==4 || face==5) {
    // The rear connector has its own stepped collar. It returns across the
    // tool at exactly the same height on the lid, flanks and underside.
    float tail=halfSize.x+pos.x;
    float aa=clamp(.6*fwidth(tail),.001,.028);
    float collar=1.-smoothstep(.130-aa,.145+aa,tail);
    float joint=1.-smoothstep(.002,.009+aa,abs(tail-.146));
    float catchLight=1.-smoothstep(.003,.013+aa,abs(tail-.164));
    C*=1.-.073*collar-.21*joint;
    C+=vec3(.054,.053,.050)*catchLight*(.48+.52*visibility);
  }
  if(face<4) {
    // The two moldings meet a short distance above the underside. The low
    // return catches light only on the lower lip, including at the corners.
    float base=pos.y+halfSize.y, aa=clamp(.52*fwidth(base),.001,.037);
    float join=1.-smoothstep(.003,.007+aa,abs(base-.075));
    float lip=1.-smoothstep(.002,.006+aa,abs(base-.063));
    float full=smoothstep(.09,.17,halfSize.y);
    C*=1.-full*(.086*(1.-smoothstep(.052,.075,base))+.22*join);
    C+=full*.033*lip;
  }
  if(face==4) {
    // Three radiused die flutes at the extraction end. Sloping shoulders
    // supply their highlights and shadows from the same key as the case.
    float lead=halfSize.x-pos.x-.36;
    float x=lead-.111*clamp(floor(lead/.111+.5),-1.,1.);
    float end=max(abs(pos.z)-.226,0.);
    float d=length(vec2(x,end)), aa=clamp(.5*max(fwidth(pos.x),fwidth(pos.z)),.001,.03);
    float groove=1.-smoothstep(.013-aa,.039+aa,d);
    float depth=-.019*groove;
    vec3 wx=dFdx(world), wy=dFdy(world), vx=cross(wy,N), vy=cross(N,wx);
    float det=dot(wx,vx);
    vec3 perturb=(vx*dFdx(depth)+vy*dFdy(depth))*sign(det)/max(.0000001,abs(det));
    vec3 cut=normalize(N-perturb);
    float slope=dot(cut,key)-dot(N,key);
    float fade=1.-smoothstep(.027,.06,aa);
    C+=fade*flatness*(.30*slope-.070*groove);
  }
  return C;
}

// A keyed connector on the rear wall. The sides of the recessed mouth catch
// light separately from its deep return and the exposed ends of the contacts.
vec3 cartridgeConnector(vec3 C,vec2 p,float aa,float nl,float spec,float vis) {
  vec2 q=p-vec2(0.,-.011);
  float aperture=box(q,vec2(.332,.080),.035);
  float trim=inside(aperture-.021,aa), hole=inside(aperture,aa);
  float lower=1.-smoothstep(-.050,.051,q.y-.085*q.x);
  C=mix(C,vec3(.158,.164,.164)+.21*lower,trim);
  C=mix(C,vec3(.054,.060,.062)+.039*lower,hole);
  float socket=inside(box(q-vec2(0.,-.012),vec2(.308,.048),.018),aa);
  C=mix(C,vec3(.040,.046,.046),socket);
  float n=floor(q.x/.080+.5);
  vec2 local=vec2(q.x-n*.080,q.y+.023);
  float pad=inside(box(local,vec2(.022,.023),.005),aa)*socket;
  vec3 bronze=mix(vec3(.272,.180,.092),vec3(.750,.592,.352),.27+.39*nl+.28*spec);
  bronze+=vec3(.145,.130,.103)*(1.-smoothstep(.001,.012+aa,abs(local.y+.013)));
  C=mix(C,bronze*(.70+.30*vis),pad);
  // A molded polarizing key interrupts the row of contacts, physically
  // joining the top lip of the socket. It stays with the shell as it turns.
  float key=inside(box(q-vec2(-.080,.034),vec2(.026,.057),.007),aa)*hole;
  return mix(C,vec3(.174,.181,.178)*(.78+.22*nl),key);
}

// A ray through the raised round lens has a quadratic solution. The smaller
// square light pipe is a fourth-power superellipsoid. Both return the actual
// surface point and normal so its refracted die and glint have different motion.
float cartridgeCover(vec2 q,vec3 eye,vec3 axes,bool square,float aa,out vec3 hit,out vec3 normal) {
  vec3 o=vec3(q,0.)/axes,d=normalize(eye/axes),h;
  float v=clamp(-dot(o,d),0.,4.);
  float blur=clamp(aa/min(axes.x,axes.y),.012,.45), silhouette;
  if(square) {
    // Find the closest point in the fourth-power norm, then bisect the far
    // (visible) intersection, bounded by the cover's physical dimensions.
    for(int i=0;i<4;i++) {
      vec3 z=o+d*v, z2=z*z;
      v=clamp(v-dot(z2*z,d)/max(.00001,3.*dot(z2,d*d)),0.,4.);
    }
    vec3 z=o+d*v, z2=z*z;
    silhouette=sqrt(sqrt(dot(z2,z2)));
    vec3 wall=(vec3(1.)-o*sign(d))/max(abs(d),vec3(.00001));
    float lo=v, hi=max(v,min(wall.x,min(wall.y,wall.z)));
    for(int i=0;i<6;i++) {
      float m=(lo+hi)*.5;
      vec3 w=o+d*m; w*=w;
      if(dot(w,w)<1.)lo=m;else hi=m;
    }
    h=o+d*((lo+hi)*.5);
    normal=normalize(h*h*h/axes+vec3(0.,0.,.000001));
  } else {
    float od=dot(o,d);
    float dist2=max(0.,dot(o,o)-od*od);
    silhouette=sqrt(dist2);
    h=o+d*(-od+sqrt(max(0.,1.-dist2)));
    normal=normalize(h/axes+vec3(0.,0.,.000001));
  }
  hit=h*axes;
  return inside(silhouette-1.,blur)*smoothstep(-aa*.65,aa*.65,hit.z);
}
`;
