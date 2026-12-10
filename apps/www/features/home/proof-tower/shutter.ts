import { lowHaze, rackMist } from "./air";
import { panelLight } from "./display";
import { faultDriveGLSL } from "./register";
import { legendAtlas } from "./legends";
import { instanceWidth, maxInstances } from "./model";
import { cartridgeStocks, inkChannels } from "./stock";

// Accumulate a long exposure in object space. Both rails and the glass stay sharp.
export const shutterSeconds = .168;
export const shutterTaps = 32;
const taps = shutterTaps, slots = Math.ceil(shutterSeconds * 120) + 3;
const labels = 256, poseWidth = 10;
const tau = 2 * Math.PI;

export function createShutter(clock = () => performance.now() / 1000) {
  const poses = new Float32Array(slots * maxInstances * poseWidth);
  const lookup = new Uint8Array(slots * labels); // One-based instance index, zero = absent.
  const times = new Float64Array(slots);
  const seen = new Float64Array(labels);
  const previous = new Float32Array(labels * 3);
  const departingSince = new Float64Array(labels).fill(Infinity);
  const left = new Int8Array(taps), right = new Int8Array(taps);
  const fraction = new Float32Array(taps);
  const ages = new Float64Array(taps), weights = new Float32Array(taps);
  const trails = new Float32Array(taps * maxInstances * instanceWidth);
  const headFade = new Float32Array(maxInstances);
  const sorted = new Float32Array(maxInstances * instanceWidth);
  const heads = new Float32Array(maxInstances * (instanceWidth + 1));
  for (let tap = 0; tap < taps; tap++) {
    const fresh = (tap + .5) / taps;
    ages[tap] = shutterSeconds * (1 - fresh);
    // Optical density per slice. The oldest edge dissolves smoothly, while
    // the middle of the sweep still carries the shell, label stock and red die.
    const open = Math.min(1, fresh / .20);
    weights[tap] = -Math.expm1(-(1.4 + 2.4 * fresh) * open / taps);
  }
  let head = -1, filled = 0, frame = 0, last = NaN, lastWall = NaN;

  function prepareTaps(time: number) {
    let a = (head + slots + 1 - filled) % slots;
    for (let tap = 0; tap < taps; tap++) {
      const when = time - ages[tap];
      if (when < times[a]) { left[tap] = -1; continue; }
      let b = (a + 1) % slots;
      while (a !== head && times[b] <= when) { a = b; b = (a + 1) % slots; }
      left[tap] = a;
      right[tap] = a === head ? -1 : b; // The live pose closes an unarchived interval.
      fraction[tap] = (when - times[a]) / ((a === head ? time : times[b]) - times[a]);
    }
  }

  function sample(data: Float32Array, count: number, time: number, proof: number) {
    const wall = clock(), dt = time - last;
    // The scene clock pauses offscreen. A stalled wall clock invalidates the
    // exposure even when simulation time resumes one normal frame later.
    const continuous = dt > 0 && dt < .10 && wall - lastWall < .14;
    last = time; lastWall = wall; frame++;
    headFade.fill(0, 0, count);
    if (!continuous || proof > 0) filled = 0;
    if (proof > 0) return 0;

    const archive = filled === 0 || time - times[head] >= 1 / 120 - 1e-7;
    if (archive) {
      head = (head + 1) % slots;
      filled = Math.min(slots, filled + 1);
      times[head] = time;
      lookup.fill(0, head * labels, (head + 1) * labels);
    }
    prepareTaps(time);
    let end = 0;
    for (let n = 0; n < count; n++) {
      const i = n * instanceWidth, id = data[i + 9];
      if (data[i + 10] > 2) continue;
      const p = id * 3;
      const dx = data[i] - previous[p], dy = data[i + 1] - previous[p + 1], dz = data[i + 2] - previous[p + 2];
      const travel = dx * dx + dy * dy + dz * dz;
      // The case can chatter sideways in its locked pocket for 300 ms.
      // Only forward rail travel opens the shutter.
      const axial=data[i+10]<1?dx:dz;
      const fast = Math.abs(axial)>2.8*dt && travel < (36 * dt) ** 2;
      const departing = continuous && seen[id] === frame - 1 && data[i + 11] > .22 && fast;
      seen[id] = frame;
      previous[p] = data[i]; previous[p + 1] = data[i + 1]; previous[p + 2] = data[i + 2];
      // Keep the last registered pose even before release. It is the start of
      // the first exposed interval, never an extra cartridge in the socket.
      if (archive) {
        lookup[head * labels + id] = n + 1;
        const at = (head * maxInstances + n) * poseWidth;
        for (let k = 0; k < 9; k++) poses[at + k] = data[i + k];
        poses[at + 9] = data[i + 11];
      }
      if (!departing) { departingSince[id] = Infinity; continue; }
      if (departingSince[id] === Infinity) departingSince[id] = time - dt;
      const gain = Math.min(1, Math.abs(axial) / (15 * dt));
      let density = 0;
      for (let tap = 0; tap < taps; tap++) {
        const a = left[tap], b = right[tap];
        if (a < 0 || time - ages[tap] < departingSince[id]) continue;
        const ai = lookup[a * labels + id] - 1;
        const bi = b < 0 ? n : lookup[b * labels + id] - 1;
        if (ai < 0 || bi < 0) continue;
        const from = (a * maxInstances + ai) * poseWidth;
        const target = b < 0 ? data : poses;
        const to = b < 0 ? i : (b * maxInstances + bi) * poseWidth;
        const t = fraction[tap];
        for (let k = 0; k < 9; k++) {
          let delta = target[to + k] - poses[from + k];
          if (k >= 6 && Math.abs(delta) > Math.PI) delta -= tau * Math.round(delta / tau);
          trails[end + k] = poses[from + k] + t * delta;
        }
        trails[end + 9] = id;
        trails[end + 10] = weights[tap] * gain;
        density += trails[end + 10];
        trails[end + 11] = poses[from + 9] + t * (target[to + (b < 0 ? 11 : 9)] - poses[from + 9]);
        end += instanceWidth;
      }
      // As the shutter fills, let the earlier samples show through the live
      // pose. An opaque nose otherwise hides almost the entire LED streak.
      headFade[n] = .60 * -Math.expm1(-1.5 * density);
    }
    return end / instanceWidth;
  }
  // The shadow pass keeps every case. The beauty pass draws the rack and
  // stationary cases first, then the exposed poses, then the detailed live ends.
  function partition(data: Float32Array, count: number, eye?: readonly number[]) {
    let solid = 0, moving = 0;
    for (let n = 0; n < count; n++) {
      const i = n * instanceWidth;
      if (headFade[n] > 0) {
        const stride = instanceWidth + 1;
        let j = moving++ * stride;
        if (eye) {
          // Two outlets may fire together. Composite the farther head first
          // if their projected paths briefly overlap.
          const z = data[i]*eye[0] + data[i+1]*eye[1] + data[i+2]*eye[2];
          while (j >= stride) {
            const old = j - stride;
            if (heads[old]*eye[0]+heads[old+1]*eye[1]+heads[old+2]*eye[2] <= z) break;
            heads.copyWithin(j, old, j);
            j = old;
          }
        }
        for (let k = 0; k < instanceWidth; k++) heads[j + k] = data[i + k];
        heads[j + instanceWidth] = headFade[n];
      } else {
        const j = solid++ * instanceWidth;
        for (let k = 0; k < instanceWidth; k++) sorted[j + k] = data[i + k];
      }
    }
    for (let n = 0; n < moving; n++) {
      for (let k = 0; k < instanceWidth; k++) sorted[(solid + n)*instanceWidth+k] = heads[n*(instanceWidth+1)+k];
    }
    return solid;
  }
  return { sample, partition, trails, sorted, heads };
}

const a = legendAtlas;
const paper = cartridgeStocks.map(stock => `vec3(${inkChannels(stock.face).map(v => (v / 255).toFixed(5)).join(",")})`).join(",");

// A shutter sample carries only low spatial frequencies. Printed ink and the
// red pilot contribute to the exposure without a row of sharp outlines.
export const shutterFragment = `#version 300 es
precision highp float;
in vec3 vNormal,vLocal,vWorld;
flat in vec3 vBlockHalf,vInfo;
flat in int vFace;
uniform sampler2D uAtlas;
uniform vec3 uEye;
${lowHaze}
${rackMist}
${faultDriveGLSL}
${panelLight}
out vec4 color;
const vec3 stocks[${cartridgeStocks.length}]=vec3[${cartridgeStocks.length}](${paper});
void main(){
  vec3 p=vLocal*vBlockHalf, n=normalize(vNormal);
  float light=max(dot(n,vec3(-.54,.86,.44)),0.);
  vec3 c=vec3(.52,.53,.525)*(.65+.39*light);
  // A broad studio reflection survives the exposure; tiny mould marks do not.
  c+=vec3(.145,.142,.133)*smoothstep(.52,.97,n.y-.24*n.x);
  bool side=vFace==0||vFace==2, end=vFace==1||vFace==3;
  vec2 h=side?vBlockHalf.xy:end?vBlockHalf.zy:vBlockHalf.xz;
  vec2 uv=side?vec2(vFace==0?p.x:-p.x,p.y):end?vec2(p.z,p.y):p.xz;
  vec2 edge=h-abs(uv);
  float feather=.30+.70*smoothstep(0.,.086,min(edge.x,edge.y));
  // Level-of-detail filtering integrates lettering and illustration within
  // each exposure interval. Subpixel details belong to the live cartridge.
  if(side){
    const vec2 tile=vec2(${a.tileWidth}.,${a.tileHeight}.), sheet=tile*vec2(${a.columns}.,${a.rows}.);
    float id=vInfo.x;
    vec2 cell=vec2(mod(id,${a.columns}.),floor(id/${a.columns}.))*tile;
    vec2 meta=floor(texelFetch(uAtlas,ivec2(cell),0).gb*255.+.5);
    float x=uv.x+h.x-${a.leftInset}, width=(meta.x+${2*a.guard}.)/${a.texelsPerUnit}.;
      float sticker=smoothstep(-.035,.045,min(min(x,width-x),.115-abs(uv.y)));
      vec2 xy=vec2(x*${a.texelsPerUnit}.,tile.y*.5-uv.y*${a.texelsPerUnit}.);
      float ink=textureLod(uAtlas,(cell+clamp(xy,vec2(2.),tile-2.))/sheet,3.75).r;
      vec3 textInk=meta.y<2.?vec3(.96,.94,.87):vec3(.096,.075,.09);
      c=mix(c,mix(stocks[int(meta.y)],textInk,ink*.73)*(.85+.17*light),sticker);
  } else if(vFace==4){
    // The exposure integrates over moving dots; retain the lens footprint
    // and its low-frequency luminance from the sampled time.
    vec2 margin=vec2(1.029,.331)-abs(p.xz+vec2(.150,0.));
    float lit=smoothstep(-.026,.052,min(margin.x,margin.y));
    float fault=smoothstep(.050,.077,vInfo.z), flux=faultPower(vInfo.z);
    c=mix(c,mix(panelBase(fault,flux,.88),panelInk(fault,flux),.13),lit);
  }
  float alpha=vInfo.y*feather;
  if(side || vFace==1){
    vec2 lens=side?uv+vec2(h.x-.162,0.):uv;
    float r2=dot(lens,lens), flux=faultPower(vInfo.z);
    float bloom=exp(-r2*(side?94.:48.)), die=exp(-r2*(side?815.:480.));
    c+=(vec3(2.9,.13,.035)*bloom+vec3(3.0,1.23,.48)*die)*flux;
  }
  c=throughMist(stageAir(c,vWorld,uEye),mistAt(vWorld,uEye));
  color=vec4(c*alpha,alpha);
}`;
