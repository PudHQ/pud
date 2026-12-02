export const keycapVariants = [
  { value: "ivory", name: "Ivory" },
  { value: "white", name: "White and black" },
  { value: "beige-pink", name: "Beige and pink" },
  { value: "maroon", name: "Maroon and white" },
  { value: "cyan", name: "Cyan and black" },
  { value: "vermilion", name: "Vermilion and black" },
  { value: "gloss-black", name: "Gloss black" },
] as const;

export type KeycapVariant = (typeof keycapVariants)[number]["value"] | "npm";
