import { WebLink } from "@/components/web-link";
import { PaperPin } from "@/components/paper-pin";
import type { ComponentPropsWithRef, PointerEvent } from "react";
import board from "./board.module.css";

type PolaroidProps = Pick<ComponentPropsWithRef<"a">, "href" | "children" | "aria-label" | "ref"> & {
  pinIndex: number;
  invitation?: boolean;
};

function trackPolaroid(event: PointerEvent<HTMLAnchorElement>) {
  if (event.pointerType === "touch") return;
  const { currentTarget, clientX, clientY } = event;
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (clientX - left) / width));

  currentTarget.style.setProperty("--polaroid-x", `${x * 100}%`);
  if (currentTarget.hasAttribute("data-invitation")) {
    const y = Math.max(0, Math.min(1, (clientY - top) / height));
    currentTarget.style.setProperty("--foil-y", `${y * 100}%`);
  }
  // Even opposite swings stay inside the 16px gutter between adjacent prints.
  currentTarget.style.setProperty("--polaroid-roll", `${(x - 0.5) * 3.4}deg`);
}

export function PinnedPolaroid({ children, pinIndex, invitation, ...link }: PolaroidProps) {
  return (
    <WebLink {...link} onPointerMove={trackPolaroid}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--polaroid-x");
        currentTarget.style.removeProperty("--foil-y");
        currentTarget.style.removeProperty("--polaroid-roll");
      }} data-invitation={invitation || undefined}
      className="supporter-polaroid group relative block rounded-sm text-start focus-visible:outline-2 focus-visible:outline-offset-4">
      <span className="supporter-print relative block rounded-sm">
        <span className="supporter-stock relative block rounded-sm px-1.5 pt-5 pb-2.5">
          {children}
        </span>
        {invitation && <span className={board.glassEdge} aria-hidden="true"><i /><i /><i /><i /><i /></span>}
      </span>
      <PaperPin index={pinIndex} />
    </WebLink>
  );
}
