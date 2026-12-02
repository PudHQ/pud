import { display } from "@/app/fonts";
import { WaitlistSignup } from "./signup";
import { TearOffTabs } from "./waitlist-flyer";

export function WaitlistSection() {
  return (
    <section id="waitlist" aria-labelledby="waitlist-title" className="home-case notice-sheet scroll-mt-nav-height">
      <div className="notice-body relative grid grid-cols-subgrid">
        <div id="alpha" className="home-inner notice-layout grid items-center">
          <div className="min-w-0">
            <h2 id="waitlist-title" className={`${display.className} text-[clamp(2.35rem,4.9vw,4.65rem)] leading-[.94] tracking-tighter text-wordmark-ink`}>
              Join the waitlist.
            </h2>
            <p id="waitlist-help" className="mt-2 text-sm text-stone-800 sm:text-base">One email when the Pud alpha opens.</p>
          </div>
          <img src="/editions/round-four/paper/pud-pencil.webp" alt="" width="820" height="576" loading="lazy"
            draggable={false} className="notice-illustration pointer-events-none w-full select-none object-contain mix-blend-multiply" />
          <WaitlistSignup />
        </div>
      </div>
      <TearOffTabs />
    </section>
  );
}
