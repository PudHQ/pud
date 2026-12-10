import { EntranceInk, MaterialEdge } from "@/features/home/entrance-mark";
import { KeycapLink } from "@/components/keycap";
import { dexOrigin, pudDexUrl } from "@/lib/links";
import { DexTerminal } from "./terminal/terminal";

export function DexSection() {
  return (
    <section id="puddex" data-home-entrance aria-labelledby="puddex-title" className="home-row puddex-entry relative isolate text-white">
      <h2 id="puddex-title" className="sr-only">PudDex</h2>
      <span aria-hidden="true" data-puddex-ignition className="pointer-events-none absolute inset-x-0 inset-y-(--puddex-ignition)" />
      <div aria-hidden="true" className="puddex-house-lights pointer-events-none fixed inset-0 -z-10 bg-black opacity-0" />
      <div className="home-inner pointer-events-none sticky top-[calc(var(--spacing-nav-height)+var(--spacing)*3)] z-40 row-start-1 mt-3 mb-3 grid w-full max-w-68 justify-items-end gap-2 justify-self-end self-start sm:max-w-88">
        <KeycapLink id="puddex-open" href={pudDexUrl} aria-describedby="puddex-transmission"
          variant="electric" className="pointer-events-auto scroll-mt-3 font-mono focus-visible:outline-cyan-200"
          face={{ className: "px-3.5" }}>
          Open PudDex <span aria-hidden="true" className="text-cyan-200">↗</span>
        </KeycapLink>
        <p id="puddex-transmission" className="puddex-subtitle relative w-fit rounded-l-sm border-r-2 border-amber-300/90 bg-zinc-950/95 px-3 py-2 text-right font-mono text-xs leading-relaxed text-stone-100 shadow-sm shadow-black/45 sm:px-4 sm:py-2.5 sm:text-sm">
          <MaterialEdge material="glass" />
          <span data-home-cue="title" className="mb-1 block text-sm text-amber-100 sm:text-base"><EntranceInk>Pud is <strong className="puddex-signal font-extrabold">built in public</strong></EntranceInk></span>
          <span className="block text-balance">Everything that happens at Pud headquarters is documented in a living, breathing handbook <span className="whitespace-nowrap">called the PudDex</span></span>
        </p>
      </div>
      <div className="puddex-stage relative col-span-full row-start-1 min-w-0 overflow-hidden">
        <DexTerminal iframeUrl={dexOrigin} address={pudDexUrl} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-40">
          <div className="puddex-curtain absolute inset-y-0 left-0 hidden bg-white">
            <div className="puddex-curtain-shade absolute inset-0 bg-black opacity-0" />
          </div>
          <div data-side="right" className="puddex-curtain absolute inset-y-0 right-0 hidden bg-white">
            <div className="puddex-curtain-shade absolute inset-0 bg-black opacity-0" />
          </div>
        </div>
      </div>
    </section>
  );
}
