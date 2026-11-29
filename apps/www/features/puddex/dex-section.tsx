import { dexOrigin, pudDexUrl } from "@/lib/links";
import { DexTerminal } from "./terminal/terminal";

export function DexSection() {
  return (
    <section id="puddex" aria-labelledby="puddex-title" className="home-row puddex-entry relative isolate text-white">
      <h2 id="puddex-title" className="sr-only">PudDex</h2>
      <div aria-hidden="true" className="puddex-house-lights pointer-events-none fixed inset-0 -z-10 bg-black opacity-0" />
      <div className="puddex-stage relative col-span-full min-w-0 overflow-hidden">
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
