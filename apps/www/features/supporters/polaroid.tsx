import type { ComponentPropsWithRef, PointerEvent } from "react";
import type { PaperCurl } from "./paper-curl";

type PolaroidProps = Pick<ComponentPropsWithRef<"a">, "href" | "children" | "aria-label" | "ref"> & {
  pinIndex: number;
  invitation?: boolean;
  curl: PaperCurl;
};

function trackPolaroid(event: PointerEvent<HTMLAnchorElement>, curl: PaperCurl) {
  if (event.pointerType === "touch") return;
  const { currentTarget, clientX, clientY } = event;
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  const x = Math.max(0, Math.min(1, (clientX - left) / width));

  currentTarget.style.setProperty("--polaroid-x", `${x * 100}%`);
  if (currentTarget.hasAttribute("data-invitation")) {
    const y = Math.max(0, Math.min(1, (clientY - top) / height));
    currentTarget.style.setProperty("--foil-y", `${y * 100}%`);
  }
  currentTarget.style.setProperty("--polaroid-roll", `${(x - 0.5) * 8}deg`);
  curl.pose(currentTarget, x * 2 - 1);
}

export function PinnedPolaroid({ children, pinIndex, invitation, curl, ...link }: PolaroidProps) {
  return (
    <a {...link} onPointerMove={event => trackPolaroid(event, curl)}
      onPointerLeave={({ currentTarget }) => {
        currentTarget.style.removeProperty("--polaroid-x");
        currentTarget.style.removeProperty("--foil-y");
        curl.release(currentTarget);
      }} data-invitation={invitation || undefined}
      className="supporter-polaroid group relative block rounded-sm text-start focus-visible:outline-2 focus-visible:outline-offset-4">
      <span className="supporter-print relative block">
        <span className="supporter-stock relative block rounded-sm px-1.5 pt-5 pb-2.5">
          {children}
        </span>
        <span aria-hidden="true" className="supporter-curl-slot pointer-events-none absolute -inset-x-2 -bottom-2.5 h-5 motion-reduce:hidden" />
      </span>
      <span aria-hidden="true" className="supporter-pinhole">
        <span className="supporter-pin" data-pin={pinIndex % 4} />
      </span>
    </a>
  );
}
