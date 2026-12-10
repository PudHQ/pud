import { useId } from "react";

/* An orthographic section through the plastic. All rings share the same rounded
   cross outline, so their connecting faces remain watertight at the inner elbows. */
const corners = [[34,2],[66,2],[66,34],[98,34],[98,66],[66,66],[66,98],[34,98],[34,66],[2,66],[2,34],[34,34]];
const rim = corners.flatMap(([x,y],i) => {
  const prev = corners[(i+11)%12], next = corners[(i+1)%12];
  const dx = Math.sign(prev[0]-x)*2.3, dy = Math.sign(prev[1]-y)*2.3;
  const ex = Math.sign(next[0]-x)*2.3, ey = Math.sign(next[1]-y)*2.3;
  return [0,.5,1].map(t => [x+dx*(1-t)**2+ex*t*t,y+dy*(1-t)**2+ey*t*t]);
});
const project = ([x,y]: number[],s: number,z: number) => [50+(x-50)*s-z*.13,50+(y-50)*s-z*.51].map(v => +v.toFixed(2));
const outline = (points: number[][]) => points.map(p=>p.join(",")).join(" ");

function makeRocker(lowerRings: number[][], crownScale: string, crownHeight: number) {
  const rings = [...lowerRings, [Number(crownScale), crownHeight]].map(
    ([scale, height]) => rim.map(point => project(point, scale, height)),
  );
  const walls = rings.slice(1).flatMap((ring,k) => ring.map((p,i) => {
    const j=(i+1)%rim.length, dx=rim[j][0]-rim[i][0], dy=rim[j][1]-rim[i][1];
    const light=(-.76*dy+.65*dx)/Math.hypot(dx,dy);
    const value=Math.round([30,53,83][k]+[10,19,35][k]*light);
    return { points:outline([rings[k][i],rings[k][j],ring[j],p]), color:`rgb(${value},${value+1},${value+1})` };
  }));
  const [x,y] = project([50,50],1,crownHeight).map(v => +(v-50).toFixed(2));
  return { rings, walls, markings: `translate(${x} ${y}) translate(50 50) scale(${crownScale}) translate(-50 -50)` };
}
const dmgRocker = makeRocker([[.97,-3],[1,0],[.995,8]], ".946", 10.1);
// The stock CGB-001 has a broad face and a short skirt close to the shell.
const colorRocker = makeRocker([[.972,-1.5],[1,0],[.995,4.1]], ".959", 6);

export function DirectionalRocker({color}: {color: boolean}) {
  const id=useId().replace(/[^a-zA-Z0-9_-]/g,"");
  const paint=(name:string)=>`url(#${id}-${name})`;
  const { rings, walls, markings } = color ? colorRocker : dmgRocker;
  const cupRadius = color ? 9.65 : 8.8;
  return <svg aria-hidden="true" viewBox="0 0 100 100" width="100%" height="100%" overflow="visible">
    <defs>
      <linearGradient id={`${id}-top`} x2=".66" y2="1" gradientUnits="objectBoundingBox">
        <stop stopColor={color ? "#868783" : "#686c69"} /><stop offset=".43" stopColor={color ? "#666863" : "#474a47"} />
        <stop offset="1" stopColor={color ? "#50534f" : "#353834"} />
      </linearGradient>
      <radialGradient id={`${id}-cup`} cx=".69" cy=".82" r=".84">
        <stop stopColor="#8c8d85" /><stop offset=".42" stopColor="#53554f" /><stop offset="1" stopColor="#292b28" />
      </radialGradient>
    </defs>
    <polygon points={outline(rings[0])} fill="#252622"/>
    {walls.map((wall,i)=><polygon key={i} points={wall.points} fill={wall.color} stroke={wall.color} strokeWidth=".28" strokeLinejoin="round"/>)}
    <polygon points={outline(rings[3])} fill={paint("top")}/>
    <g transform={markings}>
      {[0,90,180,270].map(angle => <g key={angle} transform={`rotate(${angle} 50 50)`}>
        {color ? <><path d="M50 9.6 58 24.5H42Z" fill="#93958d" /><path d="M50 9 57.4 23H42.6Z" fill="#41433f" /></>
          : [12,16,20].map(y=><g key={y}><path d={`M40 ${y+.7}h20`} stroke="#858880" strokeWidth="1.2"/><path d={`M40 ${y}h20`} stroke="#353834" strokeWidth="1.3"/></g>)}
      </g>)}
      <circle cx="50" cy="50.65" r={cupRadius} fill="#999a91"/><circle cx="50" cy="50" r={cupRadius} fill={paint("cup")}/>
    </g>
  </svg>;
}
