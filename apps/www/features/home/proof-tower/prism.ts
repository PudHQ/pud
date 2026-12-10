import { prismLight, slitDispersion } from "./prism-light";

/** The optical set exists in world space. The two raked marks below the rear of
 * the block are shared by the physical floor and the transmitted rays. */
export const prismSet = `
float glassBand(float x,float halfWidth,float aa){
  // Box-filter the strip at the ray footprint. A subpixel light loses energy
  // with distance instead of sparkling as a rear edge moves across the screen.
  return max(0.,min(halfWidth,x+aa)-max(-halfWidth,x-aa))/(2.*aa);
}
vec2 studioRakes(vec2 floorXZ,float aa){
  float s=floorXZ.y+.31*floorXZ.x+3.6;
  float end=1.-smoothstep(3.25,5.,abs(floorXZ.x+.25));
  return vec2(glassBand(s,.084,aa),glassBand(s+.48,.035,aa))*end;
}
`;

export const prism = `
${prismSet}
${prismLight}
${slitDispersion}
uniform sampler2D uEngravings;
uniform float uGlassFront;
uniform mat4 uCamera;
uniform vec2 uAirSlit;

// White mask from a 512 × 128 cell in the two-column plate atlas. Spatial
// derivatives give the slopes of a milled pocket; they are not a printed decal.
vec3 glassCut(vec2 uv,vec3 halfSize,float label,bool spec,float bevel){
  vec3 mask=spec?vec3(0.,1.,0.):vec3(1.,0.,0.);
  const vec2 cell=vec2(512.,128.),sheet=vec2(1024.);
  vec2 face=uv*vec2(spec?halfSize.z:halfSize.x,halfSize.y);
  float usable=max(.1,halfSize.x-bevel-.045);
  float density=cell.x/(2.*usable);
  vec2 xy=vec2((face.x+usable)*density,cell.y*.5-(face.y-.08*halfSize.y)*density);
  vec2 ax=dFdx(xy),ay=dFdy(xy);
  float foot=max(length(ax),length(ay));
  if(any(lessThan(xy,vec2(1.)))||any(greaterThan(xy,cell-1.))||foot>23.)return vec3(0.);
  vec2 base=vec2(mod(label,2.),floor(label*.5))*cell;
  vec2 tex=(base+xy)/sheet;
  float stepPx=clamp(foot*.60,1.50,6.);
  float lod=min(1.,12./max(1.,foot));
  ax*=lod/sheet;ay*=lod/sheet;
  float m=dot(textureGrad(uEngravings,tex,ax,ay).rgb,mask);
  vec2 sx=vec2(stepPx,0.)/sheet,sy=sx.yx;
  float left=dot(textureGrad(uEngravings,tex-sx,ax,ay).rgb,mask);
  float right=dot(textureGrad(uEngravings,tex+sx,ax,ay).rgb,mask);
  float up=dot(textureGrad(uEngravings,tex-sy,ax,ay).rgb,mask);
  float down=dot(textureGrad(uEngravings,tex+sy,ax,ay).rgb,mask);
  // The cutter depth is .008 model units. At glancing angles the available
  // pixel footprint widens the two sides of the same groove together.
  // Average a little of the tool's footprint into the bed. The walls still
  // use the opposed samples, so a hairline keeps its direction as it moves.
  float bed=mix(m,.25*(left+right+up+down),.16);
  return vec3(bed,vec2(right-left,up-down)*(.008*density/(2.*stepPx)))*
    (1.-smoothstep(12.,23.,foot));
}

// Analytic studio cards use linear radiance. A bright card reflected in a
// polished air/glass surface contributes just its Fresnel fraction.
vec3 opticalSet(vec3 start,vec3 d,float aa){
  // The stack can extend past the shot. Keep off-camera tips inside the
  // studio while the visible cubes continue passing the same light cards.
  start.y=max(.002,start.y);
  float studioHeight=max(3.2,.60*start.y+.85);
  vec3 room=vec3(4.9,studioHeight,5.2),origin=vec3(0.,studioHeight,0.);
  vec3 p=start-origin;
  vec3 inv=(step(vec3(0.),d)*2.-1.)/max(abs(d),vec3(.0001));
  vec3 hit=(sign(inv)*room-p)*inv;
  float dist=min(hit.x,min(hit.y,hit.z));
  vec3 q=p+d*dist;
  if(hit.y<=min(hit.x,hit.z) && d.y<0.){
    vec2 f=q.xz;
    vec2 rake=studioRakes(f,max(.022,aa));
    // Satin stage, with a soft reflection of the vertical light strips.
    vec3 c=mix(vec3(.012,.014,.017),vec3(.038,.040,.047),smoothstep(1.4,5.,length(f)));
    c+=vec3(.052,.047,.042)*(1.-smoothstep(0.,2.1,abs(f.y+.40*f.x-1.75)));
    c+=rake.x*vec3(.49,.41,.34)+rake.y*vec3(.38,.47,.58);
    return c;
  }
  bool side=hit.x<min(hit.y,hit.z),lid=hit.y<min(hit.x,hit.z);
  vec2 uv=lid?q.xz:(side?vec2(q.z,q.y):q.xy);
  float k=uv.x+uv.y*(lid?-.44:.43);
  float mask=1.-smoothstep(2.7,3.6,abs(uv.y));
  float key=glassBand(k+(side?.86:.35),.90,max(.31,aa))*mask;
  float neg=glassBand(k+2.05,.23,max(.055,aa));
  float strip=glassBand(k-2.40,.20,max(.065,aa))*mask;
  float fine=glassBand(k-2.82,.045,max(.032,aa))*mask;
  float horizon=1.-smoothstep(.05,.70,abs(q.y+1.15));
  vec3 hi=side?(d.x>0.?vec3(1.,.79,.66):vec3(.72,.83,1.)):
    (lid?vec3(.99,.94,.84):vec3(.92,.86,1.));
  vec3 fill=mix(vec3(.028,.032,.039),vec3(.095,.092,.10),smoothstep(-2.6,2.8,q.y));
  fill*=1.-.7*neg;
  // The collimator lights a narrow aperture on the visible front face.
  vec2 portXY=vec2(q.x-(.37+(q.z-blankHalf)*incidentLight.x/incidentLight.z),q.y+origin.y-slitHeight);
  float port=!side && !lid && d.z>0.?glassBand(portXY.x,.105,max(.030,aa))*glassBand(portXY.y,seam,max(.022,aa)):0.;
  return fill+vec3(1.65)*port+vec3(.082,.076,.085)*horizon+hi*key*1.70+
    (side?vec3(.95,.72,.78):vec3(.71,.84,1.))*strip*2.60+vec3(2.98,3.11,3.18)*fine;
}

float glassFresnel(float cosTheta,float ior){
  float f=(ior-1.)/(ior+1.); f*=f;
  float t=1.-clamp(cosTheta,0.,1.);float t2=t*t;
  return f+(1.-f)*t2*t2*t;
}

// Exit from an interior ray. Intersect the outer slab, then solve the small
// cylindrical/spherical bevel there. The rear bevel is visible through the front.
void glassExit(vec3 p,vec3 d,vec3 b,float r,out vec3 h,out vec3 n){
  vec3 s=step(vec3(0.),d)*2.-1.;
  vec3 t=(s*b-p)*s/max(abs(d),vec3(.00001));
  h=p+d*max(.00005,min(t.x,min(t.y,t.z)));
  // Most rays land on the flat. Only a hit within the narrow radius of two
  // planes needs the cylinder or sphere intersection.
  vec3 g=b-abs(h);
  if(max(min(g.x,g.y),min(max(g.x,g.y),g.z))>=r){
    n=t.x<=min(t.y,t.z)?vec3(s.x,0.,0.):(t.y<=t.z?vec3(0.,s.y,0.):vec3(0.,0.,s.z));
    return;
  }
  vec3 nearest=clamp(h,-b+r,b-r), c=h-nearest;
  vec3 live=step(vec3(.00001),abs(c)), v=d*live;
  float a=max(.000001,dot(v,v)),bd=dot(c,v);
  float dt=(-bd+sqrt(max(0.,bd*bd-a*(dot(c,c)-r*r))))/a;
  h+=d*clamp(dt,-2.*r,0.);
  vec3 outward=h-clamp(h,-b+r,b-r);
  n=outward*inversesqrt(max(.00000001,dot(outward,outward)));
}

// Closest finite distance between an actual refracted sightline and a section
// of illuminated glass. The interval ends at the next material boundary.
vec2 rayFootprint(vec3 origin,vec3 d,float viewLength,vec3 a,vec3 b){
  vec3 v=b-a, w=origin-a;
  float vv=max(.000001,dot(v,v)),dv=dot(d,v),wv=dot(w,v),wd=dot(w,d);
  float t=clamp((wv-dv*wd)/max(.000001,vv-dv*dv),0.,1.);
  float eye=clamp(dv*t-wd,0.,viewLength);
  t=clamp((wv+eye*dv)/vv,0.,1.);
  vec3 gap=w+eye*d-t*v;
  return vec2(dot(gap,gap),t);
}
float volumeLight(vec3 e,vec3 d,float len,int id,float aa){
  float endY=e.y+d.y*len;
  if(min(e.y,endY)>slitHeight+.24 || max(e.y,endY)<slitHeight-.24)return 0.;
  vec3 a=benchPoint(entryAndTip[id].xy),b=benchPoint(entryAndTip[id].zw);
  vec3 c=benchPoint(reflectionEnd[id].xy);
  float width=.018+.44*min(aa,.065),w2=width*width;
  vec2 foot=rayFootprint(e,d,len,a,b);
  float rr=foot.x/w2;
  // The two edges of a collimated cone separate gradually through the glass.
  // Leave the common centre white. Colour lives in the thin, dim penumbra.
  vec3 side=cross(d,b-a);
  float across=dot(e-a,side)*inversesqrt(max(1e-6,dot(side,side)))/width;
  float spectral=1.-float(id%7)/3.;
  float fringe=.46*foot.y*smoothstep(.18,.95,rr)*clamp(across,-1.,1.)*spectral;
  float power=(2.42*exp(-rr)+.41*exp(-rr/6.))*(1.+fringe);
  // At the polished edge a small share returns into the solid. Its angular
  // spread and intensity follow the same normal and Fresnel pair as the exit.
  float back=rayFootprint(e,d,len,b,c).x;
  float lengthGate=smoothstep(.015,.16,length(c-b));
  power+=lengthGate*reflectionEnd[id].z*(3.8*exp(-back/(1.9*w2))+.46*exp(-back/(12.*w2)));
  // Light caught in the lapped shoulder is local to the actual surface.
  vec3 closest=e+d*clamp(dot(b-e,d),0.,len)-b;
  power+=.43*exp(-dot(closest,closest)/.013);
  return power;
}

float throughGlass(vec3 p,vec3 inc,vec3 n,vec3 halfSize,float bevel,
  vec3 center,float ior,vec3 channel,float aa,int pathID,float illumination){
  vec3 d=refract(inc,n,1./ior),start=p-n*.0015;
  float frontCurve=1.-smoothstep(.93,.9997,max(abs(n.x),max(abs(n.y),abs(n.z))));
  float roughCone=min(.72,aa/max(.004,bevel));
  float cone=aa+frontCurve*roughCone;
  float light=0., weight=1.;
  for(int bounce=0;bounce<3;bounce++){
    vec3 h,w;
    glassExit(start,d,halfSize,bevel,h,w);
    float curve=1.-smoothstep(.93,.9997,max(abs(w.x),max(abs(w.y),abs(w.z))));
    cone=max(cone,aa+curve*roughCone);
    if(illumination>.001 && bounce<2){
      light+=weight*illumination*volumeLight(center+start,d,length(h-start),pathID,aa);
    }
    vec3 outside=refract(d,-w,ior);
    float transmit=dot(outside,outside)>.001?1.-glassFresnel(dot(w,outside),ior):0.;
    if(transmit>.001){
      float environment=dot(opticalSet(center+h,outside,cone),channel);
      if(bounce==0 && uAirSlit.x>.001 && abs(center.y+h.y-slitHeight)<.65){
        vec3 port=benchPoint(vec2(uAirSlit.y,blankHalf));
        vec3 a=emitterEdge(uCamera,port),z=atStation(port,incidentLight,screenPlane);
        // A real air gap transmits the unsplit source. Seen through a neighbouring
        // blank, trace its visibility only until the next air/glass interface.
        float walk=abs(w.y)>.9?glassGap/max(.0001,abs(outside.y)):4.;
        float d2=rayFootprint(center+h,outside,walk,a,z).x;
        float w2=pow(.016+aa*.48,2.);
        environment+=uAirSlit.x*(2.25*exp(-d2/w2)+.24*exp(-d2/(5.*w2)))*
          smoothstep(slitHeight-seam,slitHeight+seam,uGlassFront);
      }
      light+=weight*transmit*environment;
    }
    weight*=1.-transmit;
    if(weight<.035)break;
    start=h-w*.0012; d=reflect(d,w);
    if(bounce==2)light+=weight*dot(opticalSet(center+h,d,cone),channel)*.72;
  }
  return light;
}

vec3 opticalGlass(vec3 unit,vec3 halfSize,vec3 world,vec3 polish,vec3 V,
    vec3 cutting,vec3 tangent,vec3 stock,float bevel,float serial){
  // Each course is axis-aligned. The camera moves relative to the stack.
  vec3 p=unit*halfSize,center=world-p;
  vec3 N=normalize(polish);
  vec3 slopeNormal=tangent*cutting.y+vec3(0.,cutting.z,0.);
  vec3 worldCut=normalize(N+slopeNormal);
  vec3 transmissionNormal=normalize(N+.19*slopeNormal);
  p-=N*(cutting.x*.008);
  float aa=clamp(.6*length(fwidth(p)),.012,.055);
  float illumination=slitFraction(center.y,halfSize.y)*smoothstep(slitHeight-seam,slitHeight+seam,uGlassFront);
  // A milled pocket scatters the narrowly collimated source. The broad
  // studio fill and the cut walls keep lighting the inscription independently.
  illumination*=1.-.90*smoothstep(.045,.82,cutting.x);
  vec3 T;
  T.r=throughGlass(p,-V,transmissionNormal,halfSize,bevel,center,stock.r,vec3(1.,0.,0.),aa,lightID(serial,6),illumination);
  T.g=throughGlass(p,-V,transmissionNormal,halfSize,bevel,center,stock.g,vec3(0.,1.,0.),aa,lightID(serial,3),illumination);
  T.b=throughGlass(p,-V,transmissionNormal,halfSize,bevel,center,stock.b,vec3(0.,0.,1.),aa,lightID(serial,0),illumination);
  float fresnel=glassFresnel(dot(worldCut,V),stock.g);
  float curve=1.-smoothstep(.93,.9997,max(abs(N.x),max(abs(N.y),abs(N.z))));
  vec3 mirror=opticalSet(world,reflect(-V,worldCut),aa+curve*min(.72,aa/max(.004,bevel)));
  // Untinted, uncoated glass. The only colours come from the three rays
  // crossing a light boundary at slightly different angles.
  vec3 radiance=mix(T,mirror,fresnel);
  if(cutting.x>0.001 || dot(cutting.yz,cutting.yz)>.0001){
    const vec3 key=vec3(-.48,.78,.40);
    // The frosted floor takes broad, diffuse light. A small transmission
    // lobe lets a rear bevel pass beneath a letter without erasing its stroke.
    float diffuse=max(dot(worldCut,key),0.);
    vec3 bed=vec3(.96,.975,1.)*(.40+.23*diffuse)+.12*min(radiance,vec3(1.));
    radiance=mix(radiance,bed,.81*cutting.x);
    float slope=clamp(dot(worldCut-N,normalize(key+.44*V))*3.6,-1.,1.);
    float wall=smoothstep(.024,.34,length(cutting.yz));
    radiance*=1.-.66*wall*max(-slope,0.);
    radiance+=wall*max(slope,0.)*(vec3(.17,.18,.19)+.035*min(mirror,vec3(1.)));
  }
  // Only the very foot of each cube picks up contact from its neighbour.
  radiance*=.965+.035*smoothstep(0.,.030,(unit.y+1.)*halfSize.y);
  // Ten percent more scene-linear exposure in the highlights. A white point
  // at 3.25 lets a polished reflection reach display white on an SDR canvas.
  // Leave the dark glass and the frosted inscription on the previous curve.
  vec3 hot=smoothstep(vec3(.90),vec3(2.45),radiance);
  radiance*=vec3(1.)+.10*hot;
  vec3 mapped=radiance/(.91+radiance)*(vec3(1.)+hot*radiance/(3.25*3.25));
  return pow(min(mapped,vec3(1.)),vec3(.4545));
}
`;
