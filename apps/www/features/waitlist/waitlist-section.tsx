import { display } from "@/app/fonts";
import { WaitlistSignup } from "./signup";

export function WaitlistSection() {
  return (
    <section id="waitlist" aria-labelledby="waitlist-title"
      className="home-case metal-tray scroll-mt-20 sm:scroll-mt-24">
      <div id="alpha" className="home-inner home-panel-gap group/waitlist grid items-center gap-y-4 py-7 sm:gap-y-5 sm:py-8 md:grid-cols-2 lg:py-9">
        <div className="min-w-0">
          <h2 id="waitlist-title" className={`${display.className} text-4xl leading-none tracking-tight text-shadow-xs text-shadow-white sm:text-5xl`}>
            Join the waitlist
          </h2>
          <p id="waitlist-help" className="mt-2 text-sm text-zinc-700 group-has-data-[status=joined]/waitlist:hidden sm:text-base">
            Get an email when the Pud alpha opens.
          </p>
        </div>
        <WaitlistSignup />
      </div>
    </section>
  );
}
