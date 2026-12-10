type Vec = readonly [number, number, number];
const sides: readonly [Vec, Vec, Vec][] = [
  [
    [0, 0, 1],
    [1, 0, 0],
    [0, 1, 0],
  ],
  [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  [
    [0, 0, -1],
    [-1, 0, 0],
    [0, 1, 0],
  ],
  [
    [-1, 0, 0],
    [0, 0, 1],
    [0, 1, 0],
  ],
  [
    [0, 1, 0],
    [1, 0, 0],
    [0, 0, -1],
  ],
  [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
];
const bevelSteps = [
  [-1, -1],
  [-1, -0.5],
  [-1, 0],
  [1, 0],
  [1, 0.5],
  [1, 1],
];
// A softened shutter silhouette needs one bevel segment. The live shell keeps
// all three so the metal lip catches a narrow highlight.
const shutterSteps = [[-1,-1],[-1,0],[1,0],[1,1]];
export function beveledBox(shutter = false) {
  const steps = shutter ? shutterSteps : bevelSteps;
  const vertices: number[] = [],
    indices: number[] = [];
  for (const [face, [n, u, v]] of sides.entries()) {
    const base = vertices.length / 7;
    for (const [sy, dy] of steps)
      for (const [sx, dx] of steps) {
        const normal = n.map((c, j) => c + u[j] * dx + v[j] * dy);
        const mag = Math.hypot(...normal);
        vertices.push(...n.map((c, j) => c + u[j] * sx + v[j] * sy), ...normal.map((c) => c / mag), face);
      }
    for (let y = 0; y < steps.length - 1; y++)
      for (let x = 0; x < steps.length - 1; x++) {
        const l = base + y * steps.length + x,
          r = l + 1,
          t = l + steps.length;
        indices.push(l, r, t, r, t + 1, t);
      }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}
