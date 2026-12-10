// Each server-selected opening pairs a WebP with the exact initial simulation,
// camera and playhead. The bank and failure schedule vary between openings.
export const openings = [
  { seed: 0x505544, time: .16 },
  { seed: 0x746169, time: .18 },
] as const;
export type Opening = 0 | 1;
