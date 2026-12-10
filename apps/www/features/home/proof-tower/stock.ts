/** Pigment on the function sticker and the middle separation of its illustrated
 * partner. The remaining two inks are the shadow overprint and open paper. */
export const cartridgeStocks = [
  { name: "Indigo",      face: 0x445db1, shadow: 0x0e162c, paper: 0xe4e6f8 },
  { name: "Maroon",      face: 0x8c2741, shadow: 0x250e1b, paper: 0xf9dbd6 },
  { name: "Turquoise",   face: 0x71d7ce, shadow: 0x10272e, paper: 0xebf7e7 },
  { name: "Vermilion",   face: 0xf98d63, shadow: 0x321929, paper: 0xffe6c8 },
  { name: "Periwinkle",  face: 0xadb1e9, shadow: 0x19172e, paper: 0xf1e9fc },
  { name: "Rose",        face: 0xea95ba, shadow: 0x2f1429, paper: 0xffe9e3 },
  { name: "Saffron",     face: 0xf8d079, shadow: 0x2d2424, paper: 0xffefca },
] as const;

export const sleevePress = { plates: 8, columns: 4, width: 240, height: 80, pad: 8 } as const;

export function inkChannels(rgb: number): [number,number,number] {
  return [(rgb >>> 16) & 255, (rgb >>> 8) & 255, rgb & 255];
}
