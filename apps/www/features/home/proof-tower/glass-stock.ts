// SCHOTT catalogue indices at C (656 nm), d (588 nm) and F (486 nm).
// Use the middle line as the RGB reference, as in KHR_materials_dispersion.
// All four glasses have the same lapped edge on a 3.02-unit-wide blank.
export const glassBevelWidth = .020;
export const glassStock = [
  { name: "N-BK7",  c: 1.51432, index: 1.51680, f: 1.52238 },
  { name: "N-BAK4", c: 1.56575, index: 1.56883, f: 1.57591 },
  { name: "N-F2",   c: 1.61506, index: 1.62005, f: 1.63208 },
  { name: "N-SF5",  c: 1.66664, index: 1.67271, f: 1.68750 },
] as const;

export const glassStockGLSL = `
vec3 glassStock(float serial){
  const vec3 stock[4]=vec3[4](${glassStock.map(s => `vec3(${[s.c,s.index,s.f].map(x=>x.toFixed(5)).join(",")})`).join(",")});
  return stock[clamp(int(serial*3.+.5),0,3)];
}
float glassBevel(vec3 b){return min(${glassBevelWidth.toFixed(3)}, min(b.x,min(b.y,b.z))*.44);}
`;
