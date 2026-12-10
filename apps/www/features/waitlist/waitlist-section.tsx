import { display } from "@/app/fonts";
import { EntranceInk, MaterialEdge } from "@/features/home/entrance-mark";
import { WaitlistSignup } from "./signup";
import { TearOffTabs } from "./waitlist-flyer";

export function WaitlistSection() {
  return (
    <section id="waitlist" data-home-entrance aria-labelledby="waitlist-title" className="home-case notice-sheet scroll-mt-nav-height">
      <div className="notice-body relative grid grid-cols-subgrid">
        <MaterialEdge material="staple" />
        <div id="alpha" className="home-inner notice-layout grid items-center">
          <div className="min-w-0">
            <h2 id="waitlist-title" data-home-cue="title" className={`${display.className} text-[clamp(2.35rem,4.9vw,4.65rem)] leading-[.94] tracking-tighter text-wordmark-ink`}>
              <EntranceInk>Join the waitlist.</EntranceInk>
            </h2>
            <p id="waitlist-help" data-home-cue="detail" className="mt-2 text-sm text-stone-800 sm:text-base">we'll send you updates when Pud is ready for primetime</p>
          </div>
          <WaitlistSignup />
        </div>
      </div>
      <TearOffTabs />
    </section>
  );
}
