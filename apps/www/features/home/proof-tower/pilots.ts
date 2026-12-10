import { faultPower } from "./register";
import { instanceWidth } from "./model";

// Match the two warning pulses and the latched red die in the surface shader.
// Local +X is the nose in both rack orientations, including during flight.
export function writePilotLights(data: Float32Array, count: number, out: Float32Array) {
  out.fill(0);
  let used = 0;
  for (let i = 0; i < count * instanceWidth; i += instanceWidth) {
    const h = data[i + 11];
    if (h < .055 || data[i + 10] > 2) continue;
    const power = faultPower(h);
    if (power < .015) continue;
    let p = 0;
    while (p < used && out[4*p+3] >= power) p++;
    if (p === 3) continue;
    for (let j = Math.min(used,2); j > p; j--) out.copyWithin(j*4,(j-1)*4,j*4);
    const offset = p*4, nose = data[i+3]+.047, cy = Math.cos(data[i+7]);
    out[offset] = data[i] + nose*cy*Math.cos(data[i+8]);
    out[offset+1] = data[i+1] + nose*cy*Math.sin(data[i+8]);
    out[offset+2] = data[i+2] - nose*Math.sin(data[i+7]);
    out[offset+3] = power;
    used = Math.min(3,used+1);
  }
  return used;
}
