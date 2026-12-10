// One local clock per cartridge. The failed input is captured at the leading
// edge of its electrical warning, before the socket releases the case.
export const sampleCount = 32;
export const redHold = .30;
const warningFlashes = .222;
export const faultWarning = warningFlashes + redHold;
export function sampleRegister(serial: number, time: number, releaseAt?: number) {
  const hz = 17 + ((serial >>> 9) & 7), phase = (serial & 1023)/32;
  const latch = releaseAt === undefined ? Infinity : releaseAt-faultWarning;
  // The faulting sample arrives on a scan edge. Its predecessor is never
  // exposed as the fault, even when a render frame straddles that edge.
  const step = Number.isFinite(latch)
    ? Math.floor(latch*hz+phase) + Math.min(0,Math.floor((time-latch)*hz))
    : Math.floor(time*hz+phase);
  const frame = (step * (1+2*((serial >>> 17)&3)) + (serial >>> 23)) & (sampleCount-1);
  return (frame+.5)/sampleCount;
}
const ramp = (lo:number,hi:number,x:number) => {
  const u=Math.max(0,Math.min(1,(x-lo)/(hi-lo)));
  return u*u*(3-2*u);
};
export function failureHeat(age:number) {
  if(age < -faultWarning) return 0;
  const warning=age+redHold;
  return (.080 + .160*ramp(-warningFlashes,-.118,warning) + .76*ramp(-.092,0,warning))*
    (1-ramp(.90,1.84,age));
}
// One red drive supplies the matrix, both pilot lenses and their spill light.
const edges = [.055,.081,.157,.236,.238,.272,.39,.50,.58,.64] as const;
export function faultPower(h:number) {
  const [a,b,c,d,e,f,g,i,j,k]=edges;
  return Math.max(ramp(a,b,h)*(1-ramp(c,d,h)),ramp(e,f,h)*(1-ramp(g,i,h)),ramp(j,k,h));
}
export const faultDriveGLSL = `float faultPower(float h){
  return max(max(smoothstep(${edges[0]},${edges[1]},h)*(1.-smoothstep(${edges[2]},${edges[3]},h)),
    smoothstep(${edges[4]},${edges[5]},h)*(1.-smoothstep(${edges[6]},${edges[7]},h))),
    smoothstep(${edges[8]},${edges[9]},h));}`;
