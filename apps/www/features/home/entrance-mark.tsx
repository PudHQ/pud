import type { ReactNode } from "react";

type Material = "paper" | "staple" | "perforation" | "metal" | "foil" | "glass";

/** Align this with a physical rim, staple or cut already present on the surface. */
export function MaterialEdge({ material }: { material: Material }) {
  return <i aria-hidden="true" data-home-edge={material} />;
}

/** The static ink is the sole accessible copy. An empty overlay takes its
 * glyphs briefly during a light pass and has no layout or selection of its own. */
export function EntranceInk({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-home-ink="" className={className}>{children}</span>;
}
