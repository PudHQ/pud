"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { KeycapLink } from "@/components/keycap";
import { attachSpotlight } from "./attach-spotlight";
import { OctocatSpeech, StarCurtain } from "./comic";
import { ChargedSurface, StarHalo } from "./charged-surface";

function Octocat() {
  return (
    <span aria-hidden="true" className="relative block size-7 drop-shadow-sm drop-shadow-black
      grayscale-[calc(1_-_var(--star-light,0))] phone:size-5">
      <span className="absolute inset-0 bg-octocat-relief bg-size-(--background-size-octocat-relief) bg-left bg-no-repeat
        opacity-[calc(1_-_var(--star-power,0))]" />
      <span className="absolute inset-0 opacity-[var(--star-power,0)] motion-safe:group-data-energized:animate-octocat-startle">
        <span className="absolute inset-0 bg-octocat-relief bg-size-(--background-size-octocat-relief) bg-right bg-no-repeat
          motion-safe:group-data-energized:animate-octocat-shudder" />
      </span>
    </span>
  );
}

export function GitHubStarSpotlight({ href, children }: { href: string; children: ReactNode }) {
  const anchor = useRef<HTMLAnchorElement>(null);
  const cap = useRef<HTMLSpanElement>(null);
  const medallion = useRef<HTMLSpanElement>(null);
  const chargeFill = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const curtain = useRef<HTMLDialogElement>(null);
  const [speech, setSpeech] = useState<number | null>(null);

  useEffect(() => {
    const link = anchor.current;
    const movingCap = cap.current;
    const icon = medallion.current;
    const meter = chargeFill.current;
    const canvas = overlay.current;
    const dialog = curtain.current;
    if (!link || !movingCap || !icon || !meter || !canvas || !dialog) return;

    return attachSpotlight(link, movingCap, icon, meter, canvas, dialog, setSpeech);
  }, []);

  return (
    <>
      <KeycapLink ref={anchor} capRef={cap} href={href} target="_blank" rel="noopener" variant="gloss-black"
        className="group shrink-0 whitespace-nowrap data-spotlight:z-50 focus-visible:z-50 phone:text-xs"
        face={{
          className: "px-2.5 phone:px-0.5",
          contentClassName: `flex items-center gap-2 leading-none phone:gap-1 compact-nav:has-data-star-count:grid
            compact-nav:grid-flow-col compact-nav:content-center compact-nav:justify-items-start compact-nav:gap-x-1.5 compact-nav:gap-y-0.5`,
          overlay: <ChargedSurface meter={chargeFill} />,
        }}
        accessory={<><StarHalo /><OctocatSpeech line={speech} /></>}>
        <span ref={medallion} aria-hidden="true" className="relative grid size-7.5 shrink-0 place-items-center rounded-full
          border border-slate-500/65 bg-linear-to-br from-slate-800 via-slate-950 to-black inset-shadow-sm inset-shadow-black
          group-data-charging:border-sky-200/80 group-data-charging:from-blue-950 motion-safe:transition-colors
          motion-safe:duration-220 phone:size-6 compact-nav:row-span-2">
          <Octocat />
          <span className="absolute inset-0 opacity-[var(--star-power,0)]">
            <span className="absolute -top-1 -right-0.5 size-2.5 clip-octocat-bolt bg-cyan-100 motion-safe:group-data-energized:animate-star-twinkle-hot" />
            <span className="absolute top-0 -left-1 size-2 -rotate-20 clip-octocat-bolt bg-sky-200 motion-safe:group-data-energized:animate-star-twinkle-offset" />
          </span>
        </span>
        <span className="relative isolate group-data-charging:text-shadow-star-emboss before:pointer-events-none before:absolute
          before:-inset-1 before:-z-10 before:rounded-md before:bg-star-label-inset before:opacity-[var(--star-power,0)]">
          <span className="phone:sr-only">Star on </span>GitHub
        </span>
        {children}
      </KeycapLink>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-40">
        <canvas ref={overlay} hidden className="block size-full" />
      </div>
      <StarCurtain dialog={curtain} />
    </>
  );
}
