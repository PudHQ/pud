import { display } from "@/app/fonts";
import { BarReplay } from "./replay";

export function QaBarSection() {
  return (
    <section id="qa-bar" aria-labelledby="qa-bar-title" className="home-case case-shell scroll-mt-nav-height rounded-2xl">
      <div className="home-inner min-w-0 py-5 sm:py-7">
        <header className="flex flex-wrap items-baseline justify-between gap-x-4 pb-4 sm:pb-5">
          <h2 id="qa-bar-title" className={`${display.className} text-3xl/none tracking-tight text-balance text-ink sm:text-5xl/none`}>
            A QA engineer walks into a bar.
          </h2>
          <a href="#puddex-open" className="inline-flex min-h-11 items-center gap-1 rounded-sm text-sm font-semibold text-stone-700 underline decoration-stone-400 underline-offset-3 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2">
            Skip to PudDex <span aria-hidden="true">↓</span>
          </a>
        </header>
        <BarReplay />
      </div>
    </section>
  );
}
