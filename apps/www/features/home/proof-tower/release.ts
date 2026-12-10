import { redHold } from "./register";

/** Finite compression spring, with Coulomb drag only while the case remains
 * in its guide. Distances and times use the tower's model units and seconds. */
export const flightLifetime = 2.65;
const byte=(n:number,s=0)=>((n>>>s)&255)/255;

export function springProfile(bits:number, home:number, length:number) {
  // A compact ejector is already wound when its latch opens. The case gets
  // the whole impulse in less than a 60 Hz frame. Loaded guide contacts then
  // scrub off speed over the remaining length of the body.
  const stroke=.110+.050*byte(bits,16);
  const drag=30+16*byte(bits,24), freeSpeed=13.6+1.40*byte(bits);
  // Even a banked rear corner has cleared the sheet before the case flies.
  const distance=1.62+Math.hypot(length,.170,.423)+.009-home;
  // Energy stored in the compressed spring pays for both final kinetic energy
  // and the work of friction all the way from the catch to the guide mouth.
  const omega=Math.sqrt(freeSpeed**2+2*drag*distance)/stroke;
  const amplitude=stroke-drag/(omega*omega);
  const springEnd=Math.acos(1-stroke/amplitude)/omega;
  const pushEndSpeed=amplitude*omega*Math.sin(omega*springEnd);
  const freeAt=springEnd+2*(distance-stroke)/(pushEndSpeed+freeSpeed);
  // The last pair of biased contacts release asymmetrically as the tail clears.
  // Resolve their final translational and angular impulse over a few milliseconds.
  const spin=8.40+2.6*byte(bits,24);
  const hand=(bits&0x1000)?1:-1;
  return { stroke,drag,freeSpeed,distance,omega,amplitude,springEnd,pushEndSpeed,freeAt,
    peakSpeed:amplitude*omega,home,length, lipTime:.006+.003*byte(bits,16),
    spin, bank:hand*(2.15+2.15*byte(bits,16)), sideSpeed:hand*(.28+.37*byte(bits,8)),
    // Most of the contact impulse is a couple. Its residual upward component
    // gives a small arc (roughly six degrees) above the straight extraction.
    liftSpeed:1.15+.77*byte(bits,24) };
}
export type SpringProfile=ReturnType<typeof springProfile>;
export function axialTravel(p:SpringProfile,t:number) {
  if(t<=0)return 0;
  if(t<=p.springEnd) return p.amplitude*(1-Math.cos(p.omega*t));
  if(t<p.freeAt){ const u=t-p.springEnd; return p.stroke+p.pushEndSpeed*u-.5*p.drag*u*u; }
  return p.distance+p.freeSpeed*(t-p.freeAt);
}
export function axialVelocity(p:SpringProfile,t:number) {
  if(t<=0)return 0;
  if(t<=p.springEnd)return p.amplitude*p.omega*Math.sin(p.omega*t);
  if(t<p.freeAt)return p.pushEndSpeed-p.drag*(t-p.springEnd);
  return p.freeSpeed;
}
// Four small contacts with the side of the locked socket, each with its own
// damped ring. The axial stop stays closed until t=0. Nothing draws an arm.
function tap(t:number) {
  if(t<=0||t>=.076)return 0;
  const tail=Math.max(0,(t-.052)/.024);
  return Math.sin(106*t)*Math.exp(-37*t)*(1-tail*tail*(3-2*tail));
}
export function latchRattle(t:number,bits:number) {
  if(t<=-redHold || t>=0)return 0;
  const u=t+redHold, tolerance=.009*byte(bits,16), side=(bits&0x1000)?1:-1;
  return side*1.42*(.92*tap(u-.006)-.76*tap(u-.079-tolerance)+
    tap(u-.151+tolerance)-.82*tap(u-.222-tolerance*.2));
}
/** Integral of a short smooth contact impulse. Constant velocity after release. */
export function lipImpulse(p:SpringProfile,t:number) {
  const dt=t-p.freeAt;
  if(dt<=0)return 0;
  if(dt>=p.lipTime)return dt-.5*p.lipTime;
  return .5*(dt-p.lipTime/Math.PI*Math.sin(Math.PI*dt/p.lipTime));
}
