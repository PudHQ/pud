import { dexOrigin, pudDexUrl } from "@/lib/links";
import { DexTerminal } from "./terminal/terminal";

export function DexSection() {
  return (
    <section id="puddex" aria-labelledby="puddex-title" className="home-row puddex-entry relative isolate text-white">
      <h2 id="puddex-title" className="sr-only">PudDex</h2>
      <span aria-hidden="true" data-puddex-ignition className="pointer-events-none absolute inset-x-0 inset-y-(--puddex-ignition)" />
      <div aria-hidden="true" className="puddex-house-lights pointer-events-none fixed inset-0 -z-10 bg-black opacity-0" />
      <a id="puddex-open" href={pudDexUrl} target="_blank" rel="noopener"
        className="home-inner sticky top-[calc(var(--spacing-nav-height)+var(--spacing)*3)] z-40 row-start-1 mt-3 mb-3 inline-flex min-h-11 scroll-mt-3 items-center justify-self-end self-start gap-2 rounded-sm border border-stone-500 bg-zinc-900 px-3.5 font-mono text-sm font-bold text-paper shadow-md shadow-black/50 hover:border-cyan-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200">
        Open PudDex <span aria-hidden="true" className="text-cyan-200">↗</span>
      </a>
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
